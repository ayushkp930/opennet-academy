import { useMemo, useState } from 'react';
import { Ban, Database, FileSearch, Fingerprint, ShieldCheck, Stethoscope } from 'lucide-react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const NODES = [
  { id: 'portal', label: 'Patient Portal', sub: 'HTTPS Request', icon: Stethoscope },
  { id: 'rbac', label: 'MFA + RBAC Gate', sub: 'Role Verification', icon: Fingerprint },
  { id: 'vault', label: 'Encrypted ePHI Vault', sub: 'AES-256 + HSM Keys', icon: Database },
  { id: 'siem', label: 'Audit Log SIEM', sub: 'Immutable Write-Once', icon: FileSearch },
];

export default function HipaaSim() {
  const [unauthorized, setUnauthorized] = useState(false);

  const steps = useMemo(() => {
    if (unauthorized) {
      return [
        { active: 0, color: '#FBBF24', status: 'ROLE: BILLING_TEMP', log: 'REQUEST: Temp contractor requests full clinical psychiatric chart #MRN-8821.' },
        { active: 1, color: '#F87171', status: 'BLOCKED (403)', log: 'MFA/RBAC DENY [§164.312(a)]: Role lacks minimum-necessary ePHI scope!' },
        { active: 2, color: '#7A808A', status: 'UNTOUCHED', log: 'ePHI VAULT: Zero records read — encrypted vault stayed isolated.' },
        { active: 3, color: '#F87171', status: 'SIEM LOGGED', log: 'AUDIT [§164.312(b)]: Immutable alert #HIP-4410 written & Security Officer notified.' },
      ];
    }
    return [
      { active: 0, color: '#22D3EE', status: 'ROLE: ATTENDING_MD', log: 'Authenticated clinician requests assigned patient labs over TLS 1.3.' },
      { active: 1, color: '#34D399', status: 'MFA + RBAC OK', log: 'Hardware Passkey MFA passed + assigned-patient relationship verified (§164.312).' },
      { active: 2, color: '#A855F7', status: 'DECRYPTED READ', log: 'ePHI Vault decrypts minimum-necessary lab summary via KMS key.' },
      { active: 3, color: '#34D399', status: 'AUDIT SAVED ✓', log: 'Immutable SIEM entry records who, patient ID, timestamp, IP, and purpose.' },
    ];
  }, [unauthorized]);

  const timeline = useSimTimeline({ stepCount: steps.length, intervalMs: 1850, resetKey: String(unauthorized) });
  const cur = steps[timeline.step] || steps[0];

  const logs = steps.slice(0, timeline.step + 1).map((s, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: s.color === '#F87171' ? 'error' : s.color === '#FBBF24' ? 'warn' : s.color === '#A855F7' ? 'crypto' : s.color === '#34D399' ? 'ok' : 'packet',
    msg: s.log,
  }));

  return (
    <SimShell
      badge="HIPAA Security Rule"
      title="Healthcare ePHI Access Control & Audit Flow"
      subtitle="Verify MFA + RBAC minimum-necessary access, then toggle an unauthorized role attempt."
      accentColor={unauthorized ? '#F87171' : '#34D399'}
      timeline={timeline}
      stepCount={steps.length}
      stepLabel={cur.status}
      failureMode={unauthorized}
      onToggleFailure={() => setUnauthorized((v) => !v)}
      failureLabel="Simulate Unauthorized Staff"
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${NODES[cur.active].label} — ${cur.status}`,
        tag: unauthorized ? '403 Blocked + Logged' : 'Authorized ePHI Access',
        body: cur.log,
        meta: { Rule: '45 CFR §164.312', MFA: unauthorized ? 'Scope Failed' : 'FIDO2 Verified' },
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {NODES.map((n, idx) => {
          const Icon = unauthorized && idx === 1 ? Ban : idx === 3 && !unauthorized ? ShieldCheck : n.icon;
          const active = idx === cur.active;
          const dimmed = unauthorized && idx === 2;
          return (
            <div
              key={n.id}
              className={`rounded-xl border bg-[#17191C] p-4 transition-all ${dimmed ? 'opacity-45' : ''}`}
              style={{
                borderColor: active ? cur.color : 'rgba(255,255,255,0.08)',
                boxShadow: active ? `0 0 18px -5px ${cur.color}` : undefined,
              }}
            >
              <div className="flex items-center justify-between">
                <Icon className="h-4.5 w-4.5" style={{ color: active ? cur.color : '#7A808A' }} />
                <span className="font-mono text-[10px] text-[#7A808A]">0{idx + 1}</span>
              </div>
              <div className="mt-2.5 text-sm font-semibold text-[#F3F4F6]">{n.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8B919C]">{n.sub}</div>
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
