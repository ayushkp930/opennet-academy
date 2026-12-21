import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import {
  getLoginCooldownRemainingSec,
  sendEmailOtp,
  sendPasswordReset,
  signInWithPassword,
  signUpWithPassword,
  verifyEmailOtp,
} from '../lib/auth.js';
import { TOTAL_QUIZ_QUESTIONS, TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';
import NetworkCanvas from '../components/NetworkCanvas.jsx';

export default function LoginPage() {
  const { user, cloudEnabled, enterGuestMode, setLearnerName, showToast } = useOpenNet();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'otp'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signupNotice, setSignupNotice] = useState('');

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const handleGuest = () => {
    enterGuestMode();
    navigate('/', { replace: true });
  };

  const handleResendOtp = async () => {
    if (!cloudEnabled || resendIn > 0 || busy) return;
    setBusy(true);
    try {
      const { error } = await sendEmailOtp(email);
      if (error) showToast(error.message, 'warning');
      else {
        setResendIn(30);
        showToast('New OTP sent — check your inbox (and spam folder).', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cloudEnabled) {
      showToast('Cloud auth is offline — click Continue as Guest to start immediately.', 'warning');
      return;
    }
    setBusy(true);
    setSignupNotice('');
    try {
      if (mode === 'otp') {
        if (!otpSent) {
          const { error } = await sendEmailOtp(email);
          if (error) showToast(error.message, 'warning');
          else {
            setOtpSent(true);
            setOtpCode('');
            setResendIn(30);
            showToast('OTP code sent — check your email inbox!', 'success');
          }
        } else {
          const { data, error } = await verifyEmailOtp(email, otpCode);
          if (error) showToast(error.message, 'warning');
          else if (data?.user) {
            showToast('Verified & signed in!', 'success');
            navigate('/', { replace: true });
          }
        }
      } else if (mode === 'signup') {
        const cleanName = fullName.trim();
        if (cleanName.length < 2) {
          showToast('Please enter your full name (for your certificate).', 'warning');
          return;
        }
        if (password.length < 8) {
          showToast('Password must be at least 8 characters.', 'warning');
          return;
        }
        setLearnerName(cleanName);
        const { data, error } = await signUpWithPassword(email, password, cleanName);
        if (error) {
          showToast(error.message, 'warning');
        } else if (data?.session) {
          showToast('Account created & signed in!', 'success');
          navigate('/', { replace: true });
        } else {
          setSignupNotice('Account created! Check your email to confirm, then sign in with your password.');
          showToast('Confirmation email sent — verify to sign in.', 'success');
        }
      } else {
        const { data, error } = await signInWithPassword(email, password);
        if (error) {
          showToast(error.message, 'warning');
        } else if (data?.user) {
          showToast('Welcome back!', 'success');
          navigate('/', { replace: true });
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const target = email.trim();
    if (!target) {
      showToast('Enter your email address first, then click Forgot Password.', 'warning');
      return;
    }
    setBusy(true);
    const { error } = await sendPasswordReset(target);
    showToast(error ? error.message : 'Password recovery link sent — check your email.', error ? 'warning' : 'success');
    setBusy(false);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0D0E10] text-[#F3F4F6]">
      <NetworkCanvas />
      {/* Subtle Haulix Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_55%_45%_at_18%_22%,rgba(34,211,238,0.12),transparent_65%),radial-gradient(ellipse_48%_42%_at_82%_78%,rgba(124,108,246,0.13),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1280px] flex-col justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* LEFT SHOWCASE */}
          <section className="space-y-6 lg:col-span-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9F269]/30 bg-[#17191C]">
                <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
                  <path
                    d="M16 4C18.5 4 19.5 10.5 21 12C22.5 13.5 28 14.5 28 16C28 17.5 22.5 18.5 21 20C19.5 21.5 18.5 28 16 28C13.5 28 12.5 21.5 11 20C9.5 18.5 4 17.5 4 16C4 14.5 9.5 13.5 11 12C12.5 10.5 13.5 4 16 4Z"
                    fill="#D9F269"
                  />
                </svg>
              </div>
              <div>
                <div className="text-base font-bold tracking-tight text-white">OpenNet Academy</div>
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#22D3EE]">
                  100% Free · Open Access · Sequential
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9F269]/30 bg-[#D9F269]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#D9F269]">
                <Sparkles className="h-3 w-3" /> Zero paywalls · Real packet labs
              </span>
              <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                Master Computer Networking{' '}
                <span className="bg-gradient-to-r from-[#22D3EE] via-[#D9F269] to-[#34D399] bg-clip-text text-transparent">
                  Step by Step
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#9CA3AF] sm:text-[15px]">
                From Ethernet &amp; CIDR subnetting to eBPF/XDP, Post-Quantum TLS, Blockchain P2P, Control Plane, Telemetry, and India DPDP Act — all in one dark command deck with live animated simulations.
              </p>
            </div>

            {/* Compact KPI Bento */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { val: `${TOTAL_STEPS}`, lbl: 'Steps', color: '#D9F269' },
                { val: `${TOTAL_SLIDES}`, lbl: 'Slides', color: '#22D3EE' },
                { val: `${TOTAL_QUIZ_QUESTIONS}`, lbl: 'MCQs', color: '#A855F7' },
                { val: '10', lbl: 'Live Labs', color: '#34D399' },
              ].map((s) => (
                <div key={s.lbl} className="rounded-2xl border border-white/[0.08] bg-[#17191C]/90 px-3.5 py-3 backdrop-blur-md">
                  <div className="font-mono text-xl font-bold tabular-nums" style={{ color: s.color }}>
                    {s.val}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8B919C]">{s.lbl}</div>
                </div>
              ))}
            </div>

            <ul className="space-y-2.5 text-xs text-[#D1D5DB] sm:text-sm">
              {[
                { icon: Flame, color: '#F59E0B', text: 'Track daily learning streaks with a live activity heatmap.' },
                { icon: ShieldCheck, color: '#34D399', text: 'Email + Password & Email OTP (PKCE) — zero raw tokens in localStorage.' },
                { icon: Award, color: '#22D3EE', text: 'One hard-earned Master Certificate with SHA-256 hash & QR verify.' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text} className="flex items-start gap-2.5">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: item.color }} />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            <div className="pt-1 text-xs text-[#7A808A]">
              Checking someone&apos;s certificate?{' '}
              <Link to="/verify" className="font-mono font-semibold text-[#22D3EE] hover:underline">
                Verify Certificate ID →
              </Link>
            </div>
          </section>

          {/* RIGHT AUTH CARD */}
          <section className="lg:col-span-6 lg:pl-6">
            <div className="mx-auto w-full max-w-[460px] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#14161A]/92 shadow-2xl backdrop-blur-xl">
              <div className="border-b border-white/[0.06] px-6 pt-6 pb-4">
                <h2 className="text-xl font-bold text-white">
                  {mode === 'signin' ? 'Sign in to OpenNet' : mode === 'signup' ? 'Create free account' : 'Sign in with Email OTP'}
                </h2>
                <p className="mt-1 text-xs text-[#8B919C]">
                  {cloudEnabled
                    ? 'Sync your 30-step progress, streak & Master Certificate across devices.'
                    : 'Cloud auth env vars are not set on this host — Guest Mode works 100% locally.'}
                </p>

                {/* Mode Switcher */}
                <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-[#0D0E10] p-1">
                  {[
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Sign Up' },
                    { id: 'otp', label: 'Email OTP' },
                  ].map((tab) => {
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setMode(tab.id);
                          setOtpSent(false);
                          setOtpCode('');
                          setSignupNotice('');
                        }}
                        className={`rounded-lg py-2 text-xs font-semibold transition ${
                          active ? 'bg-[#D9F269] text-[#0D0E10]' : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 px-6 py-5">
                {getLoginCooldownRemainingSec() > 0 && (
                  <p role="alert" className="rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3 py-2 font-mono text-[11px] text-[#FEF3C7]">
                    Login temporarily throttled — wait {getLoginCooldownRemainingSec()}s before retrying.
                  </p>
                )}

                {signupNotice && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 p-3 text-xs text-[#A7F3D0]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{signupNotice}</span>
                  </div>
                )}

                {otpSent && mode === 'otp' && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-3 text-xs text-[#CFFAFE]">
                    <div className="flex items-start gap-2">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        OTP sent to <strong className="text-white">{email.trim()}</strong>. Enter the 6-digit code below.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setOtpSent(false); setOtpCode(''); }}
                      className="shrink-0 font-mono text-[10.5px] font-semibold text-[#22D3EE] hover:underline"
                    >
                      Change
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="login-fullname" className="block font-mono text-[10.5px] uppercase tracking-wider text-[#8B919C]">
                        Full Name (for certificate)
                      </label>
                      <div className="relative mt-1">
                        <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E737D]" />
                        <input
                          id="login-fullname"
                          type="text"
                          autoComplete="name"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0D0E10] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#4B5563] focus:border-[#D9F269] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="login-email" className="block font-mono text-[10.5px] uppercase tracking-wider text-[#8B919C]">
                      Email Address
                    </label>
                    <div className="relative mt-1">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E737D]" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        disabled={mode === 'otp' && otpSent}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0D0E10] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#4B5563] focus:border-[#D9F269] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  </div>

                  {mode === 'otp' && otpSent && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-otp" className="font-mono text-[10.5px] uppercase tracking-wider text-[#8B919C]">
                          Email OTP Code
                        </label>
                        <button
                          type="button"
                          disabled={resendIn > 0 || busy}
                          onClick={handleResendOtp}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:underline disabled:text-[#6E737D] disabled:no-underline"
                        >
                          <RefreshCw className="h-3 w-3" />
                          {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
                        </button>
                      </div>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={8}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                        placeholder="Enter 6-digit code"
                        className="mt-1 w-full rounded-xl border border-[#22D3EE]/35 bg-[#0D0E10] px-4 py-2.5 text-center font-mono text-lg font-bold tracking-[0.35em] text-white placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder-[#4B5563] focus:border-[#D9F269] focus:outline-none"
                      />
                    </div>
                  )}

                  {mode !== 'otp' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-password" className="font-mono text-[10.5px] uppercase tracking-wider text-[#8B919C]">
                          Password
                        </label>
                        {mode === 'signin' && (
                          <button
                            type="button"
                            onClick={handleReset}
                            className="text-[11px] font-medium text-[#22D3EE] hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative mt-1">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E737D]" />
                        <input
                          id="login-password"
                          type={showPass ? 'text' : 'password'}
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          required
                          minLength={mode === 'signup' ? 8 : undefined}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0D0E10] py-2.5 pl-10 pr-10 text-sm text-white placeholder-[#4B5563] focus:border-[#D9F269] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={showPass ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPass((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E737D] hover:text-white"
                        >
                          {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy || !cloudEnabled}
                    className="hx-btn-lime flex w-full items-center justify-center gap-2 py-2.5 text-sm font-bold disabled:opacity-45"
                  >
                    {mode === 'signin' ? (
                      <>
                        <KeyRound className="h-4 w-4" /> {busy ? 'Signing in…' : 'Sign In'}
                      </>
                    ) : mode === 'signup' ? (
                      <>
                        <UserRound className="h-4 w-4" /> {busy ? 'Creating…' : 'Create Account'}
                      </>
                    ) : otpSent ? (
                      <>
                        <ShieldCheck className="h-4 w-4" /> {busy ? 'Verifying…' : 'Verify & Sign In'}
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" /> {busy ? 'Sending…' : 'Send OTP Code'}
                      </>
                    )}
                  </button>
                </form>

                {/* Continue as Guest */}
                <div className="border-t border-white/[0.06] pt-4">
                  <button
                    type="button"
                    onClick={handleGuest}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/8 px-4 py-2.5 text-xs font-semibold text-[#67E8F9] transition hover:border-[#22D3EE]/60 hover:bg-[#22D3EE]/15 sm:text-sm"
                  >
                    <span>Continue as Guest (No Login Required)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="mt-2 text-center text-[11px] text-[#6E737D]">
                    Guest progress stays saved in this browser. Sign in anytime for cloud sync.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
