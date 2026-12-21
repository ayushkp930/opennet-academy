import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearLocalDrafts,
  DEFAULT_STATE,
  loadLocalState,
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
  isSupabaseConfigured,
  onAuthStateChange,
  signOutAllDevices as authSignOutAll,
  signOutLocal as authSignOutLocal,
  updateProfileName,
} from '../lib/auth.js';
import {
  fetchCloudProgress,
  mergeGuestAndCloudSteps,
  persistMasterCertificate,
  pushStepProgress,
} from '../services/syncService.js';
import { STEP_MAP } from '../data/stepRegistry.js';

const OpenNetContext = createContext(null);

export function OpenNetProvider({ children }) {
  const [state, setState] = useState(() => loadLocalState());
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured());
  const [syncStatus, setSyncStatus] = useState(isSupabaseConfigured() ? 'signed_out' : 'local');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const cloudEnabled = isSupabaseConfigured();

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const checkSessionExpiry = useCallback(async () => {
    if (!cloudEnabled || !user?.id) return false;
    if (!isSessionExpired14d()) return false;
    await authSignOutLocal();
    clearSessionMarkers();
    setUser(null);
    setPasswordRecovery(false);
    setSyncStatus('signed_out');
    setSessionExpired(true);
    showToast('Your 14-day session expired. Please sign in again to continue syncing.', 'warning');
    return true;
  }, [cloudEnabled, user?.id, showToast]);

  // Hydrate Supabase session (PKCE auto-exchange via SDK) + enforce 14-day hard expiry
  useEffect(() => {
    if (!cloudEnabled) {
      setAuthLoading(false);
      setSyncStatus('local');
      return undefined;
    }
    let mounted = true;
    getCurrentUser().then(async (u) => {
      if (!mounted) return;
      if (u && isSessionExpired14d()) {
        await authSignOutLocal();
        clearSessionMarkers();
        setUser(null);
        setSessionExpired(true);
        setSyncStatus('signed_out');
        setAuthLoading(false);
        return;
      }
      setUser(u);
      setAuthLoading(false);
      if (u) setSyncStatus('syncing');
    });
    const { data } = onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_IN' && session?.user) setSessionExpired(false);
      setUser(session?.user || null);
      if (!session?.user) setSyncStatus('signed_out');
    });
    const onFocus = () => { checkSessionExpiry(); };
    const onVis = () => { if (document.visibilityState === 'visible') checkSessionExpiry(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mounted = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      data?.subscription?.unsubscribe?.();
    };
  }, [cloudEnabled, checkSessionExpiry]);

  useEffect(() => {
    if (!cloudEnabled || !user?.id) return undefined;
    let active = true;
    setSyncStatus('syncing');
    fetchCloudProgress(user.id).then((cloud) => {
      if (!active) return;
      if (cloud) {
        const metaName = sanitizeLearnerName(cloud.displayName || user.user_metadata?.full_name || '');
        setState((prev) => {
          const { merged, toPush } = mergeGuestAndCloudSteps(prev.steps, cloud.steps);
          toPush.forEach((stepNum) => {
            pushStepProgress(user.id, stepNum, merged[stepNum]).catch(() => {});
          });
          return {
            ...prev,
            guestMode: false,
            learnerName: prev.learnerName || metaName || '',
            steps: merged,
            masterCertificate: cloud.certificate || prev.masterCertificate,
          };
        });
        setLastSyncedAt(cloud.syncedAt);
        setSyncStatus('synced');
      } else {
        setSyncStatus('error');
      }
    });
    return () => {
      active = false;
    };
  }, [cloudEnabled, user?.id, user?.user_metadata?.full_name]);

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

  const markSlideVisited = useCallback(
    (stepNumber, slideId) => {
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
        if (user?.id) pushStepProgress(user.id, stepNumber, nextRec).catch(() => {});
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
    },
    [user?.id],
  );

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
        if (user?.id) pushStepProgress(user.id, stepNumber, nextRec).catch(() => {});
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
      if (passed) showToast(`Step ${stepNumber} quiz passed (${scorePct}%)!`, 'success');
      else showToast(`Scored ${scorePct}%. Minimum ${QUIZ_PASS_THRESHOLD}% required to pass.`, 'warning');
    },
    [user?.id, showToast],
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
        if (user?.id) pushStepProgress(user.id, stepNumber, nextRec).catch(() => {});
        return {
          ...prev,
          streak: recordDailyActivity(prev.streak),
          steps: { ...prev.steps, [stepNumber]: nextRec },
        };
      });
      showToast(`Step ${stepNumber} challenge verified (${scorePct}%)!`, 'success');
    },
    [user?.id, showToast],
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

  const recordMissedFault = useCallback(
    (stepNumber, drill) => {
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
    },
    [],
  );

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
      if (cloudEnabled && user?.id) {
        const { error } = await updateProfileName(clean);
        if (error) {
          showToast(`Saved locally, cloud name warning: ${error.message}`, 'warning');
          return false;
        }
      }
      showToast(`Display & certificate name saved: ${clean}`, 'success');
      return true;
    },
    [cloudEnabled, user?.id, showToast],
  );

  const enterGuestMode = useCallback(() => {
    setState((prev) => ({ ...prev, guestMode: true }));
    showToast('Continuing as Guest — progress saves in this browser.', 'info');
  }, [showToast]);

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
      const source = cloudEnabled && user?.id ? 'cloud' : 'local';
      const cert = await createMasterCertificateRecord({
        holderName: name,
        overallScore: mp.overallScore,
        stepsCompleted: mp.completedSteps,
        verificationSource: source,
      });

      if (source === 'cloud') {
        const { data, error } = await persistMasterCertificate(user.id, cert);
        if (error) {
          showToast(`Could not store certificate in Supabase: ${error.message}`, 'warning');
          return null;
        }
        const saved = { ...cert, id: data.id, issuedAt: data.issued_at, verificationSource: 'cloud' };
        setState((prev) => ({ ...prev, learnerName: name, masterCertificate: saved }));
        showToast(`Master Certificate verified & issued: ${saved.id}`, 'success');
        return saved;
      }

      setState((prev) => ({ ...prev, learnerName: name, masterCertificate: cert }));
      showToast('Local preview certificate generated (connect Supabase for cross-device verification).', 'warning');
      return cert;
    },
    [state, cloudEnabled, user?.id, showToast],
  );

  const signOutLocal = useCallback(async () => {
    await authSignOutLocal();
    clearLocalDrafts();
    setUser(null);
    setPasswordRecovery(false);
    setState(structuredClone(DEFAULT_STATE));
    setSyncStatus(cloudEnabled ? 'signed_out' : 'local');
    showToast('Signed out on this device and cleared local drafts.', 'info');
  }, [cloudEnabled, showToast]);

  const signOutAll = useCallback(async () => {
    const { error } = await authSignOutAll();
    clearLocalDrafts();
    setUser(null);
    setPasswordRecovery(false);
    setState(structuredClone(DEFAULT_STATE));
    setSyncStatus(cloudEnabled ? 'signed_out' : 'local');
    if (error) showToast(`Global sign-out warning: ${error.message}`, 'warning');
    else showToast('Signed out of all devices and cleared local drafts.', 'success');
  }, [cloudEnabled, showToast]);

  const clearDrafts = useCallback(() => {
    clearLocalDrafts();
    setState(structuredClone(DEFAULT_STATE));
    showToast('Local progress cleared.', 'info');
  }, [showToast]);

  const value = useMemo(
    () => ({
      state,
      user,
      authLoading,
      cloudEnabled,
      syncStatus,
      lastSyncedAt,
      passwordRecovery,
      setPasswordRecovery,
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
      enterGuestMode,
      issueMasterCertificate,
      signOutLocal,
      signOutAll,
      clearDrafts,
    }),
    [
      state,
      user,
      authLoading,
      cloudEnabled,
      syncStatus,
      lastSyncedAt,
      passwordRecovery,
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
      enterGuestMode,
      issueMasterCertificate,
      signOutLocal,
      signOutAll,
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
