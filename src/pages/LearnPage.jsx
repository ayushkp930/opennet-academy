import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Lock, Play } from 'lucide-react';
import { STEP_REGISTRY } from '../data/stepRegistry.js';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress, getStepGateStatus, isStepUnlocked } from '../utils/progress.js';
import ProgressRing from '../components/ProgressRing.jsx';

export default function LearnPage() {
  const { state, showToast } = useOpenNet();
  const navigate = useNavigate();
  const mp = useMemo(() => getMasterProgress(state), [state]);

  const handleOpen = (n, unlocked) => {
    if (!unlocked) {
      showToast(`Step ${n} is locked. Complete Step ${n - 1} (slides + ≥80% quiz + challenge) first.`, 'warning');
      return;
    }
    navigate(`/step/${n}`);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <header className="glass-card flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-5">
          <ProgressRing
            percent={mp.percent}
            size={76}
            stroke={6}
            color={mp.eligible ? '#34D399' : '#22D3EE'}
          />
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-cyan-400">
              Sequential Path • Steps 1–24
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#F1F5F9] sm:text-3xl">
              Learning Path
            </h1>
            <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">
              {mp.completedSteps}/24 steps completed • Current:{' '}
              <span className="font-mono font-semibold text-cyan-300">Step {mp.currentStep}</span>
            </p>
          </div>
        </div>
        <Link
          to={mp.eligible ? '/account' : `/step/${mp.currentStep}`}
          className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-[#060913] transition hover:brightness-110"
        >
          {mp.eligible ? 'Claim Master Certificate' : `Resume Step ${mp.currentStep}`}
        </Link>
      </header>

      {/* Strictly Sequential Linear Stepper (Steps 1–24) */}
      <ol className="relative space-y-3" aria-label="24-step sequential curriculum">
        {STEP_REGISTRY.map((meta, idx) => {
          const unlocked = isStepUnlocked(state, meta.number);
          const g = getStepGateStatus(state, meta.number);
          const isCurrent = unlocked && !g.complete;
          const isLast = idx === STEP_REGISTRY.length - 1;

          return (
            <li key={meta.number} className="relative flex items-stretch gap-3.5 sm:gap-5">
              {/* Vertical Rail & Stepper Node */}
              <div className="relative flex w-10 shrink-0 flex-col items-center">
                <div
                  className={`relative z-10 mt-4 flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-bold transition ${
                    g.complete
                      ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-300'
                      : isCurrent
                        ? 'border-cyan-400 bg-cyan-400/15 text-cyan-300 pulse-cyan-ring'
                        : 'border-slate-700/80 bg-[#0D1322] text-slate-500'
                  }`}
                  aria-hidden="true"
                >
                  {g.complete ? (
                    <Check className="h-4.5 w-4.5 stroke-[2.6] text-emerald-300" />
                  ) : isCurrent ? (
                    <span>{String(meta.number).padStart(2, '0')}</span>
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </div>
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className={`w-[2px] flex-1 mt-1.5 -mb-5 rounded-full ${
                      g.complete
                        ? 'bg-gradient-to-b from-emerald-400/60 to-cyan-400/35'
                        : 'bg-slate-800/90'
                    }`}
                  />
                )}
              </div>

              {/* Step Card */}
              <button
                type="button"
                aria-disabled={!unlocked}
                onClick={() => handleOpen(meta.number, unlocked)}
                className={`flex flex-1 items-center justify-between gap-4 rounded-2xl p-4 text-left transition sm:px-6 sm:py-5 ${
                  !unlocked
                    ? 'border border-slate-800/80 bg-[#0D1322]/45 opacity-60 cursor-not-allowed'
                    : isCurrent
                      ? 'glass-card glass-card-hover border-cyan-400/45 ring-1 ring-inset ring-cyan-400/20 cursor-pointer'
                      : 'glass-card glass-card-hover border-emerald-400/25 cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono text-[10.5px] font-semibold uppercase tracking-wider ${
                        g.complete
                          ? 'text-emerald-400'
                          : isCurrent
                            ? 'text-cyan-400'
                            : 'text-slate-500'
                      }`}
                    >
                      Step {String(meta.number).padStart(2, '0')}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-cyan-300">
                        Current
                      </span>
                    )}
                    {g.complete && (
                      <span className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-emerald-300">
                        Complete
                      </span>
                    )}
                  </div>

                  <h2 className={`mt-1 truncate text-sm font-bold sm:text-base ${unlocked ? 'text-[#F1F5F9]' : 'text-slate-400'}`}>
                    {meta.title}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[#94A3B8]">{meta.subtitle}</p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                    <GatePill label={`Slides ${g.slidesViewed}/${g.slideCount}`} ok={g.slidesOk} />
                    <GatePill label={g.quizScore > 0 ? `Quiz ${g.quizScore}%` : 'Quiz ≥80%'} ok={g.quizOk} />
                    <GatePill label="Challenge" ok={g.challengeOk} />
                  </div>
                </div>

                <div className="shrink-0">
                  {g.complete ? (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                      <Check className="h-4 w-4" />
                    </span>
                  ) : unlocked ? (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400/12 text-cyan-300">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  ) : (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/90 text-slate-600">
                      <Lock className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function GatePill({ label, ok }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 ${
        ok
          ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300'
          : 'border-slate-800 bg-[#060913]/80 text-[#94A3B8]'
      }`}
    >
      {ok ? '✓ ' : ''}{label}
    </span>
  );
}
