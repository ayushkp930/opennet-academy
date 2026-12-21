import { createClient } from '@supabase/supabase-js';
import { isSafeUrl, sanitizeLearnerName } from '../utils/sanitize.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

/** Hard client-side 14-day session time-box (matches recommended Supabase 336h server-side time-box). */
export const SESSION_MAX_AGE_SEC = 14 * 24 * 60 * 60; // 1,209,600 seconds
export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SEC * 1000;
const SESSION_STARTED_KEY = 'opennet_session_started_at';
const SESSION_META_COOKIE = 'opennet_session_meta';
const THROTTLE_KEY = 'opennet_auth_throttle_v1';
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_KEY &&
      isSafeUrl(SUPABASE_URL) &&
      SUPABASE_URL.startsWith('https://') &&
      !SUPABASE_URL.includes('YOUR_PROJECT_REF'),
  );
}

/**
 * Supabase client using PKCE (`flowType: 'pkce'`) and SDK-managed storage.
 * Zero raw JWTs or refresh tokens stored in custom localStorage keys or document.cookie.
 */
export const supabase = isSupabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function getRedirectUrl() {
  const candidate = `${window.location.origin}${window.location.pathname}`;
  return isSafeUrl(candidate) ? candidate : window.location.origin;
}

/* ---------- 14-Day Session Expiry Markers (NON-SECRET metadata only!) ---------- */
function setMetaCookie(active) {
  if (typeof document === 'undefined') return;
  const isHttps = window.location.protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';
  if (active) {
    document.cookie = `${SESSION_META_COOKIE}=active; Path=/; SameSite=Lax${secureFlag}; max-age=${SESSION_MAX_AGE_SEC}`;
  } else {
    document.cookie = `${SESSION_META_COOKIE}=; Path=/; SameSite=Lax${secureFlag}; max-age=0`;
  }
}

export function markSessionStarted(timestampMs = Date.now()) {
  try {
    window.localStorage.setItem(SESSION_STARTED_KEY, String(timestampMs));
    setMetaCookie(true);
  } catch {}
}

export function getSessionStartedAt() {
  try {
    const raw = window.localStorage.getItem(SESSION_STARTED_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function clearSessionMarkers() {
  try {
    window.localStorage.removeItem(SESSION_STARTED_KEY);
    setMetaCookie(false);
  } catch {}
}

export function isSessionExpired14d(nowMs = Date.now()) {
  const started = getSessionStartedAt();
  if (!started) return false;
  return nowMs - started >= SESSION_MAX_AGE_MS;
}

export function getSessionRemainingDays(nowMs = Date.now()) {
  const started = getSessionStartedAt();
  if (!started) return 14;
  const leftMs = Math.max(0, SESSION_MAX_AGE_MS - (nowMs - started));
  return Math.ceil(leftMs / (24 * 60 * 60 * 1000));
}

/* ---------- Client-Side Login Throttle / Cooldown (server-side enforced by Supabase Auth) ---------- */
function readThrottle() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(THROTTLE_KEY) || '{}');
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
  return { error: new Error(`Too many failed attempts. Please wait ${wait}s before trying again.`) };
}

/* ---------- Auth Actions ---------- */
export async function getCurrentUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  if (data.user && !getSessionStartedAt()) {
    markSessionStarted();
  }
  return data.user;
}

export async function sendEmailOtp(email) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  const blocked = throttleError();
  if (blocked) return blocked;
  const cleanEmail = String(email || '').trim().slice(0, 120);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: new Error('Please enter a valid email address.') };
  }
  const res = await supabase.auth.signInWithOtp({
    email: cleanEmail,
    options: { shouldCreateUser: true },
  });
  if (res.error) recordAuthFailure();
  else resetAuthThrottle();
  return res;
}

export async function verifyEmailOtp(email, token) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  const blocked = throttleError();
  if (blocked) return blocked;
  const cleanEmail = String(email || '').trim().slice(0, 120);
  const cleanToken = String(token || '').replace(/\D/g, '').slice(0, 8);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: new Error('Please enter a valid email address.') };
  }
  if (cleanToken.length < 6) {
    return { error: new Error('Enter the 6-digit OTP code sent to your email.') };
  }
  const res = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'email',
  });
  if (res.error) recordAuthFailure();
  else {
    resetAuthThrottle();
    markSessionStarted();
  }
  return res;
}

export async function signInWithPassword(email, password) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  const blocked = throttleError();
  if (blocked) return blocked;
  const res = await supabase.auth.signInWithPassword({
    email: String(email || '').trim().slice(0, 120),
    password,
  });
  if (res.error) recordAuthFailure();
  else {
    resetAuthThrottle();
    markSessionStarted();
  }
  return res;
}

export async function signUpWithPassword(email, password, fullName = '') {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  const blocked = throttleError();
  if (blocked) return blocked;
  const cleanName = sanitizeLearnerName(fullName);
  const res = await supabase.auth.signUp({
    email: String(email || '').trim().slice(0, 120),
    password,
    options: {
      emailRedirectTo: getRedirectUrl(),
      data: cleanName ? { full_name: cleanName } : undefined,
    },
  });
  if (res.error) recordAuthFailure();
  else {
    resetAuthThrottle();
    if (res.data?.session) markSessionStarted();
  }
  return res;
}

export async function updateProfileName(fullName) {
  if (!supabase) return { error: null };
  const cleanName = sanitizeLearnerName(fullName);
  return supabase.auth.updateUser({ data: { full_name: cleanName } });
}

export async function sendPasswordReset(email) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  return supabase.auth.resetPasswordForEmail(String(email || '').trim().slice(0, 120), {
    redirectTo: getRedirectUrl(),
  });
}

export async function updatePassword(newPassword) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Guest / Local Mode.') };
  return supabase.auth.updateUser({ password: newPassword });
}

export async function signOutLocal() {
  clearSessionMarkers();
  if (!supabase) return { error: null };
  return supabase.auth.signOut({ scope: 'local' });
}

export async function signOutAllDevices() {
  clearSessionMarkers();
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
    if (event === 'SIGNED_IN' && session?.user) {
      if (!getSessionStartedAt()) markSessionStarted();
    } else if (event === 'SIGNED_OUT') {
      clearSessionMarkers();
    }
    callback(event, session);
  });
}
