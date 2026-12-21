import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, FileCheck, Globe, Trash2 } from 'lucide-react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const NODES = [
  { id: 'consent', label: 'Consent Banner', sub: 'Art. 6 Lawful Basis', icon: FileCheck },
  { id: 'minimize', label: 'Minimization Gate', sub: 'Art. 5(1)(c) Trim', icon: Globe },
  { id: 'eu', label: 'EU Encrypted Store', sub: 'eu-central-1 AES-256', icon: Database },
  { id: 'rbac', label: 'Access Control', sub: 'Least Privilege Audit', icon: CheckCircle2 },
];

export default function GdprSim() {
  const [scenario, setScenario] = useState('grant'); // 'grant' | 'erase' | 'breach'
  const [secsLeft, setSecsLeft] = useState(72 * 3600);

  // Live 72-hour GDPR Art. 33 breach notification countdown timer
  useEffect(() => {
    if (scenario !== 'breach') {
      setSecsLeft(72 * 3600);
      return undefined;
    }
    const id = window.setInterval(() => setSecsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [scenario]);

  const fmtTimer = (total) => {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  };

  const steps = useMemo(() => {
    if (scenario === 'erase') {
      return [
        { active: 0, color: '#FBBF24', status: 'WITHDRAWAL', log: 'USER [Art. 7(3)]: Consent withdrawn — Erasure workflow triggered (Art. 17).' },
        { active: 1, color: '#FBBF24', status: 'REVOKE TOKENS', log: 'GATE: Downstream analytics/marketing sync halted immediately.' },
        { active: 2, color: '#F87171', status: 'PURGING EU DB', log: 'STORAGE: Crypto-shredding per-user DEK & deleting records in eu-central-1.' },
        { active: 3, color: '#34D399', status: 'AUDIT RECEIPT ✓', log: 'COMPLETE: Signed deletion receipt issued (`DEL-9281`); personal data = 0 bytes.' },
      ];
    }
    if (scenario === 'breach') {
      return [
        { active: 0, color: '#F87171', status: 'ANOMALY!', log: 'SIEM: Suspicious bulk export detected from EU storage endpoint!' },
        { active: 1, color: '#F87171', status: 'CONTAINED', log: 'SOC: API key revoked & affected subnet quarantined immediately.' },
        { active: 2, color: '#FBBF24', status: 'ASSESS SCOPE', log: 'DPO [Art. 33]: Classifying exposed personal fields vs encrypted blobs.' },
        { active: 3, color: '#FBBF24', status: '72h CLOCK LIVE', log: 'NOTIFY: Supervisory Authority filing MUST complete within 72 hours (Art. 33).' },
      ];
    }
    return [
      { active: 0, color: '#34D399', status: 'CONSENT OK', log: 'USER [Art. 6]: Explicit opt-in logged with timestamp & purpose scope.' },
      { active: 1, color: '#22D3EE', status: 'MINIMIZED', log: 'GATE [Art. 5]: Dropped unnecessary location/DOB fields; kept email only.' },
      { active: 2, color: '#A855F7', status: 'EU ENCRYPTED', log: 'STORE [Art. 32]: Persisted in Frankfurt (eu-central-1) under AES-256-GCM.' },
      { active: 3, color: '#34D399', status: 'COMPLIANT ✓', log: 'ACCESS: Role-checked read audit logged — fully GDPR compliant.' },
    ];
  }, [scenario]);

  const timeline = useSimTimeline({ stepCount: steps.length, intervalMs: 1850, resetKey: scenario });
  const cur = steps[timeline.step] || steps[0];

  const logs = steps.slice(0, timeline.step + 1).map((s, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: s.color === '#F87171' ? 'error' : s.color === '#FBBF24' ? 'warn' : s.color === '#A855F7' ? 'crypto' : s.color === '#34D399' ? 'ok' : 'packet',
    msg: s.log,
  }));

  return (
    <SimShell
      badge="GDPR (EU)"
      title="Data Privacy, Right to Erasure & 72h Breach Clock"
      subtitle="Trigger live GDPR rights actions and watch minimization, EU residency, deletion, or breach notification."
      accentColor={scenario === 'breach' ? '#F87171' : scenario === 'erase' ? '#FBBF24' : '#34D399'}
      timeline={timeline}
      stepCount={steps.length}
      stepLabel={cur.status}
      failureMode={scenario === 'breach'}
      onToggleFailure={() => setScenario((s) => (s === 'breach' ? 'grant' : 'breach'))}
      failureLabel="Data Breach Alert (72h)"
      headerExtras={
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setScenario('grant')}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              scenario === 'grant' ? 'border-[#34D399] bg-[#34D399]/18 text-[#6EE7B7]' : 'border-white/10 bg-[#1F2227] text-[#9CA3AF]'
            }`}
          >
            Grant Consent
          </button>
          <button
            type="button"
            onClick={() => setScenario('erase')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              scenario === 'erase' ? 'border-[#FBBF24] bg-[#FBBF24]/18 text-[#FCD34D]' : 'border-white/10 bg-[#1F2227] text-[#9CA3AF]'
            }`}
          >
            <Trash2 className="h-3 w-3" /> Withdraw / Erase
          </button>
        </div>
      }
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${NODES[cur.active].label} · ${cur.status}`,
        tag: scenario === 'erase' ? 'Art. 17 Erasure' : scenario === 'breach' ? 'Art. 33 Breach' : 'Art. 5/6/32',
        body: cur.log,
      }}
    >
      {/* 72-Hour Breach Notification Timer */}
      {scenario === 'breach' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F87171]/55 bg-[#F87171]/12 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            GDPR Art. 33 Supervisory Authority Notification Window
          </div>
          <span className="rounded-lg bg-[#0D0E10] px-3 py-1 font-mono text-sm font-bold text-[#FBBF24] tabular-nums">
            {fmtTimer(secsLeft)}
          </span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {NODES.map((n, idx) => {
          const Icon = n.icon;
          const active = idx === cur.active;
          const deleted = scenario === 'erase' && timeline.step >= 2 && idx === 2;
          return (
            <div
              key={n.id}
              className="rounded-xl border bg-[#17191C] p-4 transition-all"
              style={{
                borderColor: active ? cur.color : 'rgba(255,255,255,0.08)',
                boxShadow: active ? `0 0 18px -5px ${cur.color}` : undefined,
              }}
            >
              <div className="flex items-center justify-between">
                <Icon className="h-4.5 w-4.5" style={{ color: deleted ? '#F87171' : active ? cur.color : '#7A808A' }} />
                <span className="font-mono text-[10px] text-[#7A808A]">0{idx + 1}</span>
              </div>
              <div className="mt-2.5 text-sm font-semibold text-[#F3F4F6]">{n.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8B919C]">{deleted ? '0 bytes remaining' : n.sub}</div>
              {active && (
                <div className="mt-2.5 inline-flex rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold" style={{ color: cur.color, backgroundColor: `${cur.color}1C` }}>
                  {cur.status}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SimShell>
  );
}
