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
import BlastRadiusSlider, { computeBlastMetrics } from './BlastRadiusSlider.jsx';
import BlindSymptomToggle from './BlindSymptomToggle.jsx';
import RollbackSideEffect from './RollbackSideEffect.jsx';
import AttemptDiffViewer from './AttemptDiffViewer.jsx';

const BLIND_NODE_NAMES = ['Node A', 'Node B', 'Node C', 'Node D'];

function maskLabel(text) {
  return String(text || '')
    .replace(/\b(DNSSEC|BGP|DHCP|SNAT|NAT|IPsec|MTU|PMTUD|RPKI|ACL|ACE\s*\d+|AS\s*\d+|TLS|HTTPS|HTTP|ICMP|OSPF|SSH|TCP|UDP|APIPA)\b/gi, '•••');
}

/**
 * Phase 2 Break-to-Learn Fix-First Verification Panel (`#060913` / `#0D1322` + neon accents):
 *  - BlastRadiusSlider (live affected hops, downstream services, latency & error rate)
 *  - BlindSymptomToggle (Steps 13+, default ON for CRITICAL/SEV-1 drills)
 *  - RollbackSideEffect (realistic change-management collateral trap requiring rollback)
 *  - AttemptDiffViewer + 3-Line Postmortem Builder (shown after passing Verify Recovery)
 */
