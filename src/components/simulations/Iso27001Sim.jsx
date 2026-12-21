import { useMemo, useState } from 'react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const THREATS = {
  phishing: {
    label: 'Phishing Attempt',
    asset: 'Corp Email & SSO',
    risk: 'High (16/25)',
    control: 'Annex A.6.3 Awareness + A.8.5 MFA',
    reduced: 'Low (4/25)',
  },
  unpatched: {
    label: 'Unpatched Server',
    asset: 'Public Edge Linux Host',
    risk: 'Critical (20/25)',
    control: 'Annex A.8.8 Vuln Mgmt + Automated Patching',
    reduced: 'Low (5/25)',
  },
  weakpass: {
    label: 'Weak Password',
    asset: 'VPN Admin Portal',
    risk: 'High (15/25)',
    control: 'Annex A.5.17 Auth Info + Passkeys / Lockout',
    reduced: 'Low (3/25)',
  },
};

const PDCA = [
  { id: 'plan', label: 'PLAN', angle: -90, color: '#22D3EE', stage: 'Asset Check & Risk Matrix', desc: 'Inventory critical asset, score likelihood × impact, select Annex A treatment.' },
  { id: 'do', label: 'DO', angle: 0, color: '#A855F7', stage: 'Control Applied (Annex A)', desc: 'Deploy technical & organizational safeguards cleanly with owners and deadlines.' },
  { id: 'check', label: 'CHECK', angle: 90, color: '#FBBF24', stage: 'Continuous Audit', desc: 'Verify effectiveness via KPIs, vulnerability scans, logs, and internal audits.' },
  { id: 'act', label: 'ACT', angle: 180, color: '#34D399', stage: 'Risk Reduced & Improve', desc: 'Close non-conformities, update Risk Register, and feed lessons back into PLAN.' },
];

