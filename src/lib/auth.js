import { supabase, isSupabaseConfigured, getEmailRedirectUrl } from './supabase.js';
import { safeJsonParse, sanitizeLearnerName, sanitizeTextInput } from '../utils/sanitize.js';

export { supabase, isSupabaseConfigured, getEmailRedirectUrl };

export const OTP_RESEND_COOLDOWN_SEC = 60;

const THROTTLE_KEY = 'opennet_auth_throttle_v1';
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let bootCallbackPromise = null;

/* ---------- Input Validation ---------- */
export function validateEmail(raw) {
  const email = String(raw || '').trim().toLowerCase().slice(0, 120);
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, email, error: 'Please enter a valid email address.' };
  }
  return { ok: true, email, error: null };
}

export function sanitizeOtpCode(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

/* ---------- Clear Legacy Session Markers on Sign-Out ---------- */
function clearLegacySessionMarkers() {
  try {
    window.localStorage.removeItem('opennet_session_started_at');
  } catch {}
  if (typeof document !== 'undefined') {
    const isHttps = window.location.protocol === 'https:';
    document.cookie = `opennet_session_meta=; Path=/; SameSite=Lax${isHttps ? '; Secure' : ''}; max-age=0`;
  }
}

/* ---------- Client-Side Auth Throttle / Cooldown ---------- */
function readThrottle() {
  try {
    const parsed = safeJsonParse(window.localStorage.getItem(THROTTLE_KEY) || '{}') || {};
    return {
      attempts: Math.max(0, Number(parsed.attempts) || 0),
      cooldownUntil: Math.max(0, Number(parsed.cooldownUntil) || 0),
    };
  } catch {
    return { attempts: 0, cooldownUntil: 0 };
  }
}

export function getLoginCooldownRemainingSec(nowMs = Date.now()) {
  const { cooldownUntil } = readThrottle();
  if (cooldownUntil <= nowMs) return 0;
  return Math.ceil((cooldownUntil - nowMs) / 1000);
}

export function recordAuthFailure(nowMs = Date.now()) {
  const cur = readThrottle();
  const attempts = cur.attempts + 1;
  const cooldownUntil = attempts >= MAX_FAILED_ATTEMPTS ? nowMs + COOLDOWN_MS : cur.cooldownUntil;
  try {
    window.localStorage.setItem(THROTTLE_KEY, JSON.stringify({ attempts, cooldownUntil }));
  } catch {}
  return cooldownUntil > nowMs ? Math.ceil((cooldownUntil - nowMs) / 1000) : 0;
}

export function resetAuthThrottle() {
  try {
    window.localStorage.removeItem(THROTTLE_KEY);
  } catch {}
}

function throttleError() {
  const wait = getLoginCooldownRemainingSec();
  if (wait <= 0) return null;
  return { error: new Error(`Too many attempts. Please wait ${wait}s before trying again.`) };
}

/* ---------- HashRouter + PKCE Boot Callback Handler ---------- */
function stripAuthParamsPreservingHash() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const params = new URLSearchParams(window.location.search);
  let changed = false;
  for (const key of ['code', 'error', 'error_code', 'error_description', 'state']) {
    if (params.has(key)) {
      params.delete(key);
      changed = true;
    }
  }
  if (!changed) return;
  const rest = params.toString();
  const nextUrl = `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash || ''}`;
  window.history.replaceState({}, '', nextUrl);
}

/**
 * Exchanges a single-use PKCE `?code=...` parameter ONCE on app boot and removes
 * auth params from `window.location.search` without disturbing HashRouter `/#/...` routes.
 * Safe under React 18 StrictMode double-mounts thanks to the singleton promise.
 */
export function handleAuthCallbackOnBoot() {
  if (bootCallbackPromise) return bootCallbackPromise;

  bootCallbackPromise = (async () => {
    if (typeof window === 'undefined' || !supabase) {
      return { exchanged: false, session: null, error: null };
    }

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const urlError = params.get('error_description') || params.get('error');

    if (urlError && !code) {
      stripAuthParamsPreservingHash();
      const safeMsg = sanitizeTextInput(urlError.replace(/\+/g, ' '), 160);
      return {
        exchanged: false,
        session: null,
        error: new Error(safeMsg || 'Magic Link expired or invalid. Please request a new link or OTP code.'),
      };
    }

    if (!code) {
      return { exchanged: false, session: null, error: null };
    }

    stripAuthParamsPreservingHash();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return {
        exchanged: false,
        session: null,
        error: new Error('Magic Link expired, already used, or opened in a different browser. Enter the 6-digit code instead.'),
      };
    }
    if (data?.session?.user) {
      resetAuthThrottle();
    }
    return { exchanged: true, session: data?.session || null, error: null };
  })();

  return bootCallbackPromise;
}

/* ---------- Passwordless Email Auth Actions (Magic Link + 6-Digit OTP) ---------- */
export async function getCurrentUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

export async function sendEmailSignInLinkAndOtp(rawEmail) {
  if (!supabase) {
    return { error: new Error('Authentication service is unavailable right now. Continue as Guest to keep learning.') };
  }
  const blocked = throttleError();
  if (blocked) return blocked;

  const check = validateEmail(rawEmail);
  if (!check.ok) {
    return { error: new Error(check.error) };
  }

  const res = await supabase.auth.signInWithOtp({
    email: check.email,
    options: {
      emailRedirectTo: getEmailRedirectUrl(),
      shouldCreateUser: true,
    },
  });

  if (res.error) recordAuthFailure();
  else resetAuthThrottle();
  return res;
}

export async function verifyEmailOtpCode(rawEmail, rawToken) {
  if (!supabase) {
    return { data: null, error: new Error('Authentication service is unavailable right now.') };
  }
  const blocked = throttleError();
  if (blocked) return { data: null, ...blocked };

  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.ok) {
    return { data: null, error: new Error(emailCheck.error) };
  }

  const cleanToken = sanitizeOtpCode(rawToken);
  if (cleanToken.length !== 6) {
    return { data: null, error: new Error('Enter the 6-digit verification code from your email.') };
  }

  const res = await supabase.auth.verifyOtp({
    email: emailCheck.email,
    token: cleanToken,
    type: 'email',
  });

  if (res.error) {
    recordAuthFailure();
  } else {
    resetAuthThrottle();
  }
  return res;
}

export async function updateProfileName(fullName) {
  if (!supabase) return { error: null };
  const cleanName = sanitizeLearnerName(fullName);
  return supabase.auth.updateUser({ data: { full_name: cleanName } });
}

export async function signOutLocal() {
  clearLegacySessionMarkers();
  if (!supabase) return { error: null };
  return supabase.auth.signOut({ scope: 'local' });
}

export async function signOutAllDevices() {
  clearLegacySessionMarkers();
  if (!supabase) return { error: null };
  return supabase.auth.signOut({ scope: 'global' });
}

export async function listMfaFactors() {
  if (!supabase) return { all: [], error: null };
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error || !data) return { all: [], error };
  return { all: data.all || [], error: null };
}

export function onAuthStateChange(callback) {
  if (!supabase) return { data: { subscription: { unsubscribe: () => {} } } };
  return supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
      clearLegacySessionMarkers();
    }
    callback(event, session);
  });
}
