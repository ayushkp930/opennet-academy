import { lazy, Suspense, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Columns3, FlaskConical, List, Lock, Play, RefreshCw } from 'lucide-react';
import { STEP_REGISTRY, TOTAL_STEPS } from '../data/stepRegistry.js';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress, getStepGateStatus, isStepUnlocked } from '../utils/progress.js';

const VisualLab = lazy(() => import('../components/simulations/VisualLab.jsx'));

/**
 * Exact Haulix Driver Management 3-Column Board adapted for the 30-step sequential path,
 * plus the integrated interactive Visual Lab (Models & Compliance Simulator) tab!
 */
export default function LearnPage() {
  const { state, showToast } = useOpenNet();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const view = rawTab === 'lab' ? 'lab' : rawTab === 'list' ? 'list' : 'board';
  const simParam = searchParams.get('sim') || 'osi';
  const mp = useMemo(() => getMasterProgress(state), [state]);

  const setView = (next) => {
    if (next === 'board') setSearchParams({});
    else setSearchParams({ tab: next });
  };

  const enriched = useMemo(
    () =>
      STEP_REGISTRY.map((meta) => ({
        meta,
        unlocked: isStepUnlocked(state, meta.number),
        gates: getStepGateStatus(state, meta.number),
      })),
    [state],
  );

  const completed = enriched.filter((e) => e.gates.complete);
  const current = enriched.filter((e) => e.unlocked && !e.gates.complete);
  const locked = enriched.filter((e) => !e.unlocked);

  const handleOpen = (n, unlocked) => {
    if (!unlocked) {
      showToast(`Step ${n} is locked. Finish Step ${n - 1} (slides + ≥80% quiz + challenge) first.`, 'warning');
      return;
    }
    navigate(`/step/${n}`);
  };

  return (
    <div className="page-shell py-6 space-y-6">
      {/* Header Row matching Haulix "Driver Management" */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#F3F4F6] sm:text-[28px]">
            Learning Path
          </h1>
          <p className="mt-1 text-xs text-[#7A808A] sm:text-[13px]">
            {TOTAL_STEPS} strictly sequential steps · {mp.completedSteps}/{TOTAL_STEPS} completed · Current: Step {String(mp.currentStep).padStart(2, '0')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View switcher (`Board | List | Visual Lab`) */}
          <div className="inline-flex flex-wrap rounded-full border border-white/[0.08] bg-[#17191C] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'board'}
              onClick={() => setView('board')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                view === 'board' ? 'bg-[#24282E] text-[#F3F4F6]' : 'text-[#7A808A] hover:text-[#F3F4F6]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'list'}
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                view === 'list' ? 'bg-[#24282E] text-[#F3F4F6]' : 'text-[#7A808A] hover:text-[#F3F4F6]'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'lab'}
              onClick={() => setView('lab')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                view === 'lab'
                  ? 'bg-[#22D3EE]/18 text-[#22D3EE] ring-1 ring-inset ring-[#22D3EE]/40'
                  : 'text-[#7A808A] hover:text-[#22D3EE]'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" /> Visual Lab
            </button>
          </div>

          <Link
            to={mp.eligible ? '/account' : `/step/${mp.currentStep}`}
            className="hx-btn-lime inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-[13px]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {mp.eligible ? 'Claim Master Cert' : `Resume Step ${String(mp.currentStep).padStart(2, '0')}`}
          </Link>
        </div>
      </div>

      {/* VIEW SWITCH: Visual Lab | Board | List */}
      {view === 'lab' ? (
        <Suspense
          fallback={
            <div className="hx-card flex min-h-[320px] items-center justify-center rounded-2xl">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-[#22D3EE]" />
            </div>
          }
        >
          <VisualLab
            initialSim={simParam}
            onSelectSim={(id) => setSearchParams({ tab: 'lab', sim: id })}
          />
        </Suspense>
      ) : view === 'board' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Column 1: Active / Current (Cyan wash) */}
          <BoardColumn
            washClass="hx-wash-cyan"
            dotColor="#22D3EE"
            title="Active"
            subtitle="Unlocked step ready for completion"
            count={current.length}
          >
            {current.length === 0 ? (
              <div className="hx-nested rounded-xl p-4 text-xs text-[#9CA3AF]">
                All {TOTAL_STEPS} steps completed! Claim your Master Certificate in Account.
              </div>
            ) : (
              current.map((e) => (
                <StepBoardCard key={e.meta.number} entry={e} onOpen={handleOpen} variant="current" />
              ))
            )}
          </BoardColumn>

          {/* Column 2: Completed (Emerald wash) */}
          <BoardColumn
            washClass="hx-wash-emerald"
            dotColor="#22C55E"
            title="Completed"
            subtitle="All 3 gates cleared (Slides · ≥80% · Lab)"
            count={completed.length}
          >
            {completed.length === 0 ? (
              <div className="hx-nested rounded-xl p-4 text-xs text-[#7A808A]">
                Complete Step 01 to move your first lesson into Completed.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                {completed.map((e) => (
                  <StepBoardCard key={e.meta.number} entry={e} onOpen={handleOpen} variant="done" />
                ))}
              </div>
            )}
          </BoardColumn>

          {/* Column 3: Locked Queue (Violet wash) */}
          <BoardColumn
            washClass="hx-wash-violet"
            dotColor="#7C6CF6"
            title="Locked Queue"
            subtitle="Unlocks strictly in order (no skipping)"
            count={locked.length}
          >
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {locked.map((e) => (
                <StepBoardCard key={e.meta.number} entry={e} onOpen={handleOpen} variant="locked" />
              ))}
            </div>
          </BoardColumn>
        </div>
      ) : (
        /* LIST VIEW — Clean Full-Width 30-Step Table */
        <div className="hx-card overflow-hidden rounded-2xl">
          <div className="divide-y divide-white/[0.06]">
            {enriched.map(({ meta, unlocked, gates }) => {
              const isCurrent = unlocked && !gates.complete;
              return (
                <button
                  key={meta.number}
                  type="button"
                  aria-disabled={!unlocked}
                  onClick={() => handleOpen(meta.number, unlocked)}
                  className={`flex w-full flex-col gap-3 px-4 py-3.5 text-left transition sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                    !unlocked ? 'opacity-55 cursor-not-allowed' : 'hover:bg-[#1F2227] cursor-pointer'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold ${
                        gates.complete
                          ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#4ADE80]'
                          : isCurrent
                            ? 'border-[#D9F269] bg-[#D9F269]/15 text-[#D9F269] pulse-cyan-ring'
                            : 'border-white/10 bg-[#111316] text-[#6E737D]'
                      }`}
                    >
                      {gates.complete ? <Check className="h-4 w-4" /> : unlocked ? String(meta.number).padStart(2, '0') : <Lock className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#F3F4F6]">{meta.title}</div>
                      <div className="truncate text-xs text-[#7A808A]">{meta.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] pl-12 sm:pl-0 shrink-0">
                    <GateTag label={`Slides ${gates.slidesViewed}/${gates.slideCount}`} ok={gates.slidesOk} />
                    <GateTag label={gates.quizScore > 0 ? `Quiz ${gates.quizScore}%` : '≥80%'} ok={gates.quizOk} />
                    <GateTag label="Lab" ok={gates.challengeOk} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BoardColumn({ washClass, dotColor, title, subtitle, count, children }) {
  return (
    <section className={`${washClass} flex flex-col rounded-2xl border border-white/[0.07] p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-2 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[#F3F4F6]">{title}</h2>
            <span className="rounded-full bg-[#25282E] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D1D5DB] tabular-nums">
              {count}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#7A808A]">{subtitle}</p>
        </div>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.08] bg-[#1F2227] text-[#7A808A]">
          <RefreshCw className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function StepBoardCard({ entry, onOpen, variant }) {
  const { meta, unlocked, gates } = entry;
  return (
    <button
      type="button"
      aria-disabled={!unlocked}
      onClick={() => onOpen(meta.number, unlocked)}
      className={`w-full rounded-xl border p-3.5 text-left transition ${
        variant === 'current'
          ? 'border-[#22D3EE]/35 bg-[#1F2227] hover:border-[#D9F269]/60 cursor-pointer'
          : variant === 'done'
            ? 'border-white/[0.06] bg-[#1F2227] hover:border-[#22C55E]/40 cursor-pointer'
            : 'border-white/[0.05] bg-[#14161A] opacity-70 cursor-not-allowed'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
              variant === 'current'
                ? 'bg-[#D9F269] text-[#0D0E10]'
                : variant === 'done'
                  ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                  : 'bg-[#24282E] text-[#7A808A]'
            }`}
          >
            {String(meta.number).padStart(2, '0')}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-semibold text-[#F3F4F6]">{meta.title}</h3>
            <p className="truncate text-[11px] text-[#7A808A]">{meta.subtitle}</p>
          </div>
        </div>
        {variant === 'locked' && <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-[#6E737D]" />}
        {variant === 'done' && <Check className="mt-1 h-4 w-4 shrink-0 text-[#4ADE80]" />}
      </div>

      {/* Bottom 3-stat strip (exact Haulix driver card footer pattern) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 font-mono text-[10px]">
        <div className="flex flex-wrap gap-1.5">
          <GateTag label={`${gates.slidesViewed}/${gates.slideCount} slides`} ok={gates.slidesOk} />
          <GateTag label={gates.quizScore > 0 ? `${gates.quizScore}%` : '≥80%'} ok={gates.quizOk} />
          <GateTag label="Lab" ok={gates.challengeOk} />
        </div>
        {variant === 'current' && (
          <span className="font-semibold text-[#D9F269]">Open →</span>
        )}
      </div>
    </button>
  );
}

function GateTag({ label, ok }) {
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 tabular-nums ${
        ok ? 'bg-[#22C55E]/15 text-[#4ADE80]' : 'bg-[#111316] text-[#7A808A]'
      }`}
    >
      {ok ? '✓ ' : ''}{label}
    </span>
  );
}
