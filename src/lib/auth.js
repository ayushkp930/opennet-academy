import { sha256Hex } from '../utils/crypto.js';
import { safeJsonParse, sanitizeLearnerName } from '../utils/sanitize.js';

/** Hard 14-day session expiry (1,209,600 seconds). */
export const SESSION_MAX_AGE_SEC = 14 * 24 * 60 * 60;
export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SEC * 1000;

const ACCOUNTS_KEY = 'opennet_accounts_v1';
const ACTIVE_SESSION_KEY = 'opennet_active_user_v1';
const SESSION_STARTED_KEY = 'opennet_session_started_at';
const SESSION_META_COOKIE = 'opennet_session_meta';
const THROTTLE_KEY = 'opennet_auth_throttle_v1';
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;
const PBKDF2_ITERATIONS = 100000;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,24}$/;
const PASSWORD_UNIQ_PREFIX = 'opennet_pw_uniq_v1:';

// Safe stubs kept only so legacy helper files never crash if imported
export const supabase = null;
export function isSupabaseConfigured() {
  return false;
}

/* ---------- Helpers ---------- */
function readAccounts() {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = safeJsonParse(raw);
    return Array.isArray(parsed) ? parsed.filter((a) => a && typeof a.usernameNorm === 'string') : [];
  } catch {
    return [];
  }
}

function writeAccounts(list) {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function randomSaltHex(byteLen = 16) {
  const bytes = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLen; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex) {
  const clean = String(hex || '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  if (s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i += 1) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePasswordHash(password, saltHex) {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256,
    );
    return bytesToHex(new Uint8Array(bits));
  }
  return sha256Hex(`${saltHex}:${password}`);
}

async function computePasswordFingerprint(password) {
  return sha256Hex(`${PASSWORD_UNIQ_PREFIX}${password}`);
}

export function validateUsername(raw) {
  const username = String(raw || '').trim();
  if (username.length < 3 || username.length > 24) {
    return { ok: false, username, usernameNorm: '', error: 'Username must be 3 to 24 characters.' };
  }
  if (!USERNAME_REGEX.test(username)) {
    return {
      ok: false,
      username,
      usernameNorm: '',
      error: 'Username can only contain letters, numbers, dots (.), underscores (_), and hyphens (-).',
    };
  }
  return { ok: true, username, usernameNorm: username.toLowerCase(), error: null };
}

function validatePasswordFormat(password, usernameNorm) {
  const pw = String(password || '');
  if (pw.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (pw.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (usernameNorm && pw.toLowerCase() === usernameNorm) {
    return 'Password cannot be the same as your username.';
  }
  return null;
}

function toPublicUser(acct) {
  return {
    id: acct.usernameNorm,
    username: acct.username,
    displayName: acct.displayName || '',
    createdAt: acct.createdAt || null,
  };
}

/* ---------- 14-Day Session Expiry Markers (non-secret metadata only) ---------- */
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
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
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

/* ---------- Client-Side Login Throttle / Cooldown ---------- */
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
  return { error: new Error(`Too many failed attempts. Please wait ${wait}s before trying again.`) };
}

function persistActiveSession(acct) {
  const startedAt = Date.now();
  try {
    window.localStorage.setItem(
      ACTIVE_SESSION_KEY,
      JSON.stringify({ usernameNorm: acct.usernameNorm, username: acct.username, startedAt }),
    );
  } catch {}
  markSessionStarted(startedAt);
}

/* ---------- Public Auth API ---------- */
export function getCurrentUser() {
  try {
    if (isSessionExpired14d()) {
      clearSessionMarkers();
      return null;
    }
    const raw = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const sess = safeJsonParse(raw);
    if (!sess?.usernameNorm) return null;
    const acct = readAccounts().find((a) => a.usernameNorm === sess.usernameNorm);
    if (!acct) {
      clearSessionMarkers();
      return null;
    }
    if (!getSessionStartedAt()) markSessionStarted(sess.startedAt || Date.now());
    return toPublicUser(acct);
  } catch {
    return null;
  }
}

export async function registerAccount(rawUsername, password) {
  const blocked = throttleError();
  if (blocked) return { user: null, ...blocked };

  const uCheck = validateUsername(rawUsername);
  if (!uCheck.ok) {
    return { user: null, error: new Error(uCheck.error) };
  }
  const pwErr = validatePasswordFormat(password, uCheck.usernameNorm);
  if (pwErr) {
    return { user: null, error: new Error(pwErr) };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.usernameNorm === uCheck.usernameNorm)) {
    return {
      user: null,
      error: new Error('This username is already taken. Choose a different username.'),
    };
  }

  const passwordFp = await computePasswordFingerprint(password);
  if (accounts.some((a) => timingSafeEqual(a.passwordFp, passwordFp))) {
    return {
      user: null,
      error: new Error('This password is already used by another account. Choose a unique password.'),
    };
  }

  const salt = randomSaltHex(16);
  const passwordHash = await derivePasswordHash(password, salt);
  const now = new Date().toISOString();
  const acct = {
    username: uCheck.username,
    usernameNorm: uCheck.usernameNorm,
    salt,
    passwordHash,
    passwordFp,
    displayName: '',
    createdAt: now,
    updatedAt: now,
  };

  if (!writeAccounts([...accounts, acct])) {
    return { user: null, error: new Error('Could not save account in browser storage.') };
  }

  resetAuthThrottle();
  persistActiveSession(acct);
  return { user: toPublicUser(acct), error: null };
}

