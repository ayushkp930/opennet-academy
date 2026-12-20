import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { QUIZ_PASS_THRESHOLD } from '../utils/progress.js';

export default function QuizEngine({ stepNumber, questions = [], bestScore = 0, onSubmit, onGoToChallenge }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
  }, [stepNumber]);

  const answered = Object.keys(answers).length;
  const correct = questions.reduce((sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const passed = pct >= QUIZ_PASS_THRESHOLD;

  const handleFinish = () => {
    setSubmitted(true);
    onSubmit?.(pct);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-white sm:text-lg">Step {stepNumber} Quiz</h2>
          <p className="text-xs text-slate-400">
            Pass bar: <strong className="text-emerald-300">≥{QUIZ_PASS_THRESHOLD}%</strong>
            {bestScore > 0 && ` • Best: ${bestScore}%`}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-300">{answered}/{questions.length} answered</span>
      </div>

      {submitted && (
        <div
          className={`glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
            passed ? 'border-emerald-400/40 bg-emerald-500/8' : 'border-rose-400/40 bg-rose-500/8'
          }`}
        >
          <div className="flex items-center gap-3">
            {passed ? <Trophy className="h-7 w-7 text-emerald-300" /> : <XCircle className="h-7 w-7 text-rose-300" />}
            <div>
              <div className="text-lg font-bold text-white">{passed ? `Passed! ${pct}%` : `${pct}% — Retry Required`}</div>
              <div className="text-xs text-slate-300">{correct}/{questions.length} correct (need ≥{QUIZ_PASS_THRESHOLD}%).</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setAnswers({}); setSubmitted(false); }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 px-3.5 py-2 text-xs font-medium text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retake
            </button>
            {passed && onGoToChallenge && (
              <button
                type="button"
                onClick={onGoToChallenge}
                className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Solve Challenge →
              </button>
            )}
          </div>
        </div>
      )}

      {questions.map((q, qi) => {
        const picked = answers[q.id];
        const revealed = picked !== undefined || submitted;
        return (
          <div key={q.id} className="glass-card rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-cyan-400/15 font-mono text-xs font-bold text-cyan-300">
                {qi + 1}
              </span>
              <div className="w-full space-y-3">
                <h3 className="text-sm font-semibold text-white sm:text-base">{q.question}</h3>
                <div className="grid gap-2">
                  {q.options.map((opt, oi) => {
                    const chosen = picked === oi;
                    const right = oi === q.correctIndex;
                    let cls = 'border-slate-700/80 bg-slate-900/60 text-slate-200 hover:border-cyan-400/50';
                    if (revealed) {
                      if (right) cls = 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100';
                      else if (chosen) cls = 'border-rose-400/70 bg-rose-500/15 text-rose-100';
                      else cls = 'border-slate-800 bg-slate-950/50 text-slate-500';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={revealed}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition ${cls}`}
                      >
                        <span>
                          <span className="mr-2 font-mono text-xs opacity-75">{String.fromCharCode(65 + oi)}.</span>
                          {opt}
                        </span>
                        {revealed && right && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                        {revealed && chosen && !right && <XCircle className="h-4 w-4 shrink-0 text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
                {revealed && (
                  <p className="rounded-xl border border-slate-700/70 bg-slate-950/75 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                    <strong className="text-cyan-300">Explanation: </strong>
                    {q.explanation}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {!submitted && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={answered === 0}
            onClick={handleFinish}
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40"
          >
            Submit Quiz Score
          </button>
        </div>
      )}
    </div>
  );
}
