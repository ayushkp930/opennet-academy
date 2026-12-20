/**
 * Local Learning Mode draft storage.
 * STRICT TOKEN HYGIENE: never stores JWTs, access tokens, refresh tokens, or passwords.
 */
const DRAFT_KEY = 'opennet_academy_progress_v1';

export const DEFAULT_STATE = {
  version: 1,
  learnerName: '',
  steps: {
    // [stepNumber]: { slidesVisited: [], slidesDone: false, bestQuizScore: 0, quizAttempts: 0, challengePassed: false, challengeScore: 0, completedAt: null }
  },
  masterCertificate: null,
};

export function loadLocalState() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      steps: parsed.steps && typeof parsed.steps === 'object' ? parsed.steps : {},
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
