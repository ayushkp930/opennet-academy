import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  Fingerprint,
  Flame,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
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
  listMfaFactors,
  sendEmailOtp,
  sendPasswordReset,
  signInWithPassword,
  signUpWithPassword,
  updatePassword,
  verifyEmailOtp,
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
    passwordRecovery,
    setPasswordRecovery,
    setLearnerName,
    saveProfileName,
    issueMasterCertificate,
    signOutLocal,
    signOutAll,
    clearDrafts,
    showToast,
  } = useOpenNet();

  const [authTab, setAuthTab] = useState('signin'); // 'signin' | 'signup' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [holderName, setHolderName] = useState(state.learnerName || '');
  const [busy, setBusy] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [mfaCount, setMfaCount] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  const mp = useMemo(() => getMasterProgress(state), [state]);
  const streak = useMemo(() => getEffectiveStreak(state.streak, new Date(), 14), [state.streak]);

  // Sync saved learnerName only when user hasn't started typing a different value
  useEffect(() => {
    setHolderName((cur) => (cur ? cur : state.learnerName || ''));
  }, [state.learnerName]);

  useEffect(() => {
    if (!user) { setMfaCount(0); return; }
    listMfaFactors().then(({ all }) => setMfaCount((all || []).filter((f) => f.status === 'verified').length));
  }, [user]);

  useEffect(() => {
    if (resendIn <= 0) return;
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

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (newPass.length < 8) {
      showToast('Use at least 8 characters for your password.', 'warning');
      return;
    }
    if (newPass !== confirmPass) {
      showToast('Passwords do not match.', 'warning');
      return;
    }
    setSavingPass(true);
    const { error } = await updatePassword(newPass);
    setSavingPass(false);
    if (error) showToast(error.message, 'warning');
    else {
      showToast('Password saved! You can now sign in with email + password.', 'success');
      setNewPass('');
      setConfirmPass('');
      setPasswordRecovery(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!cloudEnabled) {
      showToast('Supabase env vars are not set on this host.', 'warning');
      return;
    }
    setBusy(true);
    try {
      if (authTab === 'otp') {
        if (!otpSent) {
          const { error } = await sendEmailOtp(email);
          if (error) showToast(error.message, 'warning');
          else {
            setOtpSent(true);
            setOtpCode('');
            setResendIn(30);
            showToast('OTP code sent — check your inbox.', 'success');
          }
        } else {
          const { data, error } = await verifyEmailOtp(email, otpCode);
          if (error) showToast(error.message, 'warning');
          else if (data?.user) {
            setOtpSent(false);
            setOtpCode('');
            showToast('Verified & signed in!', 'success');
          }
        }
      } else if (authTab === 'signup') {
        const cleanName = signupName.trim();
        if (cleanName.length < 2) {
          showToast('Enter your full name (for your certificate).', 'warning');
          return;
        }
        if (password.length < 8) {
          showToast('Password must be at least 8 characters.', 'warning');
          return;
        }
        setLearnerName(cleanName);
        setHolderName(cleanName);
        const { data, error } = await signUpWithPassword(email, password, cleanName);
        if (error) showToast(error.message, 'warning');
        else if (data?.session) showToast('Account created & signed in!', 'success');
        else showToast('Account created — check your email to confirm before signing in.', 'success');
      } else {
        const { error } = await signInWithPassword(email, password);
        showToast(error ? error.message : 'Signed in successfully!', error ? 'warning' : 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell py-6 space-y-6">
      {!cloudEnabled && (
        <div className="flex items-start gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/6 p-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
          <CloudOff className="mt-0.5 h-4.5 w-4.5 shrink-0 text-cyan-300" />
          <span>
            <strong className="text-white">Local Learning Mode</strong> — Your progress saves cleanly in this browser. Cloud sync &amp; cross-device certificate verification activate once{' '}
            <code className="text-cyan-300">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-cyan-300">VITE_SUPABASE_ANON_KEY</code> are configured.
          </span>
        </div>
      )}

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
                <span className="text-sm font-medium text-[#9CA3AF]">
                  day streak
                </span>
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
            <label htmlFor="profile-cert-name" className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              <UserRound className="h-3.5 w-3.5" />
              Display Name &amp; Certificate Full Name
            </label>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Type the exact name you want printed on your Master Certificate (never forced to your email prefix).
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
              className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#060913] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#475569] focus:border-[#22D3EE] focus:outline-none"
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
              {authLoading ? 'Loading…' : user ? syncStatus : state.guestMode ? 'Guest' : cloudEnabled ? 'Signed out' : 'Local'}
            </span>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-400/15 bg-[#070D19]/75 p-4 text-sm">
                <div className="font-semibold text-white">{state.learnerName || user.user_metadata?.full_name || user.email}</div>
                <div className="mt-0.5 text-xs text-[#94A3B8]">{user.email}</div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {(user.identities || []).map((i) => (
                    <span key={i.id} className="rounded border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#22D3EE]">
                      {i.provider}
                    </span>
                  ))}
                  <span className="rounded border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 font-mono text-[10px] text-[#34D399]">
                    14d Session · {getSessionRemainingDays()}d left
                  </span>
                </div>
              </div>

              {/* Always-available Set / Change Password form (works after Email OTP or Recovery!) */}
              <form
                onSubmit={handleSavePassword}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  passwordRecovery ? 'border-[#D9F269]/60 bg-[#D9F269]/6' : 'border-slate-800 bg-slate-950/55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                    <KeyRound className="h-3.5 w-3.5" />
                    {passwordRecovery ? 'Reset Password Required' : 'Set / Change Password'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1"
                  >
                    {showNewPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showNewPass ? 'Hide' : 'Show'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Signed in via Email OTP? Set a password here so you can log in directly with email + password next time.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#D9F269] focus:outline-none"
                  />
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Confirm password"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#D9F269] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPass || !newPass}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-45"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {savingPass ? 'Saving…' : 'Save Password'}
                </button>
              </form>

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
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">
                  {state.guestMode ? 'Browsing in Guest Mode (local only).' : 'Sign in to sync progress & certificates.'}
                </span>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#D9F269] hover:underline"
                >
                  <LogIn className="h-3 w-3" /> Full Login Page
                </Link>
              </div>

              {getLoginCooldownRemainingSec() > 0 && (
                <p role="alert" className="rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3 py-2 font-mono text-[11px] text-[#FEF3C7]">
                  Login temporarily throttled — wait {getLoginCooldownRemainingSec()}s before retrying.
                </p>
              )}

              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#0D0E10] p-1">
                {[
                  ['signin', 'Password'],
                  ['signup', 'Sign Up'],
                  ['otp', 'Email OTP'],
                ].map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={authTab === id}
                    onClick={() => { setAuthTab(id); setOtpSent(false); setOtpCode(''); }}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      authTab === id ? 'bg-[#D9F269] text-[#0D0E10]' : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {otpSent && authTab === 'otp' && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-2 text-xs text-[#CFFAFE]">
                  <span className="truncate">Code sent to <strong className="text-white">{email.trim()}</strong></span>
                  <button
                    type="button"
                    onClick={() => { setOtpSent(false); setOtpCode(''); }}
                    className="shrink-0 font-mono text-[10.5px] font-semibold text-[#22D3EE] hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-2">
                {authTab === 'signup' && (
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  autoComplete="email"
                  required
                  disabled={authTab === 'otp' && otpSent}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
                />
                {authTab === 'otp' && otpSent && (
                  <div className="space-y-1.5">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={resendIn > 0 || busy}
                        onClick={async () => {
                          setBusy(true);
                          const { error } = await sendEmailOtp(email);
                          if (error) showToast(error.message, 'warning');
                          else { setResendIn(30); showToast('New OTP sent — check your inbox.', 'success'); }
                          setBusy(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:underline disabled:text-slate-500 disabled:no-underline"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="Enter 6-digit OTP code"
                      className="w-full rounded-xl border border-[#22D3EE]/35 bg-slate-950/85 px-4 py-2.5 text-center font-mono text-base font-bold tracking-[0.3em] text-white placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                )}
                {authTab !== 'otp' && (
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={authTab === 'signup' ? 8 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={authTab === 'signup' ? 'Create password (min 8 chars)' : 'Your password'}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy || !cloudEnabled}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-45"
                >
                  {authTab === 'otp' ? (
                    otpSent ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> {busy ? 'Verifying…' : 'Verify & Sign In'}
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" /> {busy ? 'Sending…' : 'Send OTP Code'}
                      </>
                    )
                  ) : authTab === 'signup' ? (
                    <>
                      <UserRound className="h-4 w-4" /> Create Account
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" /> Sign In with Password
                    </>
                  )}
                </button>
              </form>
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
              <span>Supports Email + Password and Email OTP verification (PKCE session flow) with zero raw JWTs in custom localStorage keys.</span>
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
                  ? `${mfaCount} verified TOTP factor(s). Manage MFA in Supabase Auth & use a strong unique password.`
                  : 'Protect your account with a strong unique password, Email OTP, and optional TOTP MFA.'}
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
                showToast(error ? error.message : 'Recovery link sent — check your inbox.', error ? 'warning' : 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 disabled:opacity-45"
            >
              <KeyRound className="h-3.5 w-3.5 text-cyan-400" /> Send Password Reset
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

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:w-auto">
            <input
              value={holderName}
              onChange={(e) => { setHolderName(e.target.value); setLearnerName(e.target.value); }}
              placeholder="Enter your full name"
              aria-label="Enter your full name"
              className="rounded-xl border border-white/[0.1] bg-[#060913] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#475569] focus:border-[#22D3EE] focus:outline-none"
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