export default function Iso27001Sim() {
  const [threatKey, setThreatKey] = useState('phishing');
  const [skipAudit, setSkipAudit] = useState(false); // failure mode: skip Check/Act
  const threat = THREATS[threatKey];

  const timeline = useSimTimeline({ stepCount: 4, intervalMs: 2000, resetKey: `${threatKey}-${skipAudit}` });
  const curIdx = timeline.step;
  const curPhase = PDCA[curIdx];
  const isFailurePoint = skipAudit && curIdx >= 2;

  const logs = useMemo(() => {
    const msgs = [
      { tone: 'packet', msg: `PLAN: Threat "${threat.label}" hits [${threat.asset}] → Risk Matrix: ${threat.risk}.` },
      { tone: 'crypto', msg: `DO: Applied ${threat.control}.` },
      skipAudit
        ? { tone: 'error', msg: `CHECK SKIPPED! Drift goes undetected — control erodes silently over time.` }
        : { tone: 'warn', msg: `CHECK: Automated SIEM & internal audit confirm control active (0 drift).` },
      skipAudit
        ? { tone: 'error', msg: `ACT FAILED: Residual risk rebounds to ${threat.risk} — ISO certification non-conformity!` }
        : { tone: 'ok', msg: `ACT: Continuous improvement logged — Residual Risk reduced: ${threat.risk} → ${threat.reduced} ✓` },
    ];
    return msgs.slice(0, curIdx + 1).map((m, i) => ({ t: `00:${String(i).padStart(2, '0')}`, ...m }));
  }, [curIdx, threat, skipAudit]);

  return (
    <SimShell
      badge="ISO/IEC 27001"
      title="ISMS PDCA Cycle & Risk Treatment Simulator"
      subtitle="Pick a threat scenario to watch it flow through Asset Check → Risk Matrix → Annex A Control → Audit → Risk Reduced."
      accentColor={isFailurePoint ? '#F87171' : curPhase.color}
      timeline={timeline}
      stepCount={4}
      stepLabel={`${curPhase.label}: ${curPhase.stage}`}
      failureMode={skipAudit}
      onToggleFailure={() => setSkipAudit((v) => !v)}
      failureLabel="Skip Continuous Audit"
      headerExtras={
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(THREATS).map(([k, val]) => (
            <button
              key={k}
              type="button"
              onClick={() => setThreatKey(k)}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                threatKey === k
                  ? 'border-[#D9F269] bg-[#D9F269]/15 text-[#D9F269]'
                  : 'border-white/10 bg-[#1F2227] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {val.label}
            </button>
          ))}
        </div>
      }
      logs={logs}
      tooltip={{
        color: isFailurePoint ? '#F87171' : curPhase.color,
        title: `${curPhase.label} — ${isFailurePoint ? 'Audit Bypassed (Non-Conformity)' : curPhase.stage}`,
        tag: isFailurePoint ? threat.risk : curIdx === 3 ? threat.reduced : threat.risk,
        body: curPhase.desc,
        meta: { Asset: threat.asset, Control: threat.control },
      }}
    >
      <div className="grid gap-5 lg:grid-cols-12 items-center">
        {/* Glowing Circular PDCA State Machine */}
        <div className="lg:col-span-5 flex justify-center">
          <svg viewBox="0 0 280 280" className="w-full max-w-[260px]" role="img" aria-label="ISO 27001 PDCA cycle">
            <defs>
              <filter id="pdca-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <circle cx="140" cy="140" r="88" fill="none" stroke="#26292E" strokeWidth="10" />
            <circle
              cx="140"
              cy="140"
              r="88"
              fill="none"
              stroke={isFailurePoint ? '#F87171' : curPhase.color}
              strokeWidth="4"
              strokeDasharray="138 415"
              strokeDashoffset={-curIdx * 138}
              strokeLinecap="round"
              transform="rotate(-90 140 140)"
              filter="url(#pdca-glow)"
              style={{ transition: 'stroke-dashoffset 400ms ease, stroke 300ms ease' }}
            />
            <text x="140" y="132" textAnchor="middle" fill="#F3F4F6" fontSize="14" fontWeight="700" fontFamily="Inter, sans-serif">
              {curPhase.label}
            </text>
            <text x="140" y="152" textAnchor="middle" fill={isFailurePoint ? '#F87171' : '#34D399'} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {isFailurePoint ? 'DRIFT RISK' : curIdx === 3 ? threat.reduced : threat.risk}
            </text>

            {PDCA.map((p, idx) => {
              const rad = (p.angle * Math.PI) / 180;
              const x = 140 + Math.cos(rad) * 88;
              const y = 140 + Math.sin(rad) * 88;
              const active = idx === curIdx;
              const col = skipAudit && idx >= 2 ? '#F87171' : p.color;
              return (
                <g key={p.id} style={{ cursor: 'pointer' }} onClick={() => { timeline.setPlaying(false); timeline.setStep(idx); }}>
                  <circle
                    cx={x}
                    cy={y}
                    r={active ? 26 : 21}
                    fill="#17191C"
                    stroke={active ? col : '#334155'}
                    strokeWidth={active ? 2.6 : 1.4}
                    filter={active ? 'url(#pdca-glow)' : undefined}
                  />
                  <text x={x} y={y + 4} textAnchor="middle" fill={active ? col : '#9CA3AF'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Linear Risk Assessment Pipeline */}
        <div className="lg:col-span-7 space-y-2.5">
          {[
            { label: '1. Asset Check', val: threat.asset, active: curIdx === 0, color: '#22D3EE' },
            { label: '2. Risk Matrix', val: `Initial Score: ${threat.risk}`, active: curIdx === 0, color: '#FBBF24' },
            { label: '3. Control Applied', val: threat.control, active: curIdx === 1, color: '#A855F7' },
            { label: '4. Continuous Audit', val: skipAudit ? 'SKIPPED — Control drift undetected!' : 'SIEM + Internal Audit Passed', active: curIdx === 2, color: skipAudit ? '#F87171' : '#FBBF24' },
            { label: '5. Risk Reduced', val: skipAudit ? `FAILED — Stays ${threat.risk}` : `${threat.risk} → ${threat.reduced}`, active: curIdx === 3, color: skipAudit ? '#F87171' : '#34D399' },
          ].map((row) => (
            <div
              key={row.label}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-[#17191C] px-4 py-3 transition"
              style={{
                borderColor: row.active ? row.color : 'rgba(255,255,255,0.07)',
                boxShadow: row.active ? `0 0 14px -5px ${row.color}` : undefined,
              }}
            >
              <span className="font-mono text-xs font-semibold text-[#F3F4F6]">{row.label}</span>
              <span className="font-mono text-[11px] font-semibold" style={{ color: row.active ? row.color : '#9CA3AF' }}>
                {row.val}
              </span>
            </div>
          ))}
        </div>
      </div>
    </SimShell>
  );
}
