import { useMemo, useState } from 'react';
import SimShell, { useSimTimeline } from './SimShell.jsx';

const OSI_LAYERS = [
  { num: 7, name: 'Application', pdu: 'Data', header: 'HTTP Data', color: '#22D3EE', proto: 'HTTP/3, DNS, SSH', fail: 'HTTP 502 / malformed JSON or DNS NXDOMAIN breaks app calls.' },
  { num: 6, name: 'Presentation', pdu: 'Data', header: 'TLS 1.3', color: '#A855F7', proto: 'TLS, UTF-8, JSON', fail: 'Expired X.509 cert or cipher mismatch halts TLS decryption.' },
  { num: 5, name: 'Session', pdu: 'Data', header: 'SID', color: '#A855F7', proto: 'RPC, NetBIOS, SIP', fail: 'Session timeout drops auth state before request completes.' },
  { num: 4, name: 'Transport', pdu: 'Segment', header: 'TCP Hdr', color: '#22D3EE', proto: 'TCP, UDP, QUIC', fail: 'Wrong port / firewall RST / dropped segments stall delivery.' },
  { num: 3, name: 'Network', pdu: 'Packet', header: 'IP Hdr', color: '#34D399', proto: 'IPv4, IPv6, OSPF, BGP', fail: 'TTL=0 loop or missing route blackholes packet at router.' },
  { num: 2, name: 'Data Link', pdu: 'Frame', header: 'MAC + FCS', color: '#FBBF24', proto: 'Ethernet, 802.1Q, Wi-Fi', fail: 'Corrupted FCS checksum or VLAN mismatch drops the frame.' },
  { num: 1, name: 'Physical', pdu: 'Bits', header: '0101 Bits', color: '#F87171', proto: 'Fiber, Cat6A, RF', fail: 'Bad SFP optic or severed cable causes immediate carrier loss.' },
];