export async function loginWithUsername(rawUsername, password) {
  const blocked = throttleError();
  if (blocked) return { user: null, ...blocked };

  const uCheck = validateUsername(rawUsername);
  if (!uCheck.ok || !password) {
    recordAuthFailure();
    return { user: null, error: new Error('Invalid username or password.') };
  }

  const acct = readAccounts().find((a) => a.usernameNorm === uCheck.usernameNorm);
  if (!acct) {
    recordAuthFailure();
    return { user: null, error: new Error('Invalid username or password.') };
  }

  const candidateHash = await derivePasswordHash(password, acct.salt);
  if (!timingSafeEqual(candidateHash, acct.passwordHash)) {
    recordAuthFailure();
    return { user: null, error: new Error('Invalid username or password.') };
  }

  resetAuthThrottle();
  persistActiveSession(acct);
  return { user: toPublicUser(acct), error: null };
}

export async function changeAccountPassword(usernameNorm, newPassword) {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.usernameNorm === usernameNorm);
  if (idx === -1) {
    return { error: new Error('Account not found.') };
  }

  const pwErr = validatePasswordFormat(newPassword, usernameNorm);
  if (pwErr) return { error: new Error(pwErr) };

  const newFp = await computePasswordFingerprint(newPassword);
  if (timingSafeEqual(accounts[idx].passwordFp, newFp)) {
    return { error: new Error('Choose a new password different from your current password.') };
  }
  if (accounts.some((a, i) => i !== idx && timingSafeEqual(a.passwordFp, newFp))) {
    return { error: new Error('This password is already used by another account. Choose a unique password.') };
  }

  const salt = randomSaltHex(16);
  const passwordHash = await derivePasswordHash(newPassword, salt);
  accounts[idx] = {
    ...accounts[idx],
    salt,
    passwordHash,
    passwordFp: newFp,
    updatedAt: new Date().toISOString(),
  };

  if (!writeAccounts(accounts)) {
    return { error: new Error('Could not update password in browser storage.') };
  }
  return { error: null };
}

export function updateAccountDisplayName(usernameNorm, rawName) {
  const cleanName = sanitizeLearnerName(rawName);
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.usernameNorm === usernameNorm);
  if (idx === -1) return { error: null };
  accounts[idx] = {
    ...accounts[idx],
    displayName: cleanName,
    updatedAt: new Date().toISOString(),
  };
  writeAccounts(accounts);
  return { error: null };
}

export function signOutLocal() {
  clearSessionMarkers();
  return { error: null };
}
