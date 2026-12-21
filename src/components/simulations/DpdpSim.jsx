import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, FileText, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const NODES = [
  { id: 'notice', label: 'Consent Notice', sub: 'Clear · Multilingual', icon: FileText },
  { id: 'fiduciary', label: 'Data Fiduciary Gate', sub: 'Specified Purpose', icon: ShieldCheck },
  { id: 'store', label: 'Protected Store', sub: 'Security Safeguards', icon: Database },
  { id: 'rights', label: 'Data Principal Rights', sub: 'Access · Erase · Grievance', icon: UserCheck },
  { id: 'dpb', label: 'DPB India Notice', sub: 'Breach Reporting', icon: AlertTriangle },
];

export default function DpdpSim() {
  const [mode, setMode] = useState('consent'); // 'consent' | 'withdraw' | 'breach'

  const steps = useMemo(() => {
    if (mode === 'withdraw') {
      return [
        { active: 0, color: '#FBBF24', tag: 'WITHDRAWN', log: 'PRINCIPAL [Sec. 6(4)]: Consent withdrawn via Consent Manager — as easy as giving it!' },
        { active: 1, color: '#FBBF24', tag: 'CEASE PROCESSING', log: 'FIDUCIARY: Processing halted across app & third-party Data Processors.' },
        { active: 2, color: '#F87171', tag: 'ERASURE [Sec. 8(7)]', log: 'STORAGE: Deleting personal records unless retention is required by law.' },
        { active: 3, color: '#34D399', tag: 'CONFIRMATION ✓', log: 'PRINCIPAL: Erasure acknowledgement logged with Grievance Officer ref #DPDP-108.' },
        { active: 4, color: '#34D399', tag: 'COMPLIANT', log: 'AUDIT: Retention clock stopped — zero unauthorized residual data.' },
      ];
    }
    if (mode === 'breach') {
      return [
        { active: 0, color: '#F87171', tag: 'LEAK DETECTED', log: 'ALERT: Personal data breach detected on unpatched export API.' },
        { active: 1, color: '#F87171', tag: 'CONTAINED', log: 'FIDUCIARY: Endpoint isolated, credentials rotated, forensics started.' },
        { active: 2, color: '#FBBF24', tag: 'SCOPE CHECK', log: 'SEC. 8(5): Assessing failure of reasonable security safeguards.' },
        { active: 3, color: '#FBBF24', tag: 'NOTIFY USERS', log: 'SEC. 8(6): Affected Data Principals notified with plain-language mitigation steps.' },
        { active: 4, color: '#F87171', tag: 'BOARD ALERTED', log: 'DATA PROTECTION BOARD: Statutory breach intimation filed without delay!' },
      ];
    }
    return [
      { active: 0, color: '#34D399', tag: 'FREE & INFORMED', log: 'NOTICE [Sec. 5]: Itemized notice offered in English & 22 Eighth Schedule languages.' },
      { active: 1, color: '#22D3EE', tag: 'PURPOSE LOCKED', log: 'FIDUCIARY [Sec. 6]: Data tagged strictly for stated purpose (no dark patterns).' },
      { active: 2, color: '#A855F7', tag: 'ENCRYPTED STORE', log: 'SAFEGUARDS [Sec. 8(5)]: AES-256 + RBAC + audit logs protect personal data.' },
      { active: 3, color: '#34D399', tag: 'RIGHTS READY', log: 'PRINCIPAL [Sec. 11–13]: Self-serve Access, Correction, Erasure & Grievance portal active.' },
      { active: 4, color: '#34D399', tag: 'DPDP READY ✓', log: 'GOVERNANCE: DPO (if Significant Data Fiduciary) + periodic DPIA verified.' },
    ];
  }, [mode]);

  const timeline = useSimTimeline({ stepCount: steps.length, intervalMs: 1850, resetKey: mode });
  const cur = steps[timeline.step] || steps[0];

  const logs = steps.slice(0, timeline.step + 1).map((s, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: s.color === '#F87171' ? 'error' : s.color === '#FBBF24' ? 'warn' : s.color === '#A855F7' ? 'crypto' : s.color === '#34D399' ? 'ok' : 'packet',
    msg: s.log,
  }));

  return (
    <SimShell
      badge="India DPDP Act 2023"
      title="DPDP Consent, Fiduciary Duties & Breach Lifecycle"
      subtitle="Simulate itemized consent notice, Consent Manager withdrawal/erasure, and Data Protection Board breach reporting."
      accentColor={mode === 'breach' ? '#F87171' : mode === 'withdraw' ? '#FBBF24' : '#34D399'}
      timeline={timeline}
      stepCount={steps.length}
      stepLabel={cur.tag}
      failureMode={mode === 'breach'}
      onToggleFailure={() => setMode((m) => (m === 'breach' ? 'consent' : 'breach'))}
      failureLabel="Simulate Data Breach"
      headerExtras={
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setMode('consent')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              mode === 'consent' ? 'border-[#34D399] bg-[#34D399]/18 text-[#6EE7B7]' : 'border-white/10 bg-[#1F2227] text-[#9CA3AF]'
            }`}
          >
            <CheckCircle2 className="h-3 w-3" /> Grant Consent
          </button>
          <button
            type="button"
            onClick={() => setMode('withdraw')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              mode === 'withdraw' ? 'border-[#FBBF24] bg-[#FBBF24]/18 text-[#FCD34D]' : 'border-white/10 bg-[#1F2227] text-[#9CA3AF]'
            }`}
          >
            <Trash2 className="h-3 w-3" /> Withdraw / Erase
          </button>
        </div>
      }
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${NODES[cur.active].label} — ${cur.tag}`,
        tag: mode === 'breach' ? 'DPB Notification' : mode === 'withdraw' ? 'Sec. 6(4) / 8(7)' : 'DPDP Compliant',
        body: cur.log,
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {NODES.map((n, idx) => {
          const Icon = n.icon;
          const active = idx === cur.active;
          return (
            <div
              key={n.id}
              className="rounded-xl border bg-[#17191C] p-3.5 transition-all"
              style={{
                borderColor: active ? cur.color : 'rgba(255,255,255,0.08)',
                boxShadow: active ? `0 0 16px -5px ${cur.color}` : undefined,
              }}
            >
              <div className="flex items-center justify-between">
                <Icon className="h-4.5 w-4.5" style={{ color: active ? cur.color : '#7A808A' }} />
                <span className="font-mono text-[10px] text-[#7A808A]">0{idx + 1}</span>
              </div>
              <div className="mt-2.5 text-xs font-semibold text-[#F3F4F6]">{n.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8B919C]">{n.sub}</div>
              {active && (
                <div className="mt-2 inline-flex rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold" style={{ color: cur.color, backgroundColor: `${cur.color}1C` }}>
                  {cur.tag}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SimShell>
  );
}
