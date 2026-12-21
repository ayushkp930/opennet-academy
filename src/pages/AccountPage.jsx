import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Fingerprint,
  Github,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress } from '../utils/progress.js';
import { TOTAL_STEPS } from '../data/stepRegistry.js';
import {
  listMfaFactors,
  sendPasswordReset,
  signInWithGitHub,
  signInWithMagicLink,
  updatePassword,
} from '../services/authService.js';
import ProgressRing from '../components/ProgressRing.jsx';
import CertificateCard from '../components/CertificateCard.jsx';

export default function AccountPage() {
  const {
    state,
    user,
    authLoading,
    cloudEnabled,
    syncStatus,
    passwordRecovery,
    setPasswordRecovery,
    setLearnerName,
    issueMasterCertificate,
    signOutLocal,
    signOutAll,
    clearDrafts,
    showToast,
  } = useOpenNet();

  const [email, setEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [holderName, setHolderName] = useState(state.learnerName || '');
  const [busy, setBusy] = useState(false);
  const [mfaCount, setMfaCount] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  const mp = useMemo(() => getMasterProgress(state), [state]);

  useEffect(() => {
    if (state.learnerName && !holderName) setHolderName(state.learnerName);
  }, [state.learnerName, holderName]);

  useEffect(() => {
    if (!user) { setMfaCount(0); return; }
    listMfaFactors().then(({ all }) => setMfaCount((all || []).filter((f) => f.status === 'verified').length));
  }, [user]);

  return (
    <div className="page-shell px-4 py-8 sm:px-6 lg:px-8 xl:px-10 space-y-6">
      {!cloudEnabled && (
        <div className="flex items-start gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/6 p-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
          <CloudOff className="mt-0.5 h-4.5 w-4.5 shrink-0 text-cyan-300" />
          <span>
            <strong className="text-white">Local Learning Mode</strong> — Your progress saves cleanly in this browser. Cloud sync &amp; cross-device certificate verification activate automatically once{' '}
            <code className="text-cyan-300">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-cyan-300">VITE_SUPABASE_ANON_KEY</code> are configured.
          </span>
        </div>
      )}

      {passwordRecovery && user && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (newPass.length < 10) return showToast('Use at least 10 characters.', 'warning');
            const { error } = await updatePassword(newPass);
            if (error) showToast(error.message, 'warning');
            else {
              showToast('Password updated.', 'success');
              setNewPass('');
              setPasswordRecovery(false);
            }
          }}
          className="glass-card rounded-2xl border border-cyan-400/40 p-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password (min 10 chars)"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white"
          />
          <button type="submit" className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950">
            Save Password
          </button>
        </form>
      )}

      {/* Auth + Security */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold text-white">Account</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10.5px] text-slate-300">
              {user ? <Cloud className="h-3.5 w-3.5 text-emerald-400" /> : <CloudOff className="h-3.5 w-3.5 text-cyan-300" />}
              {authLoading ? 'Loading…' : user ? syncStatus : cloudEnabled ? 'Signed out' : 'Local'}
            </span>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4 text-sm">
                <div className="font-semibold text-white">{user.email}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(user.identities || []).map((i) => (
                    <span key={i.id} className="rounded border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] uppercase text-cyan-200">
                      {i.provider}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={signOutLocal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
                <button
                  type="button"
                  onClick={signOutAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200"
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> Sign out all devices
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                disabled={busy || !cloudEnabled}
                onClick={async () => {
                  setBusy(true);
                  const { error } = await signInWithGitHub();
                  if (error) showToast(error.message, 'warning');
                  setBusy(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-45"
              >
                <Github className="h-4 w-4" /> Continue with GitHub (PKCE)
              </button>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const { error } = await signInWithMagicLink(email);
                  showToast(error ? error.message : 'Magic link sent — check your inbox.', error ? 'warning' : 'success');
                  setBusy(false);
                }}
                className="flex flex-col gap-2"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !cloudEnabled}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-45"
                >
                  <Mail className="h-4 w-4" /> Send Magic Link
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Security Panel */}
        <section className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">Security</h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>OAuth uses single-use PKCE codes; zero raw JWT or refresh tokens stored in custom localStorage keys.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Signing out wipes local drafts immediately and supports global session revocation (<code className="text-cyan-300">scope: 'global'</code>).</span>
            </li>
            <li className="flex items-start gap-2">
              <Fingerprint className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
              <span>
                MFA / Passkeys:{' '}
                {user
                  ? `${mfaCount} verified TOTP factor(s). Manage Passkeys in GitHub & Supabase Auth.`
                  : 'Protect your GitHub login with hardware Passkeys or TOTP MFA.'}
              </span>
            </li>
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              disabled={!cloudEnabled}
              onClick={async () => {
                const target = user?.email || email.trim();
                if (!target) return showToast('Enter your email first.', 'warning');
                const { error } = await sendPasswordReset(target);
                showToast(error ? error.message : 'Recovery link sent.', error ? 'warning' : 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 disabled:opacity-45"
            >
              <KeyRound className="h-3.5 w-3.5 text-cyan-400" /> Password Recovery
            </button>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" /> Reset Local Progress
              </button>
            ) : (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => { clearDrafts(); setConfirmClear(false); }}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Progress & Single Master Certificate Vault */}
      <section className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ProgressRing percent={mp.percent} size={68} stroke={6} color={mp.eligible ? '#34D399' : '#22D3EE'} />
            <div>
              <h2 className="text-xl font-extrabold text-white">Master Certificate Vault</h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                Steps: <strong className="text-white">{mp.completedSteps}/{TOTAL_STEPS}</strong> • Quizzes ≥80%:{' '}
                <strong className="text-emerald-300">{mp.quizzesPassed}/{TOTAL_STEPS}</strong> • Challenges:{' '}
                <strong className="text-cyan-300">{mp.challengesPassed}/{TOTAL_STEPS}</strong>
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:w-auto">
            <input
              value={holderName}
              disabled={!mp.eligible}
              onChange={(e) => { setHolderName(e.target.value); setLearnerName(e.target.value); }}
              placeholder="Your full name"
              className="rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 text-sm text-white placeholder-slate-500 disabled:opacity-45"
            />
            <button
              type="button"
              disabled={!mp.eligible}
              onClick={() => issueMasterCertificate(holderName)}
              className="hx-btn-lime inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
            >
              {mp.eligible ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {state.masterCertificate ? 'Re-issue Master Cert' : 'Generate Certificate'}
            </button>
          </div>
        </div>

        {!mp.eligible && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
            <span>Only one certificate exists on OpenNet Academy. Finish all {TOTAL_STEPS} sequential steps to unlock it.</span>
            <Link to={`/step/${mp.currentStep}`} className="shrink-0 font-mono text-cyan-300 hover:underline">
              Resume Step {mp.currentStep} →
            </Link>
          </div>
        )}

        {state.masterCertificate && <CertificateCard cert={state.masterCertificate} />}
      </section>
    </div>
  );
}
