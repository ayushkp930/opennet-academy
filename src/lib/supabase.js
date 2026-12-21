import { createClient } from '@supabase/supabase-js';
import { isSafeUrl } from '../utils/sanitize.js';

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || '';
const SUPABASE_KEY =
  import.meta.env?.VITE_SUPABASE_ANON_KEY || import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || '';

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
 * Supabase client initialized with PKCE (`flowType: 'pkce'`), persistent sessions,
 * and automatic token refresh.
 *
 * `detectSessionInUrl` is intentionally `false` so our deterministic boot handler
 * (`handleAuthCallbackOnBoot` in `src/lib/auth.js`) exchanges `?code=...` EXACTLY
 * once and strips query params without disturbing `HashRouter` (`/#/`) routes.
 *
 * Zero raw JWTs or refresh tokens are stored in document.cookie or custom localStorage keys.
 */
export const supabase = isSupabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function getEmailRedirectUrl() {
  if (typeof window === 'undefined') return '';
  const candidate = `${window.location.origin}${window.location.pathname}`;
  return isSafeUrl(candidate) ? candidate : window.location.origin;
}
