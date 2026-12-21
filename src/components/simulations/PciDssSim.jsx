import { useMemo, useState } from 'react';
import { CreditCard, Flame, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const NODES = [
  { id: 'browser', label: 'Customer Browser', sub: 'HTTPS Checkout', icon: CreditCard },
  { id: 'gateway', label: 'Payment Gateway', sub: 'TLS 1.3 Term', icon: Lock },
  { id: 'vault', label: 'Tokenization Vault', sub: 'PAN → TOK_9X8A', icon: KeyRound },
  { id: 'cde', label: 'CDE Zone', sub: 'Segmented VLAN', icon: ShieldCheck },
  { id: 'fw', label: 'Firewall / IDS', sub: 'Audit Log + SIEM', icon: Flame },
];

export default function PciDssSim() {
  const [failureMode, setFailureMode] = useState(false);

  const steps = useMemo(() => {
    if (failureMode) {
      return [
        { active: 0, payload: '4111-1111-1111-4242', color: '#F87171', tag: 'HTTP PLAINTEXT!', log: 'VIOLATION [Req 4.2.1]: Raw PAN transmitted without TLS 1.3 encryption!' },
        { active: 1, payload: 'PAN EXPOSED', color: '#FBBF24', tag: 'UNMASKED PAN', log: 'VIOLATION [Req 3.5.1]: Gateway bypassed tokenization — raw PAN forwarded.' },
        { active: 2, payload: 'VAULT BYPASSED', color: '#F87171', tag: 'CONTROL FAIL', log: 'VIOLATION [Req 1.3.1]: App server outside CDE touched raw cardholder data!' },
        { active: 3, payload: 'ALERT: CDE LEAK', color: '#F87171', tag: 'BREACH RISK', log: 'CRITICAL [Req 10.2]: Unsegmented memory/log dump captured PAN.' },
        { active: 4, payload: 'BLOCKED + ALERT', color: '#FBBF24', tag: 'IDS TRIGGERED', log: 'FIREWALL/IDS: DLP signature matched 16-digit Luhn PAN — connection severed & SOC paged.' },
      ];
    }
    return [
      { active: 0, payload: '4111-1111-1111-4242', color: '#22D3EE', tag: 'Checkout Form', log: 'Browser submits test PAN inside TLS 1.3 encrypted tunnel (Req 4.2.1).' },
      { active: 1, payload: 'TLS 1.3 AEAD', color: '#A855F7', tag: 'Encrypted Transit', log: 'Payment Gateway terminates TLS 1.3 with strong PFS ciphers; zero disk logging.' },
      { active: 2, payload: 'TOK_9X8A', color: '#A855F7', tag: 'Tokenized!', log: 'Tokenization Vault swaps raw PAN for irreversible surrogate token TOK_9X8A (Req 3.5.1).' },
      { active: 3, payload: 'TOK_9X8A Only', color: '#34D399', tag: 'CDE Isolated', log: 'Merchant backend handles only TOK_9X8A inside strict segmented CDE (Req 1.3).' },
      { active: 4, payload: 'PASS • Logged', color: '#34D399', tag: 'PCI Compliant', log: 'Firewall/IDS verifies least-privilege egress; tamper-evident audit trail saved (Req 10).' },
    ];
  }, [failureMode]);

  const timeline = useSimTimeline({ stepCount: steps.length, intervalMs: 1900, resetKey: String(failureMode) });
  const cur = steps[timeline.step] || steps[0];

  const logs = steps.slice(0, timeline.step + 1).map((s, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: failureMode ? (s.color === '#F87171' ? 'error' : 'warn') : s.color === '#A855F7' ? 'crypto' : s.color === '#34D399' ? 'ok' : 'packet',
    msg: s.log,
  }));

  return (
    <SimShell
      badge="PCI-DSS v4.0"
      title="Payment Card Tokenization & CDE Flow"
      subtitle="See a test card number transform from 4111-… → TOK_9X8A across TLS 1.3 and segmented firewalls."
      accentColor={failureMode ? '#F87171' : '#A855F7'}
      timeline={timeline}
      stepCount={steps.length}
      stepLabel={cur.tag}
      failureMode={failureMode}
      onToggleFailure={() => setFailureMode((v) => !v)}
      failureLabel="Send Plaintext PAN"
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${NODES[cur.active].label} — ${cur.tag}`,
        tag: failureMode ? 'PCI Violation Detected' : 'PCI Control Passed',
        body: cur.log,
        meta: { Payload: cur.payload, Transport: failureMode ? 'HTTP (Insecure!)' : 'TLS 1.3' },
      }}
    >
      {/* Active Payload Banner */}
      <div
        className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-[#0D0E10] px-4 py-3"
        style={{ borderColor: `${cur.color}66` }}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#D1D5DB]">
          {failureMode ? <ShieldAlert className="h-4 w-4 text-[#F87171]" /> : <Lock className="h-4 w-4 text-[#A855F7]" />}
          <span>Wire Payload:</span>
        </div>
        <span
          className="rounded-full border px-3 py-1 font-mono text-xs font-bold"
          style={{ color: cur.color, borderColor: cur.color, backgroundColor: `${cur.color}18` }}
        >
          {cur.payload}
        </span>
      </div>

      {/* 5-Node Responsive Pipeline */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {NODES.map((node, idx) => {
          const Icon = node.icon;
          const active = idx === cur.active;
          const passed = idx < cur.active;
          const borderCol = active
            ? cur.color
            : passed
              ? failureMode
                ? '#FBBF24'
                : '#34D399'
              : 'rgba(255,255,255,0.08)';
          return (
            <div
              key={node.id}
              className="rounded-xl border bg-[#17191C] p-3.5 transition-all"
              style={{
                borderColor: borderCol,
                boxShadow: active ? `0 0 18px -5px ${cur.color}` : undefined,
              }}
            >
              <div className="flex items-center justify-between">
                <Icon className="h-4.5 w-4.5" style={{ color: active ? cur.color : passed ? '#34D399' : '#7A808A' }} />
                <span className="font-mono text-[9.5px] text-[#7A808A]">0{idx + 1}</span>
              </div>
              <div className="mt-2.5 text-xs font-semibold text-[#F3F4F6]">{node.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8B919C]">{node.sub}</div>
              {active && (
                <div className="mt-2 rounded bg-[#111316] px-2 py-1 font-mono text-[9.5px] font-bold" style={{ color: cur.color }}>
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
