import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Lock,
  Play,
  Route,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress, getStepGateStatus } from '../utils/progress.js';
import { getEffectiveStreak } from '../utils/streak.js';
import { STEP_MAP, STEP_REGISTRY, TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';
import PacketFlowAnimator from '../components/PacketFlowAnimator.jsx';

/**
 * Exact Haulix Operations Dashboard Composition adapted to OpenNet Academy:
 * - Page Header (`Operations Overview` style) + right CTAs (`View Path`, lime `#D9F269` pill `Start / Continue`)
 * - Asymmetric 2-col split (Left 5/12: Quick Actions, Gate Priority Queue, Upcoming Steps;
 *   Right 7/12: Live PacketFlow Telemetry Panel + 2-up Utilization Bar Chart & Readiness Area Chart)
 */
export default function HomePage() {
  const { state, user, cloudEnabled } = useOpenNet();
  const mp = getMasterProgress(state);
  const streak = getEffectiveStreak(state.streak, new Date(), 14);
  const currentMeta = STEP_MAP[mp.currentStep] || STEP_REGISTRY[0];
  const currentGates = getStepGateStatus(state, mp.currentStep);
  const startHref = `/step/${mp.currentStep}`;
  const startLabel = mp.completedSteps > 0 ? `Resume Step ${String(mp.currentStep).padStart(2, '0')}` : 'Start Step 01';

  const totalSlidesViewed = Object.values(state.steps || {}).reduce(
    (s, r) => s + (r.slidesVisited?.length || 0),
    0,
  );

  // Build 7-segment Step Mastery bar data spanning ALL 30 steps
  const barSegments = [
    { label: 'S1–5', range: [1, 2, 3, 4, 5] },
    { label: 'S6–10', range: [6, 7, 8, 9, 10] },
    { label: 'S11–14', range: [11, 12, 13, 14] },
    { label: 'S15–18', range: [15, 16, 17, 18] },
    { label: 'S19–22', range: [19, 20, 21, 22] },
    { label: 'S23–26', range: [23, 24, 25, 26] },
    { label: 'S27–30', range: [27, 28, 29, 30] },
  ].map((seg) => {
    const done = seg.range.reduce((acc, n) => acc + (getStepGateStatus(state, n).gatesPassed / 3), 0);
    const pct = Math.round((done / seg.range.length) * 100);
    const active = seg.range.includes(mp.currentStep);
    return { ...seg, pct, active };
  });

  // Smooth cumulative readiness curve points (100% honest to current step coverage)
  const curveVals = barSegments.map((_, idx) => {
    const slice = barSegments.slice(0, idx + 1);
    const avg = slice.reduce((a, b) => a + b.pct, 0) / slice.length;
    return Math.round(avg);
  });
  const areaPoints = curveVals.map((v, i) => [
    24 + i * 48,
    112 - Math.round((v / 100) * 84),
  ]);
  const linePath = areaPoints
    .map(([x, y], i) => (i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`))
    .join(' ');
  const areaPath = `${linePath} L ${areaPoints[areaPoints.length - 1][0]} 116 L ${areaPoints[0][0]} 116 Z`;

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="page-shell px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Page Header Row (Exact Haulix H1 + right CTA pills) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#F3F4F6] sm:text-[28px]">
            Network Command
          </h1>
          <p className="mt-1 text-xs text-[#7A808A] sm:text-[13px]">
            {todayStr} · Free {TOTAL_STEPS}-step sequential mastery ·{' '}
            {user ? (
              'Cloud synced'
            ) : state.guestMode ? (
              <>
                Guest Mode{' '}
                <Link to="/login" className="font-medium text-[#22D3EE] hover:underline">
                  (Sign in to sync)
                </Link>
              </>
            ) : cloudEnabled ? (
              'Signed out'
            ) : (
              'Local learning mode'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/learn"
            className="hx-btn-ghost inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium sm:text-[13px]"
          >
            <Route className="h-3.5 w-3.5 text-[#9CA3AF]" />
            {TOTAL_STEPS}-Step Board
          </Link>
          <Link
            to="/verify"
            className="hx-btn-ghost inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium sm:text-[13px]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#9CA3AF]" />
            Verify ID
          </Link>
          <Link
            to={startHref}
            className="hx-btn-lime inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-[13px]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {startLabel}
          </Link>
        </div>
      </div>

      {/* Main Asymmetric Command Grid (Left 5/12, Right 7/12 — matching Haulix Overview!) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Quick Actions */}
          <section className="hx-card rounded-2xl p-4 sm:p-5">
            <h2 className="text-[14px] font-medium text-[#F3F4F6]">Quick Actions</h2>
            <p className="mt-0.5 text-xs text-[#7A808A]">Jump straight into core tasks</p>
            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <Link
                to={startHref}
                className="hx-nested flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-[#E5E7EB] transition hover:bg-[#272B31]"
              >
                <Play className="h-3.5 w-3.5 shrink-0 text-[#D9F269]" />
                <span className="truncate">Resume S{String(mp.currentStep).padStart(2, '0')}</span>
              </Link>
              <Link
                to="/learn?tab=lab"
                className="hx-nested flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-[#E5E7EB] transition hover:bg-[#272B31]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                <span className="truncate">Visual Lab</span>
              </Link>
              <Link
                to="/account"
                className="hx-nested flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-[#E5E7EB] transition hover:bg-[#272B31]"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#7C6CF6]" />
                <span className="truncate">Cert Vault</span>
              </Link>
            </div>
          </section>

          {/* Daily Learning Streak Card */}
          <section className="hx-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    streak.activeToday
                      ? 'border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FBBF24]'
                      : 'border-white/[0.08] bg-[#1F2227] text-[#7A808A]'
                  }`}
                >
                  <Flame className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-lg font-bold text-white tabular-nums">{streak.current}</span>
                    <span className="text-xs font-medium text-[#9CA3AF]">day streak</span>
                  </div>
                  <p className="text-[11px] text-[#7A808A]">
                    {streak.activeToday ? 'Goal hit today — keep going!' : 'View a slide or pass a quiz today'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#24282E] px-2 py-0.5 font-mono text-[10px] text-[#D1D5DB] tabular-nums">
                Best {streak.longest}d
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" aria-label="Last 14 days activity">
              {streak.days.map((d) => (
                <div key={d.key} className="flex flex-col items-center gap-1" title={`${d.key}${d.active ? ' (Active)' : ''}`}>
                  <span
                    className={`h-4 w-full rounded-[4px] border ${
                      d.active
                        ? 'border-[#F59E0B]/60 bg-[#F59E0B]/85'
                        : d.isToday
                          ? 'border-[#D9F269]/60 bg-[#1F2227]'
                          : 'border-white/[0.05] bg-[#111316]'
                    }`}
                  />
                  <span className={`font-mono text-[8.5px] ${d.isToday ? 'text-[#D9F269] font-bold' : 'text-[#6E737D]'}`}>
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Gate Priority Queue (styled after Haulix Alert Priority Queue) */}
          <section className="hx-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="text-[14px] font-medium text-[#F3F4F6]">Master Gate Queue</h2>
                <span className="rounded-full bg-[#25282E] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#D1D5DB] tabular-nums">
                  {3 - (mp.eligible ? 3 : [mp.slidesStepsDone === TOTAL_STEPS, mp.quizzesPassed === TOTAL_STEPS, mp.challengesPassed === TOTAL_STEPS].filter(Boolean).length)}
                </span>
              </div>
              <Link to="/account" className="text-xs text-[#7A808A] hover:text-[#F3F4F6]">
                See vault
              </Link>
            </div>

            <div className="mt-3.5 space-y-2.5">
              <GateRow
                title="View 100% of lesson slides"
                meta={`${totalSlidesViewed} / ${TOTAL_SLIDES} slides viewed across ${TOTAL_STEPS} steps`}
                status={mp.slidesStepsDone === TOTAL_STEPS ? 'done' : 'active'}
                badge={`${mp.slidesStepsDone}/${TOTAL_STEPS}`}
                to={startHref}
              />
              <GateRow
                title="Pass every step quiz (≥80%)"
                meta="Detailed explanations shown for every question"
                status={mp.quizzesPassed === TOTAL_STEPS ? 'done' : 'warn'}
                badge={`${mp.quizzesPassed}/${TOTAL_STEPS}`}
                to={`${startHref}?tab=quiz`}
              />
              <GateRow
                title={`Verify all ${TOTAL_STEPS} hands-on challenges`}
                meta="Control plane, CUBIC/BBR, DNSSEC, Telemetry & DPDP labs"
                status={mp.challengesPassed === TOTAL_STEPS ? 'done' : 'crit'}
                badge={`${mp.challengesPassed}/${TOTAL_STEPS}`}
                to={`${startHref}?tab=challenge`}
              />
            </div>
          </section>

          {/* Sequential Queue (styled after Haulix Recent Activity) */}
          <section className="hx-card rounded-2xl p-4 sm:p-5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-medium text-[#F3F4F6]">Sequential Queue</h2>
              <Link to="/learn" className="text-xs text-[#7A808A] hover:text-[#F3F4F6]">
                See all {TOTAL_STEPS}
              </Link>
            </div>

            <div className="mt-3 space-y-2">
              {[mp.currentStep, mp.currentStep + 1, mp.currentStep + 2]
                .filter((n) => n <= TOTAL_STEPS)
                .map((n, idx) => {
                  const meta = STEP_MAP[n];
                  const isCurr = idx === 0;
                  return (
                    <div
                      key={n}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                        isCurr
                          ? 'border-[#D9F269]/25 bg-[#1F2227]'
                          : 'border-white/[0.05] bg-[#141619]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                            isCurr
                              ? 'bg-[#D9F269] text-[#0D0E10]'
                              : 'bg-[#24282E] text-[#7A808A]'
                          }`}
                        >
                          {String(n).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className={`truncate text-xs font-medium ${isCurr ? 'text-[#F3F4F6]' : 'text-[#9CA3AF]'}`}>
                            {meta.title}
                          </div>
                          <div className="text-[11px] text-[#7A808A]">
                            {isCurr ? `${currentGates.gatesPassed}/3 gates cleared` : `Unlocks after Step ${n - 1}`}
                          </div>
                        </div>
                      </div>
                      {isCurr ? (
                        <Link to={`/step/${n}`} className="shrink-0 font-mono text-[11px] font-semibold text-[#D9F269] hover:underline">
                          Open
                        </Link>
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#6E737D]" />
                      )}
                    </div>
                  );
                })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-4 lg:col-span-7 min-w-0">
          {/* Live PacketFlow Telemetry Panel */}
          <PacketFlowAnimator presetId={currentMeta.preset || 'quic-migration'} />

          {/* 2-Up Haulix Charts Row: Bar Chart (Cyan) + Smooth Area Chart (Violet) */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Step Mastery Trend Bar Chart */}
            <section className="hx-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-medium text-[#F3F4F6]">Step Mastery Distribution</h2>
                  <p className="mt-0.5 text-xs text-[#7A808A]">Completion % across curriculum blocks</p>
                </div>
                <Activity className="h-4 w-4 shrink-0 text-[#22D3EE]" />
              </div>

              <div className="mt-5 flex h-28 items-end justify-between gap-2">
                {barSegments.map((b) => (
                  <div key={b.label} className="flex flex-1 flex-col items-center gap-2">
                    <div className="relative flex h-20 w-full items-end justify-center rounded-t-full bg-[#111316]">
                      <div
                        className="w-full rounded-t-full transition-all duration-300"
                        style={{
                          height: `${Math.max(12, b.pct)}%`,
                          backgroundColor: b.active ? '#22D3EE' : b.pct > 0 ? '#1E3A44' : '#1E2228',
                          boxShadow: b.active ? '0 0 14px -2px rgba(34, 211, 238, 0.55)' : undefined,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[9.5px] text-[#7A808A] whitespace-nowrap">{b.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px] text-[#7A808A]">
                <span>Current block highlighted</span>
                <span className="font-mono font-semibold text-[#22D3EE] tabular-nums">
                  {mp.percent}% total
                </span>
              </div>
            </section>

            {/* Cumulative Readiness Area Chart (Electric Indigo/Violet) */}
            <section className="hx-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-medium text-[#F3F4F6]">Certification Readiness</h2>
                  <p className="mt-0.5 text-xs text-[#7A808A]">Single Master Certificate progression</p>
                </div>
                <Sparkles className="h-4 w-4 shrink-0 text-[#7C6CF6]" />
              </div>

              <div className="mt-4 h-28 w-full">
                <svg viewBox="0 0 340 124" className="h-full w-full" preserveAspectRatio="none" aria-label="Readiness progression chart">
                  <defs>
                    <linearGradient id="hx-area-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7C6CF6" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#7C6CF6" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[28, 56, 84, 112].map((y) => (
                    <line key={y} x1="16" y1={y} x2="324" y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 4" />
                  ))}
                  <path d={areaPath} fill="url(#hx-area-grad)" />
                  <path d={linePath} fill="none" stroke="#7C6CF6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  {areaPoints.map(([cx, cy], i) => (
                    <circle
                      key={i}
                      cx={cx}
                      cy={cy}
                      r={barSegments[i].active ? 4 : 2.5}
                      fill={barSegments[i].active ? '#D9F269' : '#7C6CF6'}
                    />
                  ))}
                </svg>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px] text-[#7A808A]">
                <span>Target: {TOTAL_STEPS}/{TOTAL_STEPS} + ≥80% avg</span>
                <Link to="/account" className="inline-flex items-center gap-1 font-medium text-[#D9F269] hover:underline">
                  Vault <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function GateRow({ title, meta, status, badge, to }) {
  const pillStyle =
    status === 'done'
      ? 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30'
      : status === 'crit'
        ? 'bg-[#EF4444]/14 text-[#F87171] border-[#EF4444]/30'
        : status === 'warn'
          ? 'bg-[#F59E0B]/14 text-[#FBBF24] border-[#F59E0B]/30'
          : 'bg-[#22D3EE]/14 text-[#22D3EE] border-[#22D3EE]/30';

  const Icon = status === 'done' ? CheckCircle2 : ClipboardCheck;

  return (
    <Link
      to={to}
      className="hx-nested flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 transition hover:bg-[#272B31]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon className={`h-4 w-4 shrink-0 ${status === 'done' ? 'text-[#4ADE80]' : status === 'crit' ? 'text-[#F87171]' : status === 'warn' ? 'text-[#FBBF24]' : 'text-[#22D3EE]'}`} />
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-[#F3F4F6]">{title}</div>
          <div className="truncate text-[11px] text-[#7A808A]">{meta}</div>
        </div>
      </div>
      <span className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${pillStyle}`}>
        {badge}
      </span>
    </Link>
  );
}
