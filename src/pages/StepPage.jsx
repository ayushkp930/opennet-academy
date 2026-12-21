import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  ScrollText,
} from 'lucide-react';
import { STEP_MAP, TOTAL_STEPS } from '../data/stepRegistry.js';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import {
  getHighestUnlockedStep,
  getStepGateStatus,
  getStepRecord,
  isStepUnlocked,
} from '../utils/progress.js';
import SlideViewer from '../components/SlideViewer.jsx';
import QuizEngine from '../components/QuizEngine.jsx';
import ChallengeCard from '../components/ChallengeCard.jsx';
import SubnetCalculator from '../components/SubnetCalculator.jsx';
import MissedFaultRecapCard from '../components/drills/MissedFaultRecapCard.jsx';
import AttemptDiffViewer from '../components/drills/AttemptDiffViewer.jsx';

export default function StepPage() {
  const { num } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    state,
    markSlideVisited,
    recordQuizAttempt,
    recordChallengePass,
    recordChallengeRecovery,
    recordMissedFault,
    savePostmortem,
    dismissRecap,
    setDrawerOpen,
    showToast,
  } = useOpenNet();

  const stepNumber = Number(num);
  const meta = STEP_MAP[stepNumber];
  const unlocked = meta ? isStepUnlocked(state, stepNumber) : false;
  const currentStep = getHighestUnlockedStep(state);

  const [stepData, setStepData] = useState(null);
  const [drill, setDrill] = useState(null);
  const [lastFailedLabel, setLastFailedLabel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

  const rawTab = searchParams.get('tab');
  const activeTab =
    rawTab === 'quiz'
      ? 'quiz'
      : rawTab === 'challenge' || rawTab === 'drill'
        ? 'drill'
        : rawTab === 'review'
          ? 'review'
          : rawTab === 'calc' && meta?.hasSubnetCalc
            ? 'calc'
            : 'learn';

  // STRICT ANTI-SKIP URL GUARD
  useEffect(() => {
    if (meta && !unlocked) {
      showToast(`Step ${stepNumber} is locked. Redirected to Step ${currentStep}.`, 'warning');
    }
  }, [meta, unlocked, stepNumber, currentStep, showToast]);

  useEffect(() => {
    if (!meta || !unlocked) return undefined;
    let active = true;
    setLoading(true);
    setSlideIndex(0);
    setLastFailedLabel(null);
    Promise.all([meta.loader(), import('../data/drills/faultPresets.js')]).then(([m, dMod]) => {
      if (!active) return;
      setStepData(m.default);
      setDrill(dMod.getDrillForStep(stepNumber));
      setLoading(false);
      const firstId = m.default?.slides?.[0]?.id;
      if (firstId) markSlideVisited(stepNumber, firstId);
    });
    return () => {
      active = false;
    };
  }, [meta, unlocked, stepNumber, markSlideVisited]);

  useEffect(() => {
    if (!unlocked) return;
    const id = stepData?.slides?.[slideIndex]?.id;
    if (id && activeTab === 'learn') markSlideVisited(stepNumber, id);
  }, [unlocked, stepData, slideIndex, activeTab, stepNumber, markSlideVisited]);

  if (!meta) return <Navigate to="/learn" replace />;
  if (!unlocked) return <Navigate to={`/step/${currentStep}`} replace />;

  const rec = getStepRecord(state, stepNumber);
  const gates = getStepGateStatus(state, stepNumber);
  const setTab = (t) => {
    setSearchParams(t === 'learn' ? {} : { tab: t });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextUnlocked = stepNumber < TOTAL_STEPS && isStepUnlocked(state, stepNumber + 1);
  const prevMissed =
    stepNumber > 1 && !state.dismissedRecaps?.[stepNumber - 1]
      ? state.stepMissedFaults?.[stepNumber - 1] || null
      : null;
  const recoveryDone = Boolean(rec.recoveryVerified || rec.challengePassed);

  return (
    <div className="page-shell py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/learn" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#22D3EE]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {TOTAL_STEPS}-Step Path
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D1322] px-3 py-1.5 font-mono text-[11px] text-[#22D3EE] hover:border-[#22D3EE]/40"
        >
          <ScrollText className="h-3.5 w-3.5" />
          Cheat Sheets
        </button>
      </div>

      <header className="hx-card rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              Step {String(stepNumber).padStart(2, '0')} of {TOTAL_STEPS}
            </span>
            <h1 className="mt-1 text-xl font-bold text-[#F1F5F9] sm:text-2xl">{meta.title}</h1>
            <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">{meta.subtitle}</p>
          </div>
          {gates.complete && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-3 py-1 font-mono text-xs font-semibold text-[#34D399]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Complete
            </span>
          )}
        </div>

        {/* Clean 4-Tab Workspace (+ optional Subnet Calc on Step 3) */}
        <div className="flex flex-wrap gap-2 border-t border-white/[0.07] pt-4" role="tablist">
          <TabBtn active={activeTab === 'learn'} ok={gates.slidesOk} icon={BookOpen} onClick={() => setTab('learn')}>
            Learn ({gates.slidesViewed}/{gates.slideCount})
          </TabBtn>
          <TabBtn active={activeTab === 'drill'} ok={gates.challengeOk} icon={FlaskConical} onClick={() => setTab('drill')}>
            Outage Drill
          </TabBtn>
          <TabBtn active={activeTab === 'quiz'} ok={gates.quizOk} icon={ClipboardCheck} onClick={() => setTab('quiz')}>
            Quiz {gates.quizScore > 0 ? `(${gates.quizScore}%)` : '(≥80%)'}
          </TabBtn>
          <TabBtn active={activeTab === 'review'} ok={Boolean(state.postmortems?.[stepNumber])} icon={FileText} onClick={() => setTab('review')}>
            Review &amp; Postmortem
          </TabBtn>
          {meta.hasSubnetCalc && (
            <TabBtn active={activeTab === 'calc'} icon={Calculator} onClick={() => setTab('calc')}>
              Subnet Calc
            </TabBtn>
          )}
        </div>
      </header>

      {prevMissed && activeTab !== 'review' && (
        <MissedFaultRecapCard
          prevStepNumber={stepNumber - 1}
          missed={prevMissed}
          onDismiss={() => dismissRecap(stepNumber - 1)}
        />
      )}

      {loading || !stepData ? (
        <div className="hx-card flex items-center justify-center rounded-xl p-14">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#22D3EE]/25 border-t-[#22D3EE]" />
        </div>
      ) : activeTab === 'learn' ? (
        <SlideViewer
          stepPreset={meta.preset}
          slides={stepData.slides}
          currentIndex={slideIndex}
          onChangeIndex={setSlideIndex}
          visitedIds={rec.slidesVisited || []}
          onGoToQuiz={() => setTab('drill')}
          hasSubnetCalc={meta.hasSubnetCalc}
          onGoToCalc={() => setTab('calc')}
        />
      ) : activeTab === 'calc' && meta.hasSubnetCalc ? (
        <SubnetCalculator />
      ) : activeTab === 'quiz' ? (
        <QuizEngine
          stepNumber={stepNumber}
          questions={stepData.quiz}
          bestScore={rec.bestQuizScore}
          onSubmit={(score) => recordQuizAttempt(stepNumber, score)}
          onGoToChallenge={() => setTab('drill')}
        />
      ) : activeTab === 'review' ? (
        recoveryDone ? (
          <AttemptDiffViewer
            stepNumber={stepNumber}
            drill={drill}
            failedAttemptLabel={lastFailedLabel}
            winningFixLabel={drill?.fixOptions?.find((o) => o.id === drill.validFixId)?.label}
            savedPostmortem={state.postmortems?.[stepNumber] || null}
            onSavePostmortem={(pm) => savePostmortem(stepNumber, pm)}
          />
        ) : (
          <div className="hx-card rounded-xl p-8 text-center space-y-3">
            <FileText className="mx-auto h-7 w-7 text-[#A855F7]" />
            <h2 className="text-base font-semibold text-[#F1F5F9]">Review &amp; Postmortem Unlocks After Recovery</h2>
            <p className="mx-auto max-w-md text-xs text-[#94A3B8]">
              Complete the Outage Drill and run a clean <strong>Verify Recovery</strong> trace to unlock the side-by-side Attempt Diff and 3-Line Postmortem Builder.
            </p>
            <button
              type="button"
              onClick={() => setTab('drill')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#060913]"
            >
              Go to Outage Drill <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      ) : (
        <ChallengeCard
          stepNumber={stepNumber}
          challenge={stepData.challenge}
          drill={drill}
          passed={rec.challengePassed}
          bestScore={rec.challengeScore}
          recoveryVerified={Boolean(rec.recoveryVerified)}
          onRecoveryVerified={(faultId, fixId) => recordChallengeRecovery(stepNumber, faultId, fixId)}
          onMissFault={(d, label) => {
            setLastFailedLabel(label || 'Failed Attempt');
            recordMissedFault(stepNumber, d);
          }}
          onOpenReview={() => setTab('review')}
          onPass={(score) => recordChallengePass(stepNumber, score)}
        />
      )}

      {gates.complete && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#34D399]/35 bg-[#34D399]/8 p-5">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#34D399]">
              All Gates Cleared
            </div>
            <p className="mt-0.5 text-sm text-[#F1F5F9]">
              {stepNumber === TOTAL_STEPS
                ? `All ${TOTAL_STEPS} steps complete! Open Account to claim your Master Certificate.`
                : `Step ${stepNumber + 1} is now unlocked.`}
            </p>
          </div>
          {stepNumber === TOTAL_STEPS ? (
            <Link to="/account" className="inline-flex items-center gap-2 rounded-xl bg-[#34D399] px-4 py-2 text-xs font-bold text-[#060913]">
              Claim Certificate <ArrowRight className="h-4 w-4" />
            </Link>
          ) : nextUnlocked ? (
            <button
              type="button"
              onClick={() => navigate(`/step/${stepNumber + 1}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#34D399] px-4 py-2 text-xs font-bold text-[#060913]"
            >
              Continue to Step {stepNumber + 1} <ArrowRight className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, ok, icon: Icon, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
        active
          ? 'border-[#22D3EE]/50 bg-[#22D3EE]/12 text-[#22D3EE]'
          : 'border-white/[0.07] bg-[#060913] text-[#94A3B8] hover:text-[#F1F5F9]'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
      {ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />}
    </button>
  );
}
