import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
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

const BLIND_NODE_NAMES = ['Node A', 'Node B', 'Node C', 'Node D'];

function maskLabel(text) {
  return String(text || '')
    .replace(/\b(DNSSEC|BGP|DHCP|SNAT|NAT|IPsec|MTU|PMTUD|RPKI|ACL|ACE\s*\d+|AS\s*\d+|TLS|HTTPS|HTTP|ICMP|OSPF|SSH|TCP|UDP|APIPA)\b/gi, '•••');
}

/**
 * Clean 2-Column Break-to-Learn Outage Drill Workspace (`#060913` / `#0D1322`).
 * - Left (7/12): Scenario brief, 4-hop trace, remediation choices, RollbackSideEffect & Verify Recovery
 * - Right (5/12): Compact BlastRadiusSlider + Diagnostic Reference sidebar
 * AttemptDiffViewer + Postmortem live in their own focused "Review & Postmortem" tab.
 */
export default function FixFirstDrillPanel({
  stepNumber,
  drill,
  recoveryVerified = false,
  onRecoveryVerified,
  onMissFault,
  onOpenReview,
}) {
  const isAdvancedStep = Number(stepNumber) >= 13;
  const isHardDrill = drill?.severity === 'CRITICAL' || drill?.severity === 'SEV-1';

  const [selectedFix, setSelectedFix] = useState('');
  const [traceState, setTraceState] = useState(recoveryVerified ? 'recovered' : 'fault');
  const [lastAttemptFix, setLastAttemptFix] = useState(null);
  const [loadPct, setLoadPct] = useState(40);
  const [blindMode, setBlindMode] = useState(false);

  useEffect(() => {
    setSelectedFix(recoveryVerified && drill?.validFixId ? drill.validFixId : '');
    setTraceState(recoveryVerified ? 'recovered' : 'fault');
    setLastAttemptFix(null);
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
      onRecoveryVerified?.(drill.id, selectedFix, 'Clean Fix');
    } else if (drill.trapFixId && selectedFix === drill.trapFixId) {
      setTraceState('trap');
      onMissFault?.(drill, 'Collateral Trap');
    } else {
      setTraceState('failed');
      onMissFault?.(drill, chosenOpt ? 'Wrong Fix' : 'Failed Attempt');
    }
  };

  const handleRollback = () => {
    setTraceState('fault');
    setSelectedFix('');
    setLastAttemptFix(null);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D1322]">
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
            style={{
              color: isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color,
              borderColor: `${isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color}55`,
              backgroundColor: `${isRecovered ? '#34D399' : isTrap ? '#F87171' : drill.color}14`,
            }}
          >
            {isRecovered ? 'RECOVERY VERIFIED' : isTrap ? 'ROLLBACK REQUIRED' : drill.severity}
          </span>
          <span className="font-mono text-[11px] text-[#94A3B8]">
            {maskActive ? 'Masked Incident' : drill.category}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BlindSymptomToggle
            active={blindMode}
            lockedOff={!isAdvancedStep || isRecovered}
            onToggle={() => setBlindMode((v) => !v)}
          />
          {isRecovered ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#34D399]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Cleared
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FBBF24]">
              <ShieldAlert className="h-3.5 w-3.5" /> Fix-First Required
            </span>
          )}
        </div>
      </div>

      {/* Balanced 2-Column Workspace */}
      <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-12">
        {/* LEFT (7/12): Active Drill Stage */}
        <div className="space-y-4 lg:col-span-7 min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-[#060913] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
              <Wrench className="h-4 w-4 shrink-0 text-[#22D3EE]" />
              <span>
                {maskActive
                  ? `Blind Incident #${String(stepNumber).padStart(2, '0')} — Diagnose from Headers & TTL`
                  : drill.label}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
              {maskActive
                ? 'Node and protocol labels are masked. Diagnose strictly from TTL, +ms latency jumps, drop status, and symptoms below.'
                : drill.summary}
            </p>
            <p className="mt-2 font-mono text-[11px] text-[#FBBF24]">
              Symptom: {drill.symptoms}
            </p>
            {drill.id === 'bgp_route_flap' && (
              <Link
                to="/tracer?topo=bgp-flap"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/45 bg-[#22D3EE]/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#22D3EE] transition hover:bg-[#22D3EE]/20"
              >
                Open Live BGP Multi-AS Packet Tracer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* 4-Hop Synchronized Trace */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {activeHops.map((h, i) => {
              const isBlastHit = !isRecovered && i < blast.affectedHops;
              const c = isRecovered
                ? '#34D399'
                : h.status === 'drop'
                  ? '#F87171'
                  : h.status === 'retry' || h.status === 'warn' || isBlastHit
                    ? '#FBBF24'
                    : '#22D3EE';
              const scaledMs = isRecovered ? h.tMs : Math.round(h.tMs * (1 + (loadPct / 100) * 1.4));
              return (
                <div
                  key={`${traceState}-${h.node}-${i}`}
                  className="rounded-xl border bg-[#060913] p-3"
                  style={{ borderColor: `${c}50` }}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                    <span className="font-semibold text-[#F1F5F9]">
                      {maskActive ? BLIND_NODE_NAMES[i] || `Node ${i + 1}` : h.node}
                    </span>
                    <span className="tabular-nums" style={{ color: c }}>+{scaledMs}ms · TTL {h.ttl}</span>
                  </div>
                  <div className="mt-1 inline-flex rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold" style={{ color: c, backgroundColor: `${c}16` }}>
                    {maskActive ? maskLabel(h.pdu) : h.pdu}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
                    {maskActive ? maskLabel(h.detail) : h.detail}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Fix Choices */}
          <fieldset className="space-y-2">
            <legend className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#22D3EE]">
              Select Remediation Fix
            </legend>
            {drill.fixOptions.map((opt) => {
              const chosen = selectedFix === opt.id;
              const isWrongTried = (traceState === 'failed' || traceState === 'trap') && lastAttemptFix === opt.id;
              const isRightDone = isRecovered && opt.id === drill.validFixId;
              return (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition ${
                    isRightDone
                      ? 'border-[#34D399]/60 bg-[#34D399]/10 text-[#ECFDF5]'
                      : isWrongTried
                        ? 'border-[#F87171]/60 bg-[#F87171]/10 text-[#FEE2E2]'
                        : chosen
                          ? 'border-[#22D3EE]/60 bg-[#22D3EE]/10 text-[#F1F5F9]'
                          : 'border-white/[0.07] bg-[#060913] text-[#CBD5E1] hover:border-white/20'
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

          <RollbackSideEffect
            mode={isTrap ? 'trap' : isRecovered ? 'clean' : 'hidden'}
            sideEffect={drill.sideEffect}
            cleanChecks={drill.cleanChecks}
            onRollback={handleRollback}
          />

          {traceState === 'failed' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F87171]/50 bg-[#F87171]/10 p-3 text-xs text-[#FEE2E2]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
              <span>
                <strong>Fault persists.</strong> Missed category saved for your recap on Step {stepNumber + 1}. Adjust your fix and re-run Verify Recovery.
              </span>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {isRecovered ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRollback}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#060913] px-3 py-2 font-mono text-[11px] text-[#94A3B8] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Re-run
                </button>
                {onOpenReview && (
                  <button
                    type="button"
                    onClick={onOpenReview}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-3.5 py-2 text-xs font-semibold text-[#E9D5FF] hover:bg-[#A855F7]/25"
                  >
                    Open Review &amp; Postmortem <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <span className="font-mono text-[11px] text-[#64748B]">Verify clean recovery with zero collateral damage.</span>
            )}

            <button
              type="button"
              disabled={!selectedFix || isRecovered}
              onClick={runVerifyRecovery}
              className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#060913] transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {isRecovered ? 'Verified ✓' : 'Verify Recovery'}
            </button>
          </div>
        </div>

        {/* RIGHT (5/12): Compact Controls Sidebar */}
        <aside className="space-y-4 lg:col-span-5 min-w-0">
          <BlastRadiusSlider
            drill={drill}
            loadPct={loadPct}
            onChange={setLoadPct}
            recovered={isRecovered}
          />

          <div className="rounded-xl border border-white/[0.07] bg-[#060913] p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              <Terminal className="h-3.5 w-3.5 text-[#34D399]" />
              <span>{isRecovered ? 'Verified Diagnostic CLI' : 'Field Checklist'}</span>
            </div>
            {isRecovered ? (
              <code className="block break-words rounded-lg border border-white/[0.06] bg-[#0D1322] p-3 font-mono text-[11px] leading-relaxed text-[#34D399]">
                {drill.recapCommand}
              </code>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#94A3B8]">
                <li>1. Inspect drop, TTL, and +ms spikes across hops.</li>
                <li>2. Scale Blast Radius to check downstream impact.</li>
                <li>3. Avoid collateral traps that break SSH, HA, or MTU.</li>
                <li>4. Run Verify Recovery, then log your Postmortem.</li>
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
