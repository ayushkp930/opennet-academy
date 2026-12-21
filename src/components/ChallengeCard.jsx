import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lightbulb, PlayCircle, Terminal, XCircle } from 'lucide-react';
import FixFirstDrillPanel from './drills/FixFirstDrillPanel.jsx';

export default function ChallengeCard({
  stepNumber,
  challenge,
  passed = false,
  bestScore = 0,
  recoveryVerified = false,
  savedPostmortem = null,
  onRecoveryVerified,
  onMissFault,
  onSavePostmortem,
  onPass,
}) {
  const [values, setValues] = useState({});
  const [hintShown, setHintShown] = useState(false);
  const [check, setCheck] = useState(null);
  const [drill, setDrill] = useState(null);
  const [localRecovered, setLocalRecovered] = useState(recoveryVerified || passed);

  useEffect(() => {
    setValues({});
    setHintShown(false);
    setCheck(null);
    setLocalRecovered(recoveryVerified || passed);
  }, [stepNumber, recoveryVerified, passed]);

  useEffect(() => {
    let alive = true;
    import('../data/drills/faultPresets.js').then((mod) => {
      if (alive) setDrill(mod.getDrillForStep(stepNumber));
    });
    return () => {
      alive = false;
    };
  }, [stepNumber]);

  if (!challenge) return null;

  const verify = (e) => {
    e.preventDefault();
    const results = challenge.fields.map((f) => {
      const raw = String(values[f.id] || '').trim();
      const low = raw.toLowerCase();
      let ok = false;
      if (raw.length > 0) {
        if (f.match) ok = f.match.some((m) => m.toLowerCase() === low);
        else if (f.regex) ok = new RegExp(f.regex, 'i').test(raw);
      }
      return { id: f.id, ok };
    });
    const okCount = results.filter((r) => r.ok).length;
    const allFieldsOk = okCount === results.length;
    const recoveryOk = Boolean(localRecovered || recoveryVerified || passed);
    const fullyPassed = allFieldsOk && recoveryOk;
    const score = fullyPassed
      ? hintShown
        ? 85
        : 100
      : Math.round((okCount / Math.max(1, results.length)) * 100);
    setCheck({ results, allOk: fullyPassed, allFieldsOk, recoveryOk, okCount, total: results.length, score });
    if (fullyPassed) onPass?.(score);
  };

  return (
    <div className="glass-card rounded-2xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Step {stepNumber} Practical Challenge
          </span>
          <h2 className="mt-1 text-xl font-bold text-white">{challenge.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300 whitespace-pre-line">{challenge.scenario}</p>
        </div>
        {passed && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/12 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Verified ({bestScore}%)
          </span>
        )}
      </div>

      {challenge.artifact && (
        <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#050811]">
          <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900/75 px-4 py-2 font-mono text-[11px] text-cyan-300">
            <Terminal className="h-3.5 w-3.5" />
            {challenge.artifactLabel || 'Artifact'}
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200 sm:text-[13px]">
            <code>{challenge.artifact}</code>
          </pre>
        </div>
      )}

      <FixFirstDrillPanel
        stepNumber={stepNumber}
        drill={drill}
        recoveryVerified={localRecovered || recoveryVerified || passed}
        savedPostmortem={savedPostmortem}
        onRecoveryVerified={(faultId, fixId) => {
          setLocalRecovered(true);
          onRecoveryVerified?.(faultId, fixId);
        }}
        onMissFault={(d) => onMissFault?.(d)}
        onSavePostmortem={(pm) => onSavePostmortem?.(pm)}
      />

      <form onSubmit={verify} className="space-y-4">
        {challenge.fields.map((f) => {
          const r = check?.results?.find((x) => x.id === f.id);
          return (
            <div key={f.id}>
              <label htmlFor={`ch-${f.id}`} className="flex items-center justify-between text-xs font-semibold text-slate-200 sm:text-sm">
                <span>{f.label}</span>
                {r && (
                  <span className={`inline-flex items-center gap-1 font-mono text-[11px] ${r.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {r.ok ? <><CheckCircle2 className="h-3.5 w-3.5" /> Pass</> : <><XCircle className="h-3.5 w-3.5" /> Check</>}
                  </span>
                )}
              </label>
              <input
                id={`ch-${f.id}`}
                value={values[f.id] || ''}
                onChange={(e) => setValues((p) => ({ ...p, [f.id]: e.target.value }))}
                placeholder={f.placeholder}
                className={`mt-1.5 w-full rounded-xl border bg-slate-950/85 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-600 focus:outline-none sm:text-sm ${
                  r ? (r.ok ? 'border-emerald-400/60' : 'border-rose-400/60') : 'border-slate-700 focus:border-cyan-400'
                }`}
              />
            </div>
          );
        })}

        {hintShown && challenge.hint && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/8 p-3.5 text-xs text-amber-100">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{challenge.hint}</span>
          </div>
        )}

        {check && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs sm:text-sm ${
              check.allOk
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                : check.allFieldsOk && !check.recoveryOk
                  ? 'border-[#FBBF24]/50 bg-[#FBBF24]/10 text-[#FEF3C7]'
                  : 'border-rose-400/40 bg-rose-500/10 text-rose-100'
            }`}
          >
            {check.allFieldsOk && !check.recoveryOk && (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
            )}
            <span>
              {check.allOk
                ? `All ${check.total} checks + Verify Recovery trace passed! Recorded ${check.score}%${hintShown ? ' (hint used)' : ''}.`
                : check.allFieldsOk && !check.recoveryOk
                  ? `Inputs correct (${check.total}/${check.total}), but Fix-First Verification is incomplete! Apply the valid remediation fix above and click "Verify Recovery" first.`
                  : `${check.okCount}/${check.total} checks passed — adjust the highlighted input(s) and retry.`}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={hintShown}
            onClick={() => setHintShown(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-200 disabled:opacity-45"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintShown ? 'Hint Shown' : 'Show Hint (−15%)'}
          </button>

          <button
            type="submit"
            className="hx-btn-lime inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <PlayCircle className="h-4 w-4" /> Verify Solution
          </button>
        </div>
      </form>
    </div>
  );
}
