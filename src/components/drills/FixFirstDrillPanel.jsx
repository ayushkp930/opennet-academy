import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';

/**
 * Fix-First Break-to-Learn Verification Panel (`#060913` / `#0D1322` + neon accents).
 * A step's challenge passes ONLY after selecting a valid fix AND running a clean Verify Recovery trace.
 */
export default function FixFirstDrillPanel({
  stepNumber,
  drill,
  recoveryVerified = false,
  onRecoveryVerified,
  onMissFault,
}) {
  const [selectedFix, setSelectedFix] = useState('');
  const [traceState, setTraceState] = useState(recoveryVerified ? 'recovered' : 'fault'); // 'fault' | 'failed' | 'recovered'
  const [lastAttemptFix, setLastAttemptFix] = useState(null);

  useEffect(() => {
    setSelectedFix(recoveryVerified && drill?.validFixId ? drill.validFixId : '');
    setTraceState(recoveryVerified ? 'recovered' : 'fault');
    setLastAttemptFix(null);
  }, [stepNumber, drill?.id, recoveryVerified]);

  if (!drill || !drill.fixOptions || drill.fixOptions.length === 0) return null;

  const activeHops = traceState === 'recovered' ? drill.recoveryHops : drill.faultHops;

  const runVerifyRecovery = () => {
    if (!selectedFix) return;
    setLastAttemptFix(selectedFix);
    if (selectedFix === drill.validFixId) {
      setTraceState('recovered');
      onRecoveryVerified?.(drill.id, selectedFix);
    } else {
      setTraceState('failed');
      onMissFault?.(drill);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#060913]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0D1322] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
            style={{
              color: traceState === 'recovered' ? '#34D399' : drill.color,
              borderColor: `${traceState === 'recovered' ? '#34D399' : drill.color}60`,
              backgroundColor: `${traceState === 'recovered' ? '#34D399' : drill.color}18`,
            }}
          >
            {traceState === 'recovered' ? 'RECOVERY VERIFIED' : `BREAK-TO-LEARN · ${drill.severity}`}
          </span>
          <span className="rounded-full border border-white/[0.08] bg-[#060913] px-2.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">
            {drill.category}
          </span>
        </div>

        {traceState === 'recovered' ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" /> Fix-First Gate Cleared
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#FBBF24]">
            <ShieldAlert className="h-3.5 w-3.5" /> Apply Fix &amp; Verify Recovery
          </span>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Scenario brief */}
        <div className="rounded-xl border border-white/[0.07] bg-[#0D1322] p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <Wrench className="h-4 w-4 shrink-0 text-[#22D3EE]" />
            <span>Fault Drill: {drill.label}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">{drill.summary}</p>
          <p className="mt-1.5 font-mono text-[11px] text-[#FBBF24]">
            Symptom: {drill.symptoms}
          </p>
        </div>

        {/* Synchronized Trace Preview (Fault vs Recovered) */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {activeHops.map((h, i) => {
            const c =
              h.status === 'pass'
                ? '#34D399'
                : h.status === 'retry'
                  ? '#FBBF24'
                  : h.status === 'warn'
                    ? '#FBBF24'
                    : '#F87171';
            return (
              <div
                key={`${traceState}-${h.node}-${i}`}
                className="rounded-xl border bg-[#0D1322] p-3"
                style={{ borderColor: `${c}66` }}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                  <span className="font-bold text-[#F1F5F9]">{h.node}</span>
                  <span style={{ color: c }}>+{h.tMs}ms</span>
                </div>
                <div className="mt-1 inline-flex rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold" style={{ color: c, backgroundColor: `${c}1A` }}>
                  {h.pdu}
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[#94A3B8]">{h.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Fix Selection Radio Cards */}
        <fieldset className="space-y-2">
          <legend className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#22D3EE]">
            Step 1: Choose Remediation Fix
          </legend>
          {drill.fixOptions.map((opt) => {
            const chosen = selectedFix === opt.id;
            const isWrongTried = traceState === 'failed' && lastAttemptFix === opt.id;
            const isRightDone = traceState === 'recovered' && opt.id === drill.validFixId;
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition sm:text-[12.5px] ${
                  isRightDone
                    ? 'border-[#34D399]/70 bg-[#34D399]/10 text-[#ECFDF5]'
                    : isWrongTried
                      ? 'border-[#F87171]/70 bg-[#F87171]/10 text-[#FEE2E2]'
                      : chosen
                        ? 'border-[#22D3EE]/70 bg-[#22D3EE]/10 text-[#F1F5F9]'
                        : 'border-white/[0.08] bg-[#0D1322] text-[#CBD5E1] hover:border-white/20'
                }`}
              >
                <input
                  type="radio"
                  name={`fix-${stepNumber}-${drill.id}`}
                  value={opt.id}
                  checked={chosen}
                  disabled={traceState === 'recovered'}
                  onChange={() => {
                    setSelectedFix(opt.id);
                    if (traceState === 'failed') setTraceState('fault');
                  }}
                  className="mt-0.5 accent-[#22D3EE]"
                />
                <span className="flex-1 leading-relaxed">{opt.label}</span>
                {isRightDone && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />}
                {isWrongTried && <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />}
              </label>
            );
          })}
        </fieldset>

        {/* Feedback Terminal */}
        {traceState === 'failed' && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F87171]/55 bg-[#F87171]/10 p-3 text-xs text-[#FEE2E2]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
            <div>
              <div className="font-mono font-bold uppercase text-[#F87171]">Recovery Trace Failed — Fault Persists</div>
              <p className="mt-0.5 leading-relaxed">
                That change did not resolve <strong>{drill.category}</strong>. This missed fault category has been saved for your recap card on Step {stepNumber + 1}. Adjust your fix and re-run <strong>Verify Recovery</strong>.
              </p>
            </div>
          </div>
        )}

        {traceState === 'recovered' && (
          <div className="rounded-xl border border-[#34D399]/50 bg-[#0D1322] p-3">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase text-[#34D399]">
              <Terminal className="h-3.5 w-3.5" /> Clean Verify Recovery Trace Complete
            </div>
            <p className="mt-1 font-mono text-[11px] text-[#CBD5E1]">
              {drill.recapCommand}
            </p>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {traceState === 'recovered' ? (
            <button
              type="button"
              onClick={() => {
                setTraceState('fault');
                setSelectedFix('');
                setLastAttemptFix(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0D1322] px-3.5 py-2 font-mono text-[11px] text-[#94A3B8] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Re-run Drill
            </button>
          ) : (
            <span className="font-mono text-[10.5px] text-[#94A3B8]">
              Step 2: Run trace to confirm packets recover cleanly.
            </span>
          )}

          <button
            type="button"
            disabled={!selectedFix || traceState === 'recovered'}
            onClick={runVerifyRecovery}
            className="inline-flex items-center gap-2 rounded-full bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#060913] transition hover:brightness-110 disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {traceState === 'recovered' ? 'Recovery Verified ✓' : 'Verify Recovery'}
          </button>
        </div>
      </div>
    </div>
  );
}
