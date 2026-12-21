import { safeJsonParse } from './sanitize.js';

/**
 * Per-user progress storage in the browser.
 * STRICT TOKEN HYGIENE: never stores passwords or raw auth tokens.
 */
const DRAFT_KEY = 'opennet_academy_progress_v1';
const CERT_REGISTRY_KEY = 'opennet_issued_certs_v1';

export const DEFAULT_STATE = {
  version: 1,
  learnerName: '',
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

function keyForUser(usernameNorm) {
  return usernameNorm ? `${DRAFT_KEY}_u_${usernameNorm}` : DRAFT_KEY;
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_STATE);
  const steps = parsed.steps && typeof parsed.steps === 'object' ? parsed.steps : {};
  return {
    ...DEFAULT_STATE,
    ...parsed,
    learnerName: typeof parsed.learnerName === 'string' ? parsed.learnerName : '',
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
}

export function loadLocalState(usernameNorm = null) {
  try {
    const key = keyForUser(usernameNorm);
    let raw = window.localStorage.getItem(key);

    // One-time migration of legacy single-browser progress into the first signed-in account
    if (!raw && usernameNorm) {
      const legacy = window.localStorage.getItem(DRAFT_KEY);
      if (legacy) {
        const parsedLegacy = safeJsonParse(legacy);
        if (parsedLegacy?.steps && Object.keys(parsedLegacy.steps).length > 0) {
          raw = legacy;
          window.localStorage.setItem(key, legacy);
          window.localStorage.removeItem(DRAFT_KEY);
        }
      }
    }

    if (!raw) return structuredClone(DEFAULT_STATE);
    return normalizeState(safeJsonParse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveLocalState(state, usernameNorm = null) {
  try {
    window.localStorage.setItem(keyForUser(usernameNorm), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalDrafts(usernameNorm = null) {
  try {
    window.localStorage.removeItem(keyForUser(usernameNorm));
  } catch {
    // Ignore storage errors
  }
}

export function recordIssuedCertLocally(cert) {
  if (!cert?.id) return;
  try {
    const existing = safeJsonParse(window.localStorage.getItem(CERT_REGISTRY_KEY) || '{}') || {};
    existing[String(cert.id).toUpperCase()] = {
      id: cert.id,
      holderName: cert.holderName,
      overallScore: cert.overallScore,
      stepsCompleted: cert.stepsCompleted,
      issuedAt: cert.issuedAt,
      sha256Hash: cert.sha256Hash,
      issuer: cert.issuer || 'OpenNet Academy',
    };
    window.localStorage.setItem(CERT_REGISTRY_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage errors
  }
}

export function lookupLocalIssuedCert(rawId) {
  const id = String(rawId || '').trim().toUpperCase();
  if (!id) return null;
  try {
    const registry = safeJsonParse(window.localStorage.getItem(CERT_REGISTRY_KEY) || '{}') || {};
    return registry[id] || null;
  } catch {
    return null;
  }
}

export { DRAFT_KEY };
