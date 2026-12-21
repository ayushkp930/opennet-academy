import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import {
  getLoginCooldownRemainingSec,
  loginWithUsername,
  registerAccount,
} from '../lib/auth.js';
import { TOTAL_QUIZ_QUESTIONS, TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';
import NetworkCanvas from '../components/NetworkCanvas.jsx';

export default function LoginPage() {
  const { user, completeLogin, showToast } = useOpenNet();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  const cooldown = getLoginCooldownRemainingSec();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { user: nextUser, error } = await registerAccount(username, password);
        if (error) {
          showToast(error.message, 'warning');
          return;
        }
        completeLogin(nextUser);
        showToast(`Account created! Welcome, @${nextUser.username}.`, 'success');
        navigate('/', { replace: true });
      } else {
        const { user: nextUser, error } = await loginWithUsername(username, password);
        if (error) {
          showToast(error.message, 'warning');
          return;
        }
        completeLogin(nextUser);
        showToast(`Welcome back, @${nextUser.username}!`, 'success');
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
                From Ethernet &amp; CIDR subnetting to eBPF/XDP, Post-Quantum TLS, Blockchain P2P, Control Plane, Telemetry, and India DPDP Act — all in one dark interactive studio.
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
                { icon: ShieldCheck, color: '#34D399', text: 'Unique Username & Password login — salted PBKDF2-SHA256 hash, zero plaintext passwords.' },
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

            <div className="pt-1 text-xs text-[#64748B]">
              Checking someone&apos;s certificate?{' '}
              <Link to="/verify" className="font-mono font-semibold text-[#22D3EE] hover:underline">
                Verify Certificate ID →
              </Link>
            </div>
          </section>

          {/* RIGHT AUTH CARD — USERNAME & PASSWORD ONLY */}
          <section className="lg:col-span-6 lg:pl-6">
            <div className="mx-auto w-full max-w-[440px] overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0E172A]/90 shadow-2xl backdrop-blur-xl">
              <div className="border-b border-slate-400/10 px-6 pt-6 pb-4">
                <h2 className="text-xl font-bold text-white">
                  {mode === 'signin' ? 'Sign in' : 'Create your account'}
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {mode === 'signin'
                    ? 'Enter your saved username and password to continue.'
                    : 'Choose a unique username and a unique password to save your progress.'}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-slate-400/15 bg-[#070D19] p-1">
                  {[
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Create Account' },
                  ].map((tab) => {
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMode(tab.id)}
                        className={`rounded-lg py-2 text-xs font-semibold transition ${
                          active ? 'bg-[#D9F269] text-[#070D19]' : 'text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 px-6 py-6">
                {cooldown > 0 && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3 py-2 font-mono text-[11px] text-[#FEF3C7]"
                  >
                    Login temporarily throttled — wait {cooldown}s before retrying.
                  </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block font-mono text-[10.5px] uppercase tracking-wider text-[#94A3B8]"
                    >
                      Username
                    </label>
                    <div className="relative mt-1.5">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="login-username"
                        type="text"
                        autoComplete="username"
                        required
                        minLength={3}
                        maxLength={24}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={mode === 'signup' ? 'Choose a unique username' : 'Enter your username'}
                        className="w-full rounded-xl border border-slate-400/20 bg-[#070D19] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#475569] focus:border-[#D9F269] focus:outline-none"
                      />
                    </div>
                    {mode === 'signup' && (
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        3–24 chars (letters, numbers, <code className="text-[#94A3B8]">.</code>{' '}
                        <code className="text-[#94A3B8]">_</code> <code className="text-[#94A3B8]">-</code>). Must be unique.
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block font-mono text-[10.5px] uppercase tracking-wider text-[#94A3B8]"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="login-password"
                        type={showPass ? 'text' : 'password'}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        required
                        minLength={mode === 'signup' ? 8 : undefined}
                        maxLength={128}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'signup' ? 'Minimum 8 unique characters' : 'Enter your password'}
                        className="w-full rounded-xl border border-slate-400/20 bg-[#070D19] py-2.5 pl-10 pr-10 text-sm text-white placeholder-[#475569] focus:border-[#D9F269] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPass ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white"
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {mode === 'signup' && (
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        No two accounts can share the same password or match the username.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="hx-btn-lime flex w-full items-center justify-center gap-2 py-2.5 text-sm font-bold disabled:opacity-45"
                  >
                    {mode === 'signin' ? (
                      <>
                        <KeyRound className="h-4 w-4" /> {busy ? 'Signing in…' : 'Sign In'}
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" /> {busy ? 'Saving…' : 'Create Account & Save'}
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