export default function FixFirstDrillPanel({
  stepNumber,
  drill,
  recoveryVerified = false,
  savedPostmortem = null,
  onRecoveryVerified,
  onMissFault,
  onSavePostmortem,
}) {
  const isAdvancedStep = Number(stepNumber) >= 13;
  const isHardDrill = drill?.severity === 'CRITICAL' || drill?.severity === 'SEV-1';

  const [selectedFix, setSelectedFix] = useState('');
  const [traceState, setTraceState] = useState(recoveryVerified ? 'recovered' : 'fault'); // 'fault' | 'failed' | 'trap' | 'recovered'
  const [lastAttemptFix, setLastAttemptFix] = useState(null);
  const [failedAttemptLabel, setFailedAttemptLabel] = useState(null);
  const [loadPct, setLoadPct] = useState(40);
  const [blindMode, setBlindMode] = useState(false);

  useEffect(() => {
    setSelectedFix(recoveryVerified && drill?.validFixId ? drill.validFixId : '');
    setTraceState(recoveryVerified ? 'recovered' : 'fault');
    setLastAttemptFix(null);
    setFailedAttemptLabel(null);
    setLoadPct(isHardDrill ? 60 : 40);
    setBlindMode(Boolean(!recoveryVerified && isAdvancedStep && isHardDrill));
  }, [stepNumber, drill?.id, recoveryVerified, isAdvancedStep, isHardDrill]);

  if (!drill || !drill.fixOptions || drill.fixOptions.length === 0) return null;

  const isRecovered = traceState === 'recovered';
  const isTrap = traceState === 'trap';
  const activeHops = isRecovered ? drill.recoveryHops : drill.faultHops;
  const blast = computeBlastMetrics(drill, loadPct, isRecovered);
  const maskActive = isAdvancedStep && blindMode && !isRecovered;

  const runVerifyRecovery = () => {
    if (!selectedFix) return;
    setLastAttemptFix(selectedFix);
    const chosenOpt = drill.fixOptions.find((o) => o.id === selectedFix);

    if (selectedFix === drill.validFixId) {
      setTraceState('recovered');
      setBlindMode(false);
      onRecoveryVerified?.(drill.id, selectedFix);
    } else if (drill.trapFixId && selectedFix === drill.trapFixId) {
      setTraceState('trap');
      setFailedAttemptLabel('Collateral Trap');
      onMissFault?.(drill);
    } else {
      setTraceState('failed');
      setFailedAttemptLabel(chosenOpt ? 'Wrong Fix' : 'Failed Attempt');
      onMissFault?.(drill);
    }
  };

  const handleRollback = () => {
    setTraceState('fault');
    setSelectedFix('');
    setLastAttemptFix(null);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#060913]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0D1322] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
            style={{
              color: isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color,
              borderColor: `${isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color}60`,
              backgroundColor: `${isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color}18`,
            }}
          >
            {isRecovered
              ? 'RECOVERY VERIFIED'
              : isTrap
                ? 'ROLLBACK REQUIRED'
                : `BREAK-TO-LEARN · ${drill.severity}`}
          </span>
          <span className="rounded-full border border-white/[0.08] bg-[#060913] px-2.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">
            {maskActive ? 'MASKED CATEGORY' : drill.category}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BlindSymptomToggle
            active={blindMode}
            lockedOff={!isAdvancedStep || isRecovered}
            onToggle={() => setBlindMode((v) => !v)}
          />
          {isRecovered ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#34D399]">
              <CheckCircle2 className="h-4 w-4" /> Fix-First Cleared
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#FBBF24]">
              <ShieldAlert className="h-3.5 w-3.5" /> Apply Clean Fix
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Scenario Brief */}
        <div className="rounded-xl border border-white/[0.07] bg-[#0D1322] p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <Wrench className="h-4 w-4 shrink-0 text-[#22D3EE]" />
            <span>
              {maskActive
                ? `Blind Incident #${String(stepNumber).padStart(2, '0')} — Diagnose from Headers, TTL & Logs`
                : `Fault Drill: ${drill.label}`}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
            {maskActive
              ? 'Node and protocol labels are masked. Read the raw TTL, +ms latency jumps, drop status, and symptom below (or toggle Blind Mode off to reveal).'
              : drill.summary}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-[#FBBF24]">
            Symptom: {drill.symptoms}
          </p>
        </div>

        {/* Mechanic 1: BlastRadiusSlider */}
        <BlastRadiusSlider
          drill={drill}
          loadPct={loadPct}
          onChange={setLoadPct}
          recovered={isRecovered}
        />

        {/* Synchronized 4-Hop Trace Grid */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {activeHops.map((h, i) => {
            const isBlastHit = !isRecovered && i < blast.affectedHops;
            const c = isRecovered
              ? '#34D399'
              : h.status === 'drop'
                ? '#F87171'
                : h.status === 'retry' || h.status === 'warn'
                  ? '#FBBF24'
                  : isBlastHit
                    ? '#FBBF24'
                    : '#22D3EE';
            const scaledMs = isRecovered ? h.tMs : Math.round(h.tMs * (1 + (loadPct / 100) * 1.4));
            return (
              <div
                key={`${traceState}-${h.node}-${i}`}
                className="rounded-xl border bg-[#0D1322] p-3"
                style={{ borderColor: `${c}66` }}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                  <span className="font-bold text-[#F1F5F9]">
                    {maskActive ? BLIND_NODE_NAMES[i] || `Node ${i + 1}` : h.node}
                  </span>
                  <span className="tabular-nums" style={{ color: c }}>
                    +{scaledMs}ms · TTL {h.ttl}
                  </span>
                </div>
                <div
                  className="mt-1 inline-flex rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold"
                  style={{ color: c, backgroundColor: `${c}1A` }}
                >
                  {maskActive ? maskLabel(h.pdu) : h.pdu}
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[#94A3B8]">
                  {maskActive ? maskLabel(h.detail) : h.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Mechanic 3: Fix Selection Radio Cards (including collateral trap) */}
        <fieldset className="space-y-2">
          <legend className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#22D3EE]">
            Step 1: Choose Remediation Fix (Watch for Collateral Traps)
          </legend>
          {drill.fixOptions.map((opt) => {
            const chosen = selectedFix === opt.id;
            const isWrongTried = (traceState === 'failed' || traceState === 'trap') && lastAttemptFix === opt.id;
            const isRightDone = isRecovered && opt.id === drill.validFixId;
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
                  disabled={isRecovered}
                  onChange={() => {
                    setSelectedFix(opt.id);
                    if (traceState === 'failed' || traceState === 'trap') setTraceState('fault');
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

        {/* Collateral Side-Effect Matrix */}
        <RollbackSideEffect
          mode={isTrap ? 'trap' : isRecovered ? 'clean' : 'hidden'}
          sideEffect={drill.sideEffect}
          cleanChecks={drill.cleanChecks}
          onRollback={handleRollback}
        />

        {/* Failed Fix Banner (non-trap wrong answer) */}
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

        {/* Recovery Command Log */}
        {isRecovered && (
          <div className="rounded-xl border border-[#34D399]/50 bg-[#0D1322] p-3">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase text-[#34D399]">
              <Terminal className="h-3.5 w-3.5" /> Clean Verify Recovery Trace Complete
            </div>
            <p className="mt-1 font-mono text-[11px] text-[#CBD5E1] break-words">
              {drill.recapCommand}
            </p>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {isRecovered ? (
            <button
              type="button"
              onClick={handleRollback}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0D1322] px-3.5 py-2 font-mono text-[11px] text-[#94A3B8] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Re-run Drill
            </button>
          ) : (
            <span className="font-mono text-[10.5px] text-[#94A3B8]">
              Step 2: Run trace to confirm clean recovery without collateral breakage.
            </span>
          )}

          <button
            type="button"
            disabled={!selectedFix || isRecovered}
            onClick={runVerifyRecovery}
            className="inline-flex items-center gap-2 rounded-full bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#060913] transition hover:brightness-110 disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRecovered ? 'Recovery Verified ✓' : 'Verify Recovery'}
          </button>
        </div>

        {/* Mechanic 4: AttemptDiffViewer + 3-Line Postmortem Builder (after passing!) */}
        {isRecovered && (
          <AttemptDiffViewer
            stepNumber={stepNumber}
            drill={drill}
            failedAttemptLabel={failedAttemptLabel}
            winningFixLabel={drill.fixOptions.find((o) => o.id === drill.validFixId)?.label}
            savedPostmortem={savedPostmortem}
            onSavePostmortem={onSavePostmortem}
          />
        )}
      </div>
    </div>
  );
}
