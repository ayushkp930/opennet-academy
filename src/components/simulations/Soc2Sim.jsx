import { useMemo, useState } from 'react';
import { CheckCircle2, Eye, Lock, Server, ShieldAlert, ShieldCheck } from 'lucide-react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const CRITERIA = [
  { id: 'cc6', label: 'Security (CC6)', sub: 'MFA, RBAC, Firewall ACLs', icon: ShieldCheck },
  { id: 'a1', label: 'Availability (A1)', sub: 'Multi-AZ HA & 99.95% SLA', icon: Server },
  { id: 'pi1', label: 'Processing Integrity', sub: 'Checksums & Signed CI/CD', icon: CheckCircle2 },
  { id: 'c1', label: 'Confidentiality (C1)', sub: 'AES-256 / TLS 1.3 KMS', icon: Lock },
  { id: 'p1', label: 'Privacy (P1)', sub: 'Consent & Retention Policies', icon: Eye },
];

export default function Soc2Sim() {
  const [auditFail, setAuditFail] = useState(false);

  const steps = useMemo(
    () =>
      auditFail
        ? [
            { active: 0, color: '#F87171', status: 'EXCEPTION!', log: 'CC6.1 FAIL: Former contractor SSH key stayed active 42 days past offboarding.' },
            { active: 1, color: '#34D399', status: 'PASS', log: 'A1.2 OK: Multi-AZ failover verified at 99.98% uptime across 6-month window.' },
            { active: 2, color: '#FBBF24', status: 'UNREVIEWED PR', log: 'PI1.1 WARN: Direct commit to production Terraform bypassed peer approval.' },
            { active: 3, color: '#34D399', status: 'PASS', log: 'C1.1 OK: RDS + S3 buckets encrypted with rotated KMS keys.' },
            { active: 4, color: '#F87171', status: 'QUALIFIED REPORT', log: 'AUDITOR: Type II opinion issued WITH EXCEPTIONS — remediation window open.' },
          ]
        : [
            { active: 0, color: '#34D399', status: 'EVIDENCE OK', log: 'CC6.1 OK: SSO + FIDO2 enforced; automated 24h deprovisioning verified.' },
            { active: 1, color: '#22D3EE', status: 'HA VERIFIED', log: 'A1.2 OK: DR restore drill passed RTO=12m, RPO=2m; uptime 99.99%.' },
            { active: 2, color: '#34D399', status: 'SIGNED BUILD', log: 'PI1.1 OK: All production deploys require 2 PR approvals + SLSA hash.' },
            { active: 3, color: '#A855F7', status: 'ENCRYPTED', log: 'C1.1 OK: TLS 1.3 in transit + AES-256-GCM at rest with 90-day key rotation.' },
            { active: 4, color: '#34D399', status: 'CLEAN TYPE II ✓', log: 'AUDITOR: Zero exceptions over 6-month observation window — Clean SOC 2 Type II!' },
          ],
    [auditFail],
  );

  const timeline = useSimTimeline({ stepCount: steps.length, intervalMs: 1850, resetKey: String(auditFail) });
  const cur = steps[timeline.step] || steps[0];

  const logs = steps.slice(0, timeline.step + 1).map((s, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: s.color === '#F87171' ? 'error' : s.color === '#FBBF24' ? 'warn' : s.color === '#A855F7' ? 'crypto' : s.color === '#34D399' ? 'ok' : 'packet',
    msg: s.log,
  }));

  return (
    <SimShell
      badge="SOC 2 Type II"
      title="Trust Services Criteria & Continuous Audit Evidence"
      subtitle="Watch automated compliance evidence flow across all 5 SOC 2 Trust Services Criteria."
      accentColor={auditFail ? '#F87171' : '#34D399'}
      timeline={timeline}
      stepCount={steps.length}
      stepLabel={cur.status}
      failureMode={auditFail}
      onToggleFailure={() => setAuditFail((v) => !v)}
      failureLabel="Inject Offboarding Exception"
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${CRITERIA[cur.active].label} — ${cur.status}`,
        tag: auditFail ? 'Type II Exception' : 'Continuous Evidence',
        body: cur.log,
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CRITERIA.map((c, idx) => {
          const isErr = auditFail && (idx === 0 || idx === 4);
          const Icon = isErr ? ShieldAlert : c.icon;
          const active = idx === cur.active;
          return (
            <div
              key={c.id}
              className="rounded-xl border bg-[#17191C] p-3.5 transition-all"
              style={{
                borderColor: active ? cur.color : isErr ? '#F8717155' : 'rgba(255,255,255,0.08)',
                boxShadow: active ? `0 0 16px -5px ${cur.color}` : undefined,
              }}
            >
              <Icon className="h-4.5 w-4.5" style={{ color: active ? cur.color : isErr ? '#F87171' : '#7A808A' }} />
              <div className="mt-2.5 text-xs font-semibold text-[#F3F4F6]">{c.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8B919C]">{c.sub}</div>
              {active && (
                <div className="mt-2 inline-flex rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold" style={{ color: cur.color, backgroundColor: `${cur.color}1C` }}>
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
