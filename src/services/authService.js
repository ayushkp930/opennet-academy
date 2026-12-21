import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_KEY &&
      SUPABASE_URL.startsWith('https://') &&
      !SUPABASE_URL.includes('YOUR_PROJECT_REF'),
  );
}

/**
 * Supabase client using PKCE (`flowType: 'pkce'`) and SDK-managed storage.
 * Zero custom localStorage JWT/refresh token keys, zero tokens in URL fragments.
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
  return `${window.location.origin}${window.location.pathname}`;
}

export async function getCurrentUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function signInWithGitHub() {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  return supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: getRedirectUrl(), scopes: 'read:user user:email' },
  });
}

export async function signInWithMagicLink(email) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  return supabase.auth.signInWithOtp({
    email: String(email || '').trim(),
    options: { emailRedirectTo: getRedirectUrl() },
  });
}

export async function signInWithPassword(email, password) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  return supabase.auth.signInWithPassword({ email: String(email || '').trim(), password });
}

export async function signUpWithPassword(email, password, fullName = '') {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  const cleanName = String(fullName || '').trim();
  return supabase.auth.signUp({
    email: String(email || '').trim(),
    password,
    options: {
      emailRedirectTo: getRedirectUrl(),
      data: cleanName ? { full_name: cleanName } : undefined,
    },
  });
}

export async function updateProfileName(fullName) {
  if (!supabase) return { error: null };
  const cleanName = String(fullName || '').trim();
  return supabase.auth.updateUser({ data: { full_name: cleanName } });
}

export async function sendPasswordReset(email) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  return supabase.auth.resetPasswordForEmail(String(email || '').trim(), { redirectTo: getRedirectUrl() });
}

export async function updatePassword(newPassword) {
  if (!supabase) return { error: new Error('Supabase is not configured. Running in Local Learning Mode.') };
  return supabase.auth.updateUser({ password: newPassword });
}

export async function signOutLocal() {
  if (!supabase) return { error: null };
  return supabase.auth.signOut({ scope: 'local' });
}

export async function signOutAllDevices() {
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
  return supabase.auth.onAuthStateChange(callback);
}
