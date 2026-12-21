import { safeJsonParse } from './sanitize.js';

/**
 * Browser draft storage for Guest Mode & offline resilience.
 * STRICT TOKEN HYGIENE: never stores JWTs, access tokens, refresh tokens, or passwords.
 */
const DRAFT_KEY = 'opennet_academy_progress_v1';

export const DEFAULT_STATE = {
  version: 1,
  learnerName: '',
  guestMode: false,
  streak: {
    current: 0,
    longest: 0,
    lastActiveDate: null,
    activeDates: [],
  },
  missedFaults: {},
  stepMissedFaults: {},
  dismissedRecaps: {},
  postmortems: {},
  drillAttempts: {},
  steps: {},
  masterCertificate: null,
};

export function loadLocalState() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = safeJsonParse(raw);
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_STATE);
    const steps = parsed.steps && typeof parsed.steps === 'object' ? parsed.steps : {};
    const hasProgress = Object.keys(steps).length > 0;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      learnerName: typeof parsed.learnerName === 'string' ? parsed.learnerName : '',
      guestMode: typeof parsed.guestMode === 'boolean' ? parsed.guestMode : hasProgress,
      streak:
        parsed.streak && typeof parsed.streak === 'object'
          ? { ...DEFAULT_STATE.streak, ...parsed.streak }
          : { ...DEFAULT_STATE.streak },
      missedFaults: parsed.missedFaults && typeof parsed.missedFaults === 'object' ? parsed.missedFaults : {},
      stepMissedFaults:
        parsed.stepMissedFaults && typeof parsed.stepMissedFaults === 'object' ? parsed.stepMissedFaults : {},
      dismissedRecaps:
        parsed.dismissedRecaps && typeof parsed.dismissedRecaps === 'object' ? parsed.dismissedRecaps : {},
      postmortems: parsed.postmortems && typeof parsed.postmortems === 'object' ? parsed.postmortems : {},
      drillAttempts: parsed.drillAttempts && typeof parsed.drillAttempts === 'object' ? parsed.drillAttempts : {},
      steps,
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveLocalState(state) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearLocalDrafts() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export { DRAFT_KEY };
