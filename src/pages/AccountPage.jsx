import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress } from '../utils/progress.js';
import { getEffectiveStreak } from '../utils/streak.js';
import { TOTAL_STEPS } from '../data/stepRegistry.js';
import {
  getLoginCooldownRemainingSec,
  getSessionRemainingDays,
  OTP_RESEND_COOLDOWN_SEC,
  sanitizeOtpCode,
  sendEmailSignInLinkAndOtp,
  validateEmail,
  verifyEmailOtpCode,
} from '../lib/auth.js';
import ProgressRing from '../components/ProgressRing.jsx';
import CertificateCard from '../components/CertificateCard.jsx';

export default function AccountPage() {
  const {
    state,
    user,
    authLoading,
    cloudEnabled,
    syncStatus,
    setLearnerName,
    saveProfileName,
    issueMasterCertificate,
    signOutLocal,
    signOutAll,
    clearDrafts,
    showToast,
  } = useOpenNet();

  const [step, setStep] = useState('email'); // 'email' | 'verify'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [inlineError, setInlineError] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [holderName, setHolderName] = useState(state.learnerName || '');
  const [busy, setBusy] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const mp = useMemo(() => getMasterProgress(state), [state]);
  const streak = useMemo(() => getEffectiveStreak(state.streak, new Date(), 14), [state.streak]);
  const cooldown = getLoginCooldownRemainingSec();

  useEffect(() => {
    setHolderName((cur) => (cur ? cur : state.learnerName || ''));
  }, [state.learnerName]);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const handleSaveName = async (e) => {
    e?.preventDefault?.();
    const clean = holderName.trim();
    if (clean.length < 2) {
      showToast('Enter your full name (at least 2 characters).', 'warning');
      return;
    }
    setSavingName(true);
    await saveProfileName(clean);
    setHolderName(clean);
    setSavingName(false);
  };

  const handleSend = async (e) => {
    e?.preventDefault?.();
    setInlineError('');
    const check = validateEmail(email);
    if (!check.ok) {
      setInlineError(check.error);
      return;
    }
    setBusy(true);
    try {
      const { error } = await sendEmailSignInLinkAndOtp(check.email);
      if (error) {
        setInlineError(error.message);
        showToast(error.message, 'warning');
      } else {
        setEmail(check.email);
        setOtp('');
        setStep('verify');
        setResendIn(OTP_RESEND_COOLDOWN_SEC);
        showToast('Magic Link & 6-digit code sent — check your inbox.', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setInlineError('');
    const clean = sanitizeOtpCode(otp);
    if (clean.length !== 6) {
      setInlineError('Enter all 6 digits from your verification email.');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await verifyEmailOtpCode(email, clean);
      if (error) {
        setInlineError(error.message);
        showToast(error.message, 'warning');
      } else if (data?.user) {
        setStep('email');
        setOtp('');
        showToast('Signed in! Syncing your progress…', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell py-6 space-y-6">
      {/* Daily Learning Streak Strip */}
      <section className="hx-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                streak.activeToday
                  ? 'border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FBBF24]'
                  : 'border-white/[0.08] bg-[#1F2227] text-[#7A808A]'
              }`}
            >
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
                  {streak.current}
                </span>
                <span className="text-sm font-medium text-[#9CA3AF]">day streak</span>
                {streak.activeToday && (
                  <span className="rounded-full border border-[#34D399]/35 bg-[#34D399]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6EE7B7]">
                    Active today
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#7A808A]">
                Best streak: <strong className="text-[#D1D5DB]">{streak.longest}d</strong> · Active days (last 30d):{' '}
                <strong className="text-[#D1D5DB]">{streak.totalActiveDays}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5" aria-label="14-day activity streak">
            {streak.days.map((d) => (
              <div key={d.key} className="flex flex-col items-center gap-1" title={`${d.key}${d.active ? ' (Active)' : ''}`}>
                <span
                  className={`h-6 w-4 rounded-md border transition sm:w-5 ${
                    d.active
                      ? 'border-[#F59E0B]/60 bg-[#F59E0B]/80 shadow-[0_0_10px_-3px_rgba(245,158,11,0.7)]'
                      : d.isToday
                        ? 'border-[#D9F269]/60 bg-[#1F2227]'
                        : 'border-white/[0.05] bg-[#111316]'
                  }`}
                />
                <span className={`font-mono text-[9px] ${d.isToday ? 'font-bold text-[#D9F269]' : 'text-[#6E737D]'}`}>
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editable Display & Certificate Full Name Card */}
      <section className="hx-card rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSaveName} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="profile-cert-name"
              className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#22D3EE]"
            >
              <UserRound className="h-3.5 w-3.5" />
              Display Name &amp; Certificate Full Name
            </label>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Type the exact name you want printed on your Master Certificate (never auto-filled from your email).
            </p>
            <input
              id="profile-cert-name"
              type="text"
              autoComplete="name"
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value);
                setLearnerName(e.target.value);
              }}
              placeholder="Enter your full name"
              className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#070D19] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#475569] focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="hx-btn-lime inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold disabled:opacity-45"
          >
            <Save className="h-4 w-4" />
            {savingName ? 'Saving…' : 'Save Name'}
          </button>
        </form>
      </section>

      {/* Auth + Security */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="hx-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold text-white">Account</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10.5px] text-slate-300">
              {user ? <Cloud className="h-3.5 w-3.5 text-emerald-400" /> : <CloudOff className="h-3.5 w-3.5 text-cyan-300" />}
              {authLoading ? 'Loading…' : user ? syncStatus : state.guestMode ? 'Guest' : 'Signed out'}
            </span>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-400/15 bg-[#070D19]/75 p-4 text-sm">
                <div className="font-semibold text-white">{state.learnerName || 'Learner'}</div>
                <div className="mt-0.5 break-all text-xs text-[#94A3B8]">{user.email}</div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#22D3EE]">
                    Passwordless Email
                  </span>
                  <span className="rounded border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 font-mono text-[10px] text-[#34D399]">
                    14d Session · {getSessionRemainingDays()}d left
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={signOutLocal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
                <button
                  type="button"
                  onClick={signOutAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:border-rose-400/70"
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> Sign out all devices
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">
                  {state.guestMode
                    ? 'Guest Mode active — sign in to sync progress across devices.'
                    : 'Sign in with a Magic Link or 6-digit Email OTP.'}
                </span>
                <Link
                  to="/login"
                  className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#D9F269] hover:underline"
                >
                  <LogIn className="h-3 w-3" /> Full Login
                </Link>
              </div>

              {(cooldown > 0 || inlineError) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-2.5 text-xs text-[#FEF3C7]"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                  <span>{inlineError || `Throttled — wait ${cooldown}s before retrying.`}</span>
                </div>
              )}

              {step === 'email' ? (
                <form onSubmit={handleSend} className="space-y-2.5" noValidate>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busy || cooldown > 0 || !cloudEnabled}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-45"
                  >
                    <Mail className="h-4 w-4" />
                    {busy ? 'Sending…' : 'Send Magic Link & 6-Digit Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerify} className="space-y-2.5" noValidate>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-2 text-xs text-[#CFFAFE]">
                    <span className="truncate">
                      Sent to <strong className="text-white">{email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('email');
                        setOtp('');
                        setInlineError('');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] text-[#22D3EE] hover:underline"
                    >
                      <ArrowLeft className="h-3 w-3" /> Change
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Click the Magic Link in your inbox OR enter the 6-digit code below.
                  </p>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(sanitizeOtpCode(e.target.value))}
                    placeholder="000000"
                    className="w-full rounded-xl border border-[#22D3EE]/35 bg-slate-950/85 px-4 py-2.5 text-center font-mono text-xl font-bold tracking-[0.4em] text-white placeholder:text-sm placeholder-slate-600 focus:border-[#D9F269] focus:outline-none"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={resendIn > 0 || busy}
                      onClick={handleSend}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#22D3EE] hover:underline disabled:text-slate-500 disabled:no-underline"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend'}
                    </button>
                    <button
                      type="submit"
                      disabled={busy || otp.length !== 6 || cooldown > 0}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-45"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {busy ? 'Verifying…' : 'Verify & Sign In'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Security Panel */}
        <section className="hx-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">Security</h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Passwordless Email Auth (Magic Link + 6-digit OTP) via PKCE — zero passwords stored and zero raw JWTs in cookies.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>14-day session time-box (<code className="text-cyan-300">336h</code>), global revocation (<code className="text-cyan-300">scope: &apos;global&apos;</code>), and 60s OTP resend cooldown.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Strict Row Level Security (RLS) restricts every profile &amp; progress row to its owner; certificate minting is verified server-side.</span>
            </li>
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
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
                  onClick={() => {
                    clearDrafts();
                    setConfirmClear(false);
                  }}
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
      <section className="hx-card rounded-xl p-6 space-y-5">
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

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <input
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value);
                setLearnerName(e.target.value);
              }}
              placeholder="Enter your full name"
              aria-label="Enter your full name"
              className="rounded-xl border border-white/[0.1] bg-[#070D19] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#475569] focus:border-[#22D3EE] focus:outline-none"
            />
            <button
              type="button"
              disabled={!mp.eligible || holderName.trim().length < 2}
              onClick={() => issueMasterCertificate(holderName.trim())}
              className="hx-btn-lime inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
            >
              {mp.eligible && holderName.trim().length >= 2 ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {state.masterCertificate ? 'Re-issue Master Cert' : 'Generate Certificate'}
            </button>
          </div>
        </div>

        <p className="font-mono text-[11px] text-[#94A3B8]">
          Certificate preview name:{' '}
          <strong className={holderName.trim().length >= 2 ? 'text-[#22D3EE]' : 'text-[#FBBF24]'}>
            {holderName.trim() || 'Learner Name'}
          </strong>
          {holderName.trim().length > 0 && holderName.trim().length < 2 && (
            <span className="ml-2 text-[#F87171]">(Minimum 2 characters required)</span>
          )}
        </p>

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
