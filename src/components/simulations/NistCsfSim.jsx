import { useMemo, useState } from 'react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const FUNCTIONS = [
  { id: 'govern', label: 'GOVERN', angle: -90, color: '#D9F269', desc: 'Risk appetite, supply-chain policy, and executive cybersecurity accountability.' },
  { id: 'identify', label: 'IDENTIFY', angle: -30, color: '#22D3EE', desc: 'Live asset inventory, data flows, SBOM, and ransomware exposure scoring.' },
  { id: 'protect', label: 'PROTECT', angle: 30, color: '#A855F7', desc: 'Zero Trust IAM/MFA, micro-segmentation, encryption, and immutable backups.' },
  { id: 'detect', label: 'DETECT', angle: 90, color: '#FBBF24', desc: 'SIEM correlation, eBPF/NetFlow anomaly detection, and continuous monitoring.' },
  { id: 'respond', label: 'RESPOND', angle: 150, color: '#F87171', desc: 'Automated containment, forensic captures, regulator notice & comms playbooks.' },
  { id: 'recover', label: 'RECOVER', angle: 210, color: '#34D399', desc: 'Clean backup restoration, integrity verification, and post-incident hardening.' },
];

export default function NistCsfSim() {
  const [attack, setAttack] = useState('ransomware');
  const [gapMode, setGapMode] = useState(false); // missing immutable backups / Detect blind spot
  const timeline = useSimTimeline({ stepCount: 6, intervalMs: 1850, resetKey: `${attack}-${gapMode}` });
  const curIdx = timeline.step;
  const cur = FUNCTIONS[curIdx];
  const isGap = gapMode && curIdx >= 3;

  const logs = useMemo(() => {
    const scenario = attack === 'ransomware' ? 'Ransomware Lateral Move' : 'Supply-Chain Token Theft';
    const items = [
      { tone: 'packet', msg: `GOVERN: Board-approved ${scenario} IR policy & SLA timers active.` },
      { tone: 'packet', msg: `IDENTIFY: Asset map flags 48 critical hosts & external SaaS OAuth scopes.` },
      { tone: 'crypto', msg: `PROTECT: Passkey MFA, ZTNA segmentation & offline WORM snapshots enforced.` },
      gapMode
        ? { tone: 'error', msg: `DETECT BLINDSPOT! Telemetry agent disabled — dwell time hits 19 days!` }
        : { tone: 'warn', msg: `DETECT: eBPF/NetFlow flags abnormal east-west SMB/API spike in 42 seconds.` },
      gapMode
        ? { tone: 'error', msg: `RESPOND DELAYED: No clean forensic pcap; attackers encrypt online backups.` }
        : { tone: 'ok', msg: `RESPOND: Compromised workload isolated via ACL + tokens revoked in 90 sec.` },
      gapMode
        ? { tone: 'error', msg: `RECOVER FAILED: Recovery halted — backups lacked offline immutability!` }
        : { tone: 'ok', msg: `RECOVER: Services restored cleanly from immutable WORM snapshot (RTO 18m) ✓` },
    ];
    return items.slice(0, curIdx + 1).map((x, i) => ({ t: `00:${String(i).padStart(2, '0')}`, ...x }));
  }, [attack, gapMode, curIdx]);

  return (
    <SimShell
      badge="NIST CSF 2.0"
      title="6-Function Cyber Resilience Wheel"
      subtitle="Trace an active incident across Govern → Identify → Protect → Detect → Respond → Recover."
      accentColor={isGap ? '#F87171' : cur.color}
      timeline={timeline}
      stepCount={6}
      stepLabel={`${cur.label} (${curIdx + 1}/6)`}
      failureMode={gapMode}
      onToggleFailure={() => setGapMode((v) => !v)}
      failureLabel="Simulate Telemetry Gap"
      headerExtras={
        <div className="inline-flex rounded-full border border-white/10 bg-[#1F2227] p-0.5 text-[11px]">
          {[
            ['ransomware', 'Ransomware'],
            ['supply', 'Supply Chain'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setAttack(k)}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                attack === k ? 'bg-[#D9F269] text-[#0D0E10]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      }
      logs={logs}
      tooltip={{
        color: isGap ? '#F87171' : cur.color,
        title: `${cur.label} — NIST CSF 2.0`,
        tag: isGap ? 'Control Gap' : `Function ${curIdx + 1}/6`,
        body: cur.desc,
      }}
    >
      <div className="grid gap-5 lg:grid-cols-12 items-center">
        <div className="lg:col-span-5 flex justify-center">
          <svg viewBox="0 0 280 280" className="w-full max-w-[260px]" role="img" aria-label="NIST CSF 2.0 6-function wheel">
            <circle cx="140" cy="140" r="94" fill="none" stroke="#26292E" strokeWidth="8" />
            <text x="140" y="135" textAnchor="middle" fill="#F3F4F6" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">
              {cur.label}
            </text>
            <text x="140" y="153" textAnchor="middle" fill={isGap ? '#F87171' : '#8B919C'} fontSize="10" fontFamily="JetBrains Mono, monospace">
              {isGap ? 'GAP DETECTED' : 'CSF 2.0'}
            </text>
            {FUNCTIONS.map((fn, idx) => {
              const rad = (fn.angle * Math.PI) / 180;
              const x = 140 + Math.cos(rad) * 94;
              const y = 140 + Math.sin(rad) * 94;
              const active = idx === curIdx;
              const col = gapMode && idx >= 3 ? '#F87171' : fn.color;
              return (
                <g key={fn.id} style={{ cursor: 'pointer' }} onClick={() => { timeline.setPlaying(false); timeline.setStep(idx); }}>
                  <circle cx={x} cy={y} r={active ? 28 : 22} fill="#17191C" stroke={active ? col : '#334155'} strokeWidth={active ? 2.5 : 1.3} />
                  <text x={x} y={y + 3.5} textAnchor="middle" fill={active ? col : '#9CA3AF'} fontSize="7.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {fn.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-7 grid gap-2 sm:grid-cols-2">
          {FUNCTIONS.map((fn, idx) => {
            const active = idx === curIdx;
            const col = gapMode && idx >= 3 ? '#F87171' : fn.color;
            return (
              <div
                key={fn.id}
                className="rounded-xl border bg-[#17191C] p-3.5 transition"
                style={{ borderColor: active ? col : 'rgba(255,255,255,0.07)' }}
              >
                <div className="flex items-center justify-between font-mono text-[10.5px] font-bold">
                  <span style={{ color: col }}>{fn.label}</span>
                  <span className="text-[#6E737D]">0{idx + 1}</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#D1D5DB]">{fn.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </SimShell>
  );
}
