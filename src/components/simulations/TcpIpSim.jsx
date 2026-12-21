import { useMemo, useState } from 'react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const MAPPING = [
  { tcpip: 'Application', osi: 'L7 App · L6 Pres · L5 Sess', color: '#22D3EE', proto: 'HTTP/3, DNS, TLS, SSH' },
  { tcpip: 'Transport', osi: 'L4 Transport', color: '#A855F7', proto: 'TCP (Reliable) / UDP (Fast)' },
  { tcpip: 'Internet', osi: 'L3 Network', color: '#34D399', proto: 'IPv4, IPv6, ICMP, OSPF' },
  { tcpip: 'Network Access', osi: 'L2 Data Link · L1 Physical', color: '#FBBF24', proto: 'Ethernet, Wi-Fi 7, Fiber' },
];

export default function TcpIpSim() {
  const [proto, setProto] = useState('tcp'); // 'tcp' | 'udp'
  const [failureMode, setFailureMode] = useState(false); // simulate packet loss

  const frames = useMemo(() => {
    if (proto === 'tcp') {
      return failureMode
        ? [
            { label: 'SYN', dir: '→', color: '#22D3EE', desc: 'Client sends SYN (seq=100) to open reliable session.' },
            { label: 'SYN-ACK', dir: '←', color: '#34D399', desc: 'Server replies SYN-ACK (seq=500, ack=101).' },
            { label: 'ACK', dir: '→', color: '#34D399', desc: 'Handshake done → ESTABLISHED.' },
            { label: 'SEG #1', dir: '→', color: '#22D3EE', desc: 'Segment 1 arrives safely.' },
            { label: 'SEG #2 LOST!', dir: '✕', color: '#F87171', desc: 'Packet #2 dropped in transit! No ACK returned.' },
            { label: 'RETRANSMIT #2', dir: '→', color: '#FBBF24', desc: 'TCP timer / Dup-ACK triggers automatic resend of Segment #2.' },
            { label: 'ACK ALL ✓', dir: '←', color: '#34D399', desc: 'Receiver reorders stream cleanly — zero missing bytes.' },
          ]
        : [
            { label: 'SYN', dir: '→', color: '#22D3EE', desc: 'Client initiates 3-way handshake with ISN=100.' },
            { label: 'SYN-ACK', dir: '←', color: '#34D399', desc: 'Server acknowledges ISN+1 and offers ISN=500.' },
            { label: 'ACK', dir: '→', color: '#34D399', desc: 'Connection ESTABLISHED (stateful buffer allocated).' },
            { label: 'SEG #1', dir: '→', color: '#22D3EE', desc: 'Reliable ordered data segment transmitted.' },
            { label: 'ACK #1', dir: '←', color: '#34D399', desc: 'Server confirms receipt; congestion window grows.' },
          ];
    }
    return failureMode
      ? [
          { label: 'DGRAM #1', dir: '→', color: '#22D3EE', desc: 'No handshake! Datagram #1 blasts immediately.' },
          { label: 'DGRAM #2 LOST', dir: '✕', color: '#F87171', desc: 'Datagram #2 dropped on congested link.' },
          { label: 'DGRAM #3', dir: '→', color: '#FBBF24', desc: 'Sender never pauses or retransmits — slight audio/video glitch.' },
          { label: 'NO RESEND', dir: '•', color: '#F87171', desc: 'UDP stays ultra-low-latency; app handles recovery if needed.' },
        ]
      : [
          { label: 'DGRAM #1', dir: '→', color: '#22D3EE', desc: 'Zero handshake RTT — packet #1 flies immediately.' },
          { label: 'DGRAM #2', dir: '→', color: '#22D3EE', desc: 'Packet #2 delivered at line rate (8-byte header).' },
          { label: 'DGRAM #3', dir: '→', color: '#34D399', desc: 'Real-time gaming/VoIP stream arrives with minimal jitter.' },
        ];
  }, [proto, failureMode]);

  const timeline = useSimTimeline({
    stepCount: frames.length,
    intervalMs: 1700,
    resetKey: `${proto}-${failureMode}`,
  });
  const cur = frames[timeline.step] || frames[0];

  const logs = frames.slice(0, timeline.step + 1).map((fr, i) => ({
    t: `00:${String(i).padStart(2, '0')}`,
    tone: fr.color === '#F87171' ? 'error' : fr.color === '#FBBF24' ? 'warn' : fr.color === '#34D399' ? 'ok' : 'packet',
    msg: `[${proto.toUpperCase()}] ${fr.label} — ${fr.desc}`,
  }));

  return (
    <SimShell
      badge="TCP/IP 4-Layer"
      title="TCP/IP vs OSI Mapping & Reliability Simulator"
      subtitle="Compare the 4-layer TCP/IP stack against OSI, then toggle TCP vs UDP with packet loss enabled."
      accentColor="#22D3EE"
      timeline={timeline}
      stepCount={frames.length}
      stepLabel={`${proto.toUpperCase()}: ${cur.label}`}
      failureMode={failureMode}
      onToggleFailure={() => setFailureMode((v) => !v)}
      failureLabel="Simulate Packet Loss"
      headerExtras={
        <div className="inline-flex rounded-full border border-white/[0.08] bg-[#1F2227] p-0.5 text-xs">
          {['tcp', 'udp'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setProto(mode)}
              className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase transition ${
                proto === mode ? 'bg-[#22D3EE] text-[#060913]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {mode === 'tcp' ? 'TCP (Reliable)' : 'UDP (Fast)'}
            </button>
          ))}
        </div>
      }
      logs={logs}
      tooltip={{
        color: cur.color,
        title: `${proto.toUpperCase()} Frame: ${cur.label}`,
        tag: proto === 'tcp' ? '20B+ Header · Ordered' : '8B Header · Connectionless',
        body: cur.desc,
      }}
    >
      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        {/* Side-by-side 4-Layer TCP/IP vs OSI */}
        <div className="lg:col-span-5 space-y-2">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
            TCP/IP (4) ↔ OSI (7) Mapping
          </div>
          {MAPPING.map((m) => (
            <div
              key={m.tcpip}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#17191C] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                  <span className="text-xs font-semibold text-[#F3F4F6] sm:text-sm">{m.tcpip}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#7A808A]">{m.proto}</div>
              </div>
              <span className="shrink-0 rounded-md bg-[#111316] px-2 py-1 font-mono text-[10px] text-[#D1D5DB]">
                {m.osi}
              </span>
            </div>
          ))}
        </div>

        {/* Live Transport Lane */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0D0E10]/85 p-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="rounded-lg border border-[#22D3EE]/35 bg-[#17191C] px-3 py-1.5 font-mono font-semibold text-[#F3F4F6]">
              Client
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
              {proto === 'tcp' ? 'Stateful Handshake + Retransmit' : 'Fire & Forget'}
            </span>
            <span className="rounded-lg border border-[#34D399]/35 bg-[#17191C] px-3 py-1.5 font-mono font-semibold text-[#F3F4F6]">
              Server
            </span>
          </div>

          {/* Animated Pill Rail */}
          <div className="relative my-8 flex items-center justify-between">
            <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#26292E]" />
            <div
              className="relative z-10 mx-auto flex items-center gap-2 rounded-full border bg-[#17191C] px-4 py-2 font-mono text-xs font-bold transition-all duration-300"
              style={{
                color: cur.color,
                borderColor: cur.color,
                boxShadow: `0 0 18px -4px ${cur.color}`,
                transform:
                  cur.dir === '→'
                    ? 'translateX(14%)'
                    : cur.dir === '←'
                      ? 'translateX(-14%)'
                      : 'translateX(0)',
              }}
            >
              <span>{cur.dir}</span>
              <span>{cur.label}</span>
            </div>
          </div>

          {/* Frame history chips */}
          <div className="flex flex-wrap gap-1.5">
            {frames.map((fr, idx) => (
              <span
                key={fr.label + idx}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] transition ${
                  idx === timeline.step
                    ? 'font-bold text-[#060913]'
                    : idx < timeline.step
                      ? 'border-white/10 bg-[#1F2227] text-[#D1D5DB]'
                      : 'border-white/[0.05] bg-[#111316] text-[#6E737D]'
                }`}
                style={idx === timeline.step ? { backgroundColor: fr.color, borderColor: fr.color } : undefined}
              >
                {fr.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </SimShell>
  );
}