// 15 frames: 0..6 sender L7->L1, 7 wire transit, 8..14 receiver L1->L7
export default function OsiSim() {
  const [failureMode, setFailureMode] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState(null);
  const timeline = useSimTimeline({ stepCount: 15, intervalMs: 1450, resetKey: String(failureMode) });
  const f = timeline.step;

  const isSender = f <= 6;
  const isWire = f === 7;
  const activeSenderIdx = isSender ? f : -1;
  const activeReceiverIdx = f >= 8 ? 14 - f : -1;

  // Corrupted FCS failure triggers at receiver L2 (frame 9) when failureMode is on
  const failedFrame = failureMode && f >= 9;

  // Glowing headers currently wrapped around the packet
  const wrappedHeaders = useMemo(() => {
    if (f <= 6) return OSI_LAYERS.slice(0, f + 1);
    if (f === 7) return OSI_LAYERS;
    const stripped = f - 8;
    if (failedFrame) return OSI_LAYERS.slice(0, 6); // halted at L2 Data Link
    return OSI_LAYERS.slice(0, Math.max(1, 7 - stripped));
  }, [f, failedFrame]);

  const activeLayerObj =
    selectedLayer != null
      ? OSI_LAYERS.find((l) => l.num === selectedLayer)
      : isSender
        ? OSI_LAYERS[activeSenderIdx]
        : isWire
          ? OSI_LAYERS[6]
          : OSI_LAYERS[Math.max(0, failedFrame ? 5 : activeReceiverIdx)];

  const logs = useMemo(() => {
    const out = [];
    for (let i = 0; i <= f; i += 1) {
      const ts = `00:${String(i).padStart(2, '0')}`;
      if (i <= 6) {
        const l = OSI_LAYERS[i];
        out.push({ t: ts, tone: i === 1 || i === 2 ? 'crypto' : 'packet', msg: `TX [L${l.num} ${l.name}] Wrap <${l.header}> → PDU: ${l.pdu}` });
      } else if (i === 7) {
        out.push({
          t: ts,
          tone: failureMode ? 'warn' : 'packet',
          msg: failureMode
            ? 'WIRE: Bit flip injected on copper link (corrupting L2 FCS checksum)!'
            : 'WIRE: Serialized bitstream traversing fiber link → clean carrier.',
        });
      } else {
        const rIdx = 14 - i;
        const l = OSI_LAYERS[rIdx];
        if (failureMode && rIdx === 1) {
          out.push({ t: ts, tone: 'error', msg: 'RX [L2 Data Link] FCS CRC-32 MISMATCH! Frame DROPPED — never reaches L3–L7.' });
          break;
        }
        out.push({ t: ts, tone: rIdx === 0 ? 'ok' : 'packet', msg: `RX [L${l.num} ${l.name}] Strip <${l.header}> ✓ ${rIdx === 0 ? 'Clean payload delivered!' : ''}` });
      }
    }
    return out;
  }, [f, failureMode]);

  return (
    <SimShell
      badge="OSI 7-Layer Model"
      title="Live Encapsulation & Decapsulation Stack"
      subtitle="Click any layer to inspect its PDU, protocols, and example failure. Watch headers wrap on TX and strip on RX."
      accentColor="#22D3EE"
      timeline={timeline}
      stepCount={15}
      stepLabel={failedFrame ? 'DROPPED AT L2 (FCS)' : isWire ? 'Wire Transit' : isSender ? `TX Encapsulating L${activeLayerObj?.num}` : `RX Decapsulating L${activeLayerObj?.num}`}
      failureMode={failureMode}
      onToggleFailure={() => {
        setFailureMode((v) => !v);
        timeline.setStep(0);
      }}
      failureLabel="Corrupt L2 Checksum"
      logs={logs}
      tooltip={
        activeLayerObj
          ? {
              color: failureMode && activeLayerObj.num === 2 && !isSender ? '#F87171' : activeLayerObj.color,
              title: `Layer ${activeLayerObj.num}: ${activeLayerObj.name} ${selectedLayer != null ? '(Pinned — click again to unpin)' : ''}`,
              tag: `PDU: ${activeLayerObj.pdu}`,
              body: failureMode && activeLayerObj.num === 2 && f >= 8 ? `FAILURE CAUGHT: ${activeLayerObj.fail}` : activeLayerObj.fail,
              meta: { Protocols: activeLayerObj.proto, Header: activeLayerObj.header },
            }
          : null
      }
    >
      {/* Responsive 3-column Stage: Sender Stack | Live Packet Wire | Receiver Stack */}
      <div className="grid gap-4 lg:grid-cols-12 items-center">
        {/* Sender Stack */}
        <div className="lg:col-span-4 space-y-1.5">
          <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
            Sender (Encapsulation ↓)
          </div>
          {OSI_LAYERS.map((layer, idx) => {
            const isActive = activeSenderIdx === idx;
            const passed = f > idx;
            const pinned = selectedLayer === layer.num;
            return (
              <button
                key={`tx-${layer.num}`}
                type="button"
                onClick={() => {
                  timeline.setPlaying(false);
                  setSelectedLayer((cur) => (cur === layer.num ? null : layer.num));
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                  pinned || isActive
                    ? 'bg-[#1F2227] scale-[1.01]'
                    : passed
                      ? 'border-white/[0.08] bg-[#17191C]'
                      : 'border-white/[0.05] bg-[#0D0E10]/70 opacity-75'
                }`}
                style={
                  isActive || pinned
                    ? { borderColor: layer.color, boxShadow: `0 0 14px -4px ${layer.color}88` }
                    : undefined
                }
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10.5px] font-bold" style={{ color: layer.color }}>
                    L{layer.num}
                  </span>
                  <span className="truncate font-medium text-[#F3F4F6]">{layer.name}</span>
                </span>
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold"
                  style={{
                    color: isActive || passed ? layer.color : '#7A808A',
                    backgroundColor: isActive || passed ? `${layer.color}1C` : '#1F2227',
                  }}
                >
                  +{layer.header}
                </span>
              </button>
            );
          })}
        </div>

        {/* Center Live Packet Envelope Visualizer */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#0D0E10]/80 p-4 min-h-[210px]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            {failedFrame
              ? 'PACKET DROPPED AT RX L2'
              : isWire
                ? 'ON THE WIRE (BITS)'
                : isSender
                  ? 'WRAPPING HEADERS'
                  : 'STRIPPING HEADERS'}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {wrappedHeaders.map((h) => (
              <span
                key={`pill-${h.num}`}
                className="rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold transition-all"
                style={{
                  color: failedFrame && h.num === 2 ? '#F87171' : h.color,
                  borderColor: failedFrame && h.num === 2 ? '#F87171' : h.color,
                  backgroundColor: `${failedFrame && h.num === 2 ? '#F87171' : h.color}1C`,
                  boxShadow: `0 0 12px -4px ${failedFrame && h.num === 2 ? '#F87171' : h.color}`,
                }}
              >
                {h.header}
              </span>
            ))}
          </div>

          {isWire && (
            <div className={`mt-4 font-mono text-[11px] tracking-widest ${failureMode ? 'text-[#FBBF24]' : 'text-[#22D3EE]'}`}>
              {failureMode ? '10110!X! 01101100 1100' : '10110010 01101001 1100'}
            </div>
          )}

          {failedFrame && (
            <div className="mt-4 rounded-lg border border-[#F87171]/50 bg-[#F87171]/12 px-3 py-1.5 font-mono text-[10.5px] font-semibold text-[#FCA5A5]">
              ✗ CRC-32 FCS Check Failed
            </div>
          )}

          {!failedFrame && f === 14 && (
            <div className="mt-4 rounded-lg border border-[#34D399]/50 bg-[#34D399]/12 px-3 py-1.5 font-mono text-[10.5px] font-semibold text-[#6EE7B7]">
              ✓ Clean HTTP Data Delivered
            </div>
          )}
        </div>

        {/* Receiver Stack */}
        <div className="lg:col-span-4 space-y-1.5">
          <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#34D399]">
            Receiver (Decapsulation ↑)
          </div>
          {OSI_LAYERS.map((layer, idx) => {
            const isActive = !failedFrame && activeReceiverIdx === idx;
            const isErr = failedFrame && layer.num === 2;
            const blockedAbove = failedFrame && layer.num > 2;
            const passed = !failedFrame && f > 14 - idx;
            return (
              <button
                key={`rx-${layer.num}`}
                type="button"
                onClick={() => {
                  timeline.setPlaying(false);
                  setSelectedLayer((cur) => (cur === layer.num ? null : layer.num));
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                  isErr
                    ? 'border-[#F87171] bg-[#F87171]/15'
                    : isActive
                      ? 'bg-[#1F2227]'
                      : blockedAbove
                        ? 'border-white/[0.04] bg-[#0D0E10]/50 opacity-40'
                        : passed
                          ? 'border-[#34D399]/35 bg-[#17191C]'
                          : 'border-white/[0.05] bg-[#0D0E10]/70 opacity-75'
                }`}
                style={
                  isActive
                    ? { borderColor: '#34D399', boxShadow: '0 0 14px -4px rgba(52,211,153,0.7)' }
                    : undefined
                }
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10.5px] font-bold" style={{ color: isErr ? '#F87171' : layer.color }}>
                    L{layer.num}
                  </span>
                  <span className="truncate font-medium text-[#F3F4F6]">{layer.name}</span>
                </span>
                <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                  isErr
                    ? 'bg-[#F87171]/25 text-[#FCA5A5]'
                    : passed || isActive
                      ? 'bg-[#34D399]/18 text-[#6EE7B7]'
                      : 'bg-[#1F2227] text-[#7A808A]'
                }`}>
                  {isErr ? 'DROP!' : passed || isActive ? '−Strip' : layer.pdu}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </SimShell>
  );
}
