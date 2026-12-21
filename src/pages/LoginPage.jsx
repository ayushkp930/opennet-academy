import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Flame,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import {
  getLoginCooldownRemainingSec,
  OTP_RESEND_COOLDOWN_SEC,
  sanitizeOtpCode,
  sendEmailSignInLinkAndOtp,
  validateEmail,
  verifyEmailOtpCode,
} from '../lib/auth.js';
import { TOTAL_QUIZ_QUESTIONS, TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';
import NetworkCanvas from '../components/NetworkCanvas.jsx';

export default function LoginPage() {
  const { user, cloudEnabled, enterGuestMode, showToast } = useOpenNet();
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'verify'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [inlineError, setInlineError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const cooldown = getLoginCooldownRemainingSec();

  const handleGuest = () => {
    enterGuestMode();
    navigate('/', { replace: true });
  };

  const handleSendEmail = async (e) => {
    e?.preventDefault?.();
    setInlineError('');
    if (!cloudEnabled) {
      setInlineError('Cloud sign-in is offline. Click Continue as Guest to keep learning.');
      return;
    }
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
        showToast('Sign-in link & 6-digit code sent! Check your inbox.', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || busy) return;
    setInlineError('');
    setBusy(true);
    try {
      const { error } = await sendEmailSignInLinkAndOtp(email);
      if (error) {
        setInlineError(error.message);
        showToast(error.message, 'warning');
      } else {
        setResendIn(OTP_RESEND_COOLDOWN_SEC);
        showToast('New Magic Link & 6-digit code sent!', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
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
        showToast('Verified & signed in! Syncing your progress…', 'success');
        navigate('/', { replace: true });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#070D19] text-[#F1F5F9]">
      <NetworkCanvas />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_55%_45%_at_18%_22%,rgba(34,211,238,0.12),transparent_65%),radial-gradient(ellipse_48%_42%_at_82%_78%,rgba(168,85,247,0.12),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1280px] flex-col justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* LEFT SHOWCASE */}
          <section className="space-y-6 lg:col-span-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9F269]/30 bg-[#0E172A]">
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
              <p className="max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-[15px]">
                From Ethernet &amp; CIDR subnetting to eBPF/XDP, Post-Quantum TLS, Blockchain P2P, Control Plane, Telemetry, and India DPDP Act — all in one interactive studio.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { val: `${TOTAL_STEPS}`, lbl: 'Steps', color: '#D9F269' },
                { val: `${TOTAL_SLIDES}`, lbl: 'Slides', color: '#22D3EE' },
                { val: `${TOTAL_QUIZ_QUESTIONS}`, lbl: 'MCQs', color: '#A855F7' },
                { val: '10', lbl: 'Live Labs', color: '#34D399' },
              ].map((s) => (
                <div key={s.lbl} className="rounded-2xl border border-slate-400/15 bg-[#0E172A]/85 px-3.5 py-3 backdrop-blur-md">
                  <div className="font-mono text-xl font-bold tabular-nums" style={{ color: s.color }}>
                    {s.val}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#94A3B8]">{s.lbl}</div>
                </div>
              ))}
            </div>

            <ul className="space-y-2.5 text-xs text-[#CBD5E1] sm:text-sm">
              {[
                { icon: Flame, color: '#FBBF24', text: 'Track daily learning streaks with a live activity heatmap.' },
                { icon: ShieldCheck, color: '#34D399', text: 'Passwordless Email (Magic Link + 6-digit OTP, PKCE) — progress stays saved automatically.' },
                { icon: Award, color: '#22D3EE', text: 'One hard-earned Master Certificate verified server-side with SHA-256 & QR.' },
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

            <div className="pt-1 text-xs text-[#64748B]">
              Checking someone&apos;s certificate?{' '}
              <Link to="/verify" className="font-mono font-semibold text-[#22D3EE] hover:underline">
                Verify Certificate ID →
              </Link>
            </div>
          </section>

          {/* RIGHT 2-STEP PASSWORDLESS EMAIL AUTH CARD */}
          <section className="lg:col-span-6 lg:pl-6">
            <div className="mx-auto w-full max-w-[450px] overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0E172A]/92 shadow-2xl backdrop-blur-xl">
              <div className="border-b border-slate-400/10 px-6 pt-6 pb-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-white">
                    {step === 'email' ? 'Passwordless Sign In' : 'Check your inbox'}
                  </h2>
                  <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                    Step {step === 'email' ? '1' : '2'} / 2
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                  {step === 'email'
                    ? 'No passwords needed. Enter your email to receive BOTH a Magic Link and a 6-digit verification code.'
                    : 'Click the Magic Link in your inbox OR enter the 6-digit code below.'}
                </p>
              </div>

              <div className="space-y-4 px-6 py-6">
                {(cooldown > 0 || inlineError) && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-3 text-xs text-[#FEF3C7]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                    <span>
                      {inlineError || `Too many attempts — wait ${cooldown}s before retrying.`}
                    </span>
                  </div>
                )}

                {step === 'email' ? (
                  <form onSubmit={handleSendEmail} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block font-mono text-[10.5px] uppercase tracking-wider text-[#94A3B8]"
                      >
                        Email Address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          required
                          maxLength={120}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-slate-400/20 bg-[#070D19] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#475569] focus:border-[#D9F269] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy || cooldown > 0}
                      className="hx-btn-lime flex min-h-[44px] w-full items-center justify-center gap-2 py-2.5 text-sm font-bold disabled:opacity-45"
                    >
                      <Mail className="h-4 w-4" />
                      {busy ? 'Sending link & code…' : 'Send Magic Link & 6-Digit Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
                    <div className="rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-3 text-xs text-[#CFFAFE]">
                      <div className="flex items-start gap-2">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                        <span>
                          Sent to <strong className="break-all text-white">{email}</strong>.
                          Click the Magic Link in your email <strong>OR</strong> enter the 6-digit code below.
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="login-otp"
                          className="font-mono text-[10.5px] uppercase tracking-wider text-[#94A3B8]"
                        >
                          6-Digit Verification Code
                        </label>
                        <button
                          type="button"
                          disabled={resendIn > 0 || busy}
                          onClick={handleResend}
                          className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#22D3EE] hover:underline disabled:text-[#64748B] disabled:no-underline"
                        >
                          <RefreshCw className="h-3 w-3" />
                          {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend'}
                        </button>
                      </div>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        value={otp}
                        onChange={(e) => setOtp(sanitizeOtpCode(e.target.value))}
                        placeholder="000000"
                        className="mt-1.5 w-full rounded-xl border border-[#22D3EE]/40 bg-[#070D19] px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.45em] text-white placeholder:text-base placeholder:tracking-[0.35em] placeholder-[#334155] focus:border-[#D9F269] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy || otp.length !== 6 || cooldown > 0}
                      className="hx-btn-lime flex min-h-[44px] w-full items-center justify-center gap-2 py-2.5 text-sm font-bold disabled:opacity-45"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {busy ? 'Verifying…' : 'Verify & Sign In'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep('email');
                        setOtp('');
                        setInlineError('');
                      }}
                      className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[#94A3B8] transition hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Use a different email
                    </button>
                  </form>
                )}

                <div className="border-t border-slate-400/10 pt-4">
                  <button
                    type="button"
                    onClick={handleGuest}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/8 px-4 py-2 text-xs font-semibold text-[#67E8F9] transition hover:border-[#22D3EE]/60 hover:bg-[#22D3EE]/15 sm:text-sm"
                  >
                    <span>Continue as Guest</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="mt-2 text-center text-[11px] text-[#64748B]">
                    Guest progress merges automatically into your account when you sign in.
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
