import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearLocalDrafts,
  DEFAULT_STATE,
  loadLocalState,
  recordIssuedCertLocally,
  saveLocalState,
} from '../utils/storage.js';
import { getMasterProgress, isStepComplete, QUIZ_PASS_THRESHOLD } from '../utils/progress.js';
import { createMasterCertificateRecord } from '../utils/certificateService.js';
import { recordDailyActivity } from '../utils/streak.js';
import { sanitizeLearnerName, sanitizeTextInput } from '../utils/sanitize.js';
import {
  clearSessionMarkers,
  getCurrentUser,
  isSessionExpired14d,
  signOutLocal as authSignOutLocal,
  updateAccountDisplayName,
} from '../lib/auth.js';
import { STEP_MAP } from '../data/stepRegistry.js';

const OpenNetContext = createContext(null);

export function OpenNetProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentUser());
  const [state, setState] = useState(() => {
    const active = getCurrentUser();
    const loaded = loadLocalState(active?.id || null);
    if (active?.displayName && !loaded.learnerName) {
      loaded.learnerName = active.displayName;
    }
    return loaded;
  });
  const [sessionExpired, setSessionExpired] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveLocalState(state, user?.id || null);
  }, [state, user?.id]);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const checkSessionExpiry = useCallback(() => {
    if (!user?.id) return false;
    if (!isSessionExpired14d()) return false;
    authSignOutLocal();
    clearSessionMarkers();
    setUser(null);
    setState(structuredClone(DEFAULT_STATE));
    setSessionExpired(true);
    showToast('Your 14-day session expired. Please sign in again.', 'warning');
    return true;
  }, [user?.id, showToast]);

  useEffect(() => {
    const onFocus = () => {
      checkSessionExpiry();
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') checkSessionExpiry();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [checkSessionExpiry]);

  const completeLogin = useCallback((nextUser) => {
    if (!nextUser?.id) return;
    const loaded = loadLocalState(nextUser.id);
    if (nextUser.displayName && !loaded.learnerName) {
      loaded.learnerName = nextUser.displayName;
    }
    setSessionExpired(false);
    setUser(nextUser);
    setState(loaded);
  }, []);

  const emptyStep = () => ({
    slidesVisited: [],
    slidesDone: false,
    bestQuizScore: 0,
    quizAttempts: 0,
    challengePassed: false,
    challengeScore: 0,
    recoveryVerified: false,
    completedAt: null,
  });

  const markSlideVisited = useCallback((stepNumber, slideId) => {
    const totalSlides = STEP_MAP[stepNumber]?.slideCount || 5;
    setState((prev) => {
      const cur = prev.steps[stepNumber] || emptyStep();
      if (cur.slidesVisited.includes(slideId)) return prev;
      const visited = [...cur.slidesVisited, slideId];
      const nextRec = {
        ...cur,
        slidesVisited: visited,
        slidesDone: cur.slidesDone || visited.length >= totalSlides,
      };
      const tempState = { ...prev, steps: { ...prev.steps, [stepNumber]: nextRec } };
      if (isStepComplete(tempState, stepNumber) && !nextRec.completedAt) {
        nextRec.completedAt = new Date().toISOString();
      }
      return {
        ...prev,
        streak: recordDailyActivity(prev.streak),
        steps: { ...prev.steps, [stepNumber]: nextRec },
      };
    });
  }, []);

  const recordQuizAttempt = useCallback(
    (stepNumber, scorePct) => {
      const passed = scorePct >= QUIZ_PASS_THRESHOLD;
      setState((prev) => {
        const cur = prev.steps[stepNumber] || emptyStep();
        const nextBest = Math.max(cur.bestQuizScore || 0, scorePct);
        const nextRec = {
          ...cur,
          bestQuizScore: nextBest,
          quizAttempts: (cur.quizAttempts || 0) + 1,
        };
        const tempState = { ...prev, steps: { ...prev.steps, [stepNumber]: nextRec } };
        if (isStepComplete(tempState, stepNumber) && !nextRec.completedAt) {
          nextRec.completedAt = new Date().toISOString();
        }
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
      if (passed) showToast(`Step ${stepNumber} quiz passed (${scorePct}%)!`, 'success');
      else showToast(`Scored ${scorePct}%. Minimum ${QUIZ_PASS_THRESHOLD}% required to pass.`, 'warning');
    },
    [showToast],
  );

  const recordChallengePass = useCallback(
    (stepNumber, scorePct) => {
      setState((prev) => {
        const cur = prev.steps[stepNumber] || emptyStep();
        const nextRec = {
          ...cur,
          challengePassed: true,
          challengeScore: Math.max(cur.challengeScore || 0, scorePct),
        };
        const tempState = { ...prev, steps: { ...prev.steps, [stepNumber]: nextRec } };
        if (isStepComplete(tempState, stepNumber) && !nextRec.completedAt) {
          nextRec.completedAt = new Date().toISOString();
        }
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
      showToast(`Step ${stepNumber} challenge verified (${scorePct}%)!`, 'success');
    },
    [showToast],
  );

  const recordChallengeRecovery = useCallback(
    (stepNumber, faultId, fixId) => {
      setState((prev) => {
        const cur = prev.steps[stepNumber] || emptyStep();
        const nextRec = {
          ...cur,
          recoveryVerified: true,
          recoveryFaultId: faultId,
          recoveryFixId: fixId,
        };
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
      showToast('Verify Recovery trace passed! You can now verify the challenge.', 'success');
    },
    [showToast],
  );

  const recordMissedFault = useCallback((stepNumber, drill) => {
    if (!drill?.id) return;
    setState((prev) => {
      const existing = prev.missedFaults?.[drill.id] || { count: 0 };
      const entry = {
        id: drill.id,
        category: drill.recapCategory || drill.category || 'Fault Drill',
        title: drill.recapTitle || drill.label,
        takeaway: drill.recapTakeaway || drill.summary,
        recapCommand: drill.recapCommand || '',
        count: (existing.count || 0) + 1,
        lastStep: stepNumber,
        lastAt: new Date().toISOString(),
      };
      const nextDismissed = { ...(prev.dismissedRecaps || {}) };
      delete nextDismissed[stepNumber];
      return {
        ...prev,
        missedFaults: { ...(prev.missedFaults || {}), [drill.id]: entry },
        stepMissedFaults: { ...(prev.stepMissedFaults || {}), [stepNumber]: entry },
        dismissedRecaps: nextDismissed,
      };
    });
  }, []);

  const dismissRecap = useCallback((prevStepNumber) => {
    setState((prev) => ({
      ...prev,
      dismissedRecaps: { ...(prev.dismissedRecaps || {}), [prevStepNumber]: true },
    }));
  }, []);

  const recordDrillAttempt = useCallback((stepNumber, summary) => {
    setState((prev) => ({
      ...prev,
      drillAttempts: {
        ...(prev.drillAttempts || {}),
        [stepNumber]: { ...summary, at: new Date().toISOString() },
      },
    }));
  }, []);

  const savePostmortem = useCallback(
    (stepNumber, postmortem) => {
      setState((prev) => ({
        ...prev,
        postmortems: {
          ...(prev.postmortems || {}),
          [stepNumber]: {
            impact: sanitizeTextInput(postmortem.impact || '', 280),
            rootCause: sanitizeTextInput(postmortem.rootCause || '', 280),
            prevention: sanitizeTextInput(postmortem.prevention || '', 280),
            savedAt: new Date().toISOString(),
          },
        },
      }));
      showToast(`Step ${stepNumber} Postmortem saved!`, 'success');
    },
    [showToast],
  );

  const setLearnerName = useCallback((name) => {
    setState((prev) => ({ ...prev, learnerName: name }));
  }, []);

  const saveProfileName = useCallback(
    async (rawName) => {
      const clean = sanitizeLearnerName(rawName);
      if (clean.length < 2) {
        showToast('Enter your full name (at least 2 valid characters).', 'warning');
        return false;
      }
      setState((prev) => ({ ...prev, learnerName: clean }));
      if (user?.id) {
        updateAccountDisplayName(user.id, clean);
        setUser((prev) => (prev ? { ...prev, displayName: clean } : prev));
      }
      showToast(`Display & certificate name saved: ${clean}`, 'success');
      return true;
    },
    [user?.id, showToast],
  );

  const issueMasterCertificate = useCallback(
    async (holderNameInput) => {
      const mp = getMasterProgress(state);
      if (!mp.eligible) {
        showToast(`Complete all ${mp.totalSteps}/${mp.totalSteps} steps, quizzes (≥80%), and challenges first.`, 'warning');
        return null;
      }
      const name = sanitizeLearnerName(holderNameInput || state.learnerName || '');
      if (name.length < 2) {
        showToast('Enter your full name (at least 2 valid characters).', 'warning');
        return null;
      }
      const cert = await createMasterCertificateRecord({
        holderName: name,
        overallScore: mp.overallScore,
        stepsCompleted: mp.completedSteps,
        verificationSource: 'local',
      });
      recordIssuedCertLocally(cert);
      setState((prev) => ({ ...prev, learnerName: name, masterCertificate: cert }));
      showToast(`Master Certificate issued: ${cert.id}`, 'success');
      return cert;
    },
    [state, showToast],
  );

  const signOutLocal = useCallback(() => {
    authSignOutLocal();
    setUser(null);
    setState(structuredClone(DEFAULT_STATE));
    showToast('Signed out. Your progress stays saved under your username.', 'info');
  }, [showToast]);

  const clearDrafts = useCallback(() => {
    clearLocalDrafts(user?.id || null);
    setState(structuredClone(DEFAULT_STATE));
    showToast('Progress cleared for this account.', 'info');
  }, [user?.id, showToast]);

  const value = useMemo(
    () => ({
      state,
      user,
      sessionExpired,
      setSessionExpired,
      checkSessionExpiry,
      drawerOpen,
      setDrawerOpen,
      toast,
      showToast,
      markSlideVisited,
      recordQuizAttempt,
      recordChallengePass,
      recordChallengeRecovery,
      recordMissedFault,
      dismissRecap,
      recordDrillAttempt,
      savePostmortem,
      setLearnerName,
      saveProfileName,
      completeLogin,
      issueMasterCertificate,
      signOutLocal,
      clearDrafts,
    }),
    [
      state,
      user,
      sessionExpired,
      checkSessionExpiry,
      drawerOpen,
      toast,
      showToast,
      markSlideVisited,
      recordQuizAttempt,
      recordChallengePass,
      recordChallengeRecovery,
      recordMissedFault,
      dismissRecap,
      recordDrillAttempt,
      savePostmortem,
      setLearnerName,
      saveProfileName,
      completeLogin,
      issueMasterCertificate,
      signOutLocal,
      clearDrafts,
    ],
  );

  return <OpenNetContext.Provider value={value}>{children}</OpenNetContext.Provider>;
}

export function useOpenNet() {
  const ctx = useContext(OpenNetContext);
  if (!ctx) throw new Error('useOpenNet must be used inside OpenNetProvider');
  return ctx;
}
