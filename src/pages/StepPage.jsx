import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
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
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

  const rawTab = searchParams.get('tab');
  const activeTab =
    rawTab === 'quiz'
      ? 'quiz'
      : rawTab === 'challenge'
        ? 'challenge'
        : rawTab === 'calc' && meta?.hasSubnetCalc
          ? 'calc'
          : 'slides';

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
    meta.loader().then((m) => {
      if (!active) return;
      setStepData(m.default);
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
    if (id && activeTab === 'slides') markSlideVisited(stepNumber, id);
  }, [unlocked, stepData, slideIndex, activeTab, stepNumber, markSlideVisited]);

  if (!meta) return <Navigate to="/learn" replace />;
  if (!unlocked) return <Navigate to={`/step/${currentStep}`} replace />;

  const rec = getStepRecord(state, stepNumber);
  const gates = getStepGateStatus(state, stepNumber);
  const setTab = (t) => {
    setSearchParams(t === 'slides' ? {} : { tab: t });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextUnlocked = stepNumber < TOTAL_STEPS && isStepUnlocked(state, stepNumber + 1);
  const prevMissed =
    stepNumber > 1 && !state.dismissedRecaps?.[stepNumber - 1]
      ? state.stepMissedFaults?.[stepNumber - 1] || null
      : null;

  return (
    <div className="page-shell px-4 py-7 sm:px-6 lg:px-8 xl:px-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/learn" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {TOTAL_STEPS}-Step Path
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/75 px-3 py-1.5 font-mono text-[11px] font-medium text-cyan-200 hover:border-cyan-400/50"
        >
          <ScrollText className="h-3.5 w-3.5" />
          Cheat Sheets
        </button>
      </div>

      <header className="glass-card rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              Step {String(stepNumber).padStart(2, '0')} of {TOTAL_STEPS}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">{meta.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{meta.subtitle}</p>
          </div>
          {gates.complete && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/12 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Step Complete
            </span>
          )}
        </div>

        {/* Clean Inner Tabs */}
        <div className="flex flex-wrap gap-2 border-t border-slate-800/80 pt-4" role="tablist">
          <TabBtn active={activeTab === 'slides'} ok={gates.slidesOk} icon={BookOpen} onClick={() => setTab('slides')}>
            Slides ({gates.slidesViewed}/{gates.slideCount})
          </TabBtn>
          <TabBtn active={activeTab === 'quiz'} ok={gates.quizOk} icon={ClipboardCheck} onClick={() => setTab('quiz')}>
            Quiz {gates.quizScore > 0 ? `(${gates.quizScore}%)` : '(≥80%)'}
          </TabBtn>
          <TabBtn active={activeTab === 'challenge'} ok={gates.challengeOk} icon={FlaskConical} onClick={() => setTab('challenge')}>
            Challenge
          </TabBtn>
          {meta.hasSubnetCalc && (
            <TabBtn active={activeTab === 'calc'} icon={Calculator} onClick={() => setTab('calc')}>
              Subnet Calc
            </TabBtn>
          )}
        </div>
      </header>

      {prevMissed && (
        <MissedFaultRecapCard
          prevStepNumber={stepNumber - 1}
          missed={prevMissed}
          onDismiss={() => dismissRecap(stepNumber - 1)}
        />
      )}

      {loading || !stepData ? (
        <div className="glass-card flex items-center justify-center rounded-2xl p-14">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-400" />
        </div>
      ) : activeTab === 'slides' ? (
        <SlideViewer
          stepPreset={meta.preset}
          slides={stepData.slides}
          currentIndex={slideIndex}
          onChangeIndex={setSlideIndex}
          visitedIds={rec.slidesVisited || []}
          onGoToQuiz={() => setTab('quiz')}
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
          onGoToChallenge={() => setTab('challenge')}
        />
      ) : (
        <ChallengeCard
          stepNumber={stepNumber}
          challenge={stepData.challenge}
          passed={rec.challengePassed}
          bestScore={rec.challengeScore}
          recoveryVerified={Boolean(rec.recoveryVerified)}
          savedPostmortem={state.postmortems?.[stepNumber] || null}
          onRecoveryVerified={(faultId, fixId) => recordChallengeRecovery(stepNumber, faultId, fixId)}
          onMissFault={(drill) => recordMissedFault(stepNumber, drill)}
          onSavePostmortem={(pm) => savePostmortem(stepNumber, pm)}
          onPass={(score) => recordChallengePass(stepNumber, score)}
        />
      )}

      {/* Next Step Banner once all 3 gates pass */}
      {gates.complete && (
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-400/40 bg-emerald-500/8 p-5">
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
              All 3 Gates Cleared
            </div>
            <p className="mt-0.5 text-sm text-white">
              {stepNumber === TOTAL_STEPS
                ? `You completed the entire ${TOTAL_STEPS}-step curriculum! Visit Account to claim your Master Certificate.`
                : `Step ${stepNumber + 1} is now unlocked.`}
            </p>
          </div>
          {stepNumber === TOTAL_STEPS ? (
            <Link to="/account" className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950">
              Claim Master Certificate <ArrowRight className="h-4 w-4" />
            </Link>
          ) : nextUnlocked ? (
            <button
              type="button"
              onClick={() => navigate(`/step/${stepNumber + 1}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950"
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
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
        active
          ? 'border-cyan-400/50 bg-cyan-400/14 text-cyan-200'
          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{children}</span>
      {ok && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
    </button>
  );
}
