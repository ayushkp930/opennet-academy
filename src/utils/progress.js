import { STEP_REGISTRY, TOTAL_STEPS } from '../data/stepRegistry.js';

export const QUIZ_PASS_THRESHOLD = 80;

export function getStepRecord(state, stepNumber) {
  return (
    state.steps?.[stepNumber] || {
      slidesVisited: [],
      slidesDone: false,
      bestQuizScore: 0,
      quizAttempts: 0,
      challengePassed: false,
      challengeScore: 0,
      completedAt: null,
    }
  );
}

/**
 * A step is COMPLETE ONLY when ALL THREE gates pass:
 *   1. 100% of slides viewed (slidesVisited.length >= slideCount)
 *   2. Quiz passed with >= 80% score
 *   3. Practical interactive Challenge solved & verified
 */
export function isStepComplete(state, stepNumber) {
  const meta = STEP_REGISTRY.find((s) => s.number === Number(stepNumber));
  if (!meta) return false;
  const rec = getStepRecord(state, stepNumber);
  const slidesOk = rec.slidesDone || (rec.slidesVisited?.length || 0) >= meta.slideCount;
  const quizOk = (rec.bestQuizScore || 0) >= QUIZ_PASS_THRESHOLD;
  const challengeOk = Boolean(rec.challengePassed);
  return slidesOk && quizOk && challengeOk;
}

/**
 * STRICT SEQUENTIAL LOCK:
 * Step 1 is always unlocked.
 * Step N (N >= 2) stays locked until Step N-1 has ALL 3 gates complete.
 * Returns the highest unlocked step number (1..TOTAL_STEPS).
 */
export function getHighestUnlockedStep(state) {
  for (let n = 1; n <= TOTAL_STEPS; n += 1) {
    if (!isStepComplete(state, n)) return n;
  }
  return TOTAL_STEPS;
}

export function isStepUnlocked(state, stepNumber) {
  const n = Number(stepNumber);
  if (n <= 1) return true;
  if (n > TOTAL_STEPS) return false;
  return isStepComplete(state, n - 1);
}

export function getStepGateStatus(state, stepNumber) {
  const meta = STEP_REGISTRY.find((s) => s.number === Number(stepNumber));
  const rec = getStepRecord(state, stepNumber);
  const slideCount = meta?.slideCount || 5;
  const slidesViewed = rec.slidesVisited?.length || 0;
  const slidesOk = rec.slidesDone || slidesViewed >= slideCount;
  const quizOk = (rec.bestQuizScore || 0) >= QUIZ_PASS_THRESHOLD;
  const challengeOk = Boolean(rec.challengePassed);
  const complete = slidesOk && quizOk && challengeOk;
  return {
    slideCount,
    slidesViewed,
    slidesOk,
    quizScore: rec.bestQuizScore || 0,
    quizOk,
    challengeScore: rec.challengeScore || 0,
    challengeOk,
    complete,
    gatesPassed: (slidesOk ? 1 : 0) + (quizOk ? 1 : 0) + (challengeOk ? 1 : 0),
  };
}

export function getMasterProgress(state) {
  let completedSteps = 0;
  let quizzesPassed = 0;
  let challengesPassed = 0;
  let slidesStepsDone = 0;
  let quizSum = 0;
  let quizCount = 0;
  let challengeSum = 0;

  for (const meta of STEP_REGISTRY) {
    const g = getStepGateStatus(state, meta.number);
    const rec = getStepRecord(state, meta.number);
    if (g.slidesOk) slidesStepsDone += 1;
    if (g.quizOk) quizzesPassed += 1;
    if (g.challengeOk) {
      challengesPassed += 1;
      challengeSum += rec.challengeScore || 100;
    }
    if (rec.quizAttempts > 0) {
      quizSum += rec.bestQuizScore || 0;
      quizCount += 1;
    }
    if (g.complete) completedSteps += 1;
  }

  const avgQuiz = quizCount > 0 ? Math.round(quizSum / quizCount) : 0;
  const avgChallenge = challengesPassed > 0 ? Math.round(challengeSum / challengesPassed) : 0;
  const overallScore =
    quizCount > 0 && challengesPassed > 0
      ? Math.round(avgQuiz * 0.65 + avgChallenge * 0.35)
      : avgQuiz;

  const eligible =
    completedSteps === TOTAL_STEPS &&
    quizzesPassed === TOTAL_STEPS &&
    challengesPassed === TOTAL_STEPS;

  return {
    completedSteps,
    slidesStepsDone,
    quizzesPassed,
    challengesPassed,
    totalSteps: TOTAL_STEPS,
    percent: Math.round((completedSteps / TOTAL_STEPS) * 100),
    overallScore,
    currentStep: getHighestUnlockedStep(state),
    eligible,
  };
}

export function scoreToGrade(score) {
  if (score >= 95) return 'Distinction';
  if (score >= 90) return 'Honors';
  if (score >= 85) return 'Merit';
  if (score >= 80) return 'Certified';
  return 'In Progress';
}
