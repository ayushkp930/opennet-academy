import { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Terminal, XCircle } from 'lucide-react';
import { isValidIpv4, ipToInt, cidrToMaskInt } from '../../utils/subnet.js';
import FaultInjectorBar, { FAULT_DEFS } from './FaultInjectorBar.jsx';

const FLAGS = ['SYN', 'ACK', 'PSH', 'FIN', 'RST'];
const DSCP_OPTIONS = [
  { id: 'CS0', val: 0, queue: 'Best Effort (Queue 3)', color: '#94A3B8' },
  { id: 'AF21', val: 18, queue: 'Transactional Data (Queue 2)', color: '#22D3EE' },
  { id: 'AF41', val: 34, queue: 'Interactive Video (Queue 1)', color: '#A855F7' },
  { id: 'EF', val: 46, queue: 'Strict Priority VoIP (Queue 0)', color: '#34D399' },
];

const PRESETS = [
  { label: 'HTTPS OK', srcIp: '10.10.1.25', dstIp: '198.51.100.40', protocol: 'TCP', srcPort: 54321, dstPort: 443, dscp: 'AF21', ttl: 64, payloadSize: 1320, df: true, flags: ['SYN'] },
  { label: 'Blocked Telnet :23', srcIp: '10.10.1.25', dstIp: '198.51.100.40', protocol: 'TCP', srcPort: 51110, dstPort: 23, dscp: 'CS0', ttl: 64, payloadSize: 64, df: true, flags: ['SYN'] },
  { label: 'MTU Blackhole 1500B', srcIp: '10.10.1.25', dstIp: '203.0.113.20', protocol: 'TCP', srcPort: 52300, dstPort: 443, dscp: 'AF21', ttl: 64, payloadSize: 1500, df: true, flags: ['ACK', 'PSH'] },
  { label: 'TTL Expiry (TTL=2)', srcIp: '10.10.1.25', dstIp: '198.51.100.40', protocol: 'ICMP', srcPort: 0, dstPort: 0, dscp: 'CS0', ttl: 2, payloadSize: 84, df: false, flags: [] },
  { label: 'VoIP RTP (EF 46)', srcIp: '10.10.1.50', dstIp: '10.20.0.12', protocol: 'UDP', srcPort: 16384, dstPort: 5004, dscp: 'EF', ttl: 64, payloadSize: 218, df: true, flags: [] },
];

function matchCidr(ip, cidr) {
  if (!isValidIpv4(ip)) return false;
  const [net, bits] = cidr.split('/');
  const mask = cidrToMaskInt(Number(bits));
  return ((ipToInt(ip) & mask) >>> 0) === ((ipToInt(net) & mask) >>> 0);
}

const ROUTES = [
  { prefix: '10.20.0.0/16', bits: 16, nextHop: '10.255.0.2 (DC Core)', tunnel: false },
  { prefix: '203.0.113.0/24', bits: 24, nextHop: '172.16.0.2 (IPsec VPN, MTU 1420)', tunnel: true },
  { prefix: '198.51.100.0/24', bits: 24, nextHop: '192.0.2.1 (ISP Edge)', tunnel: false },
  { prefix: '0.0.0.0/0', bits: 0, nextHop: '192.0.2.1 (Default GW)', tunnel: false },
];

function evaluatePacket(pkt, fault) {
  const hops = [];
  const logs = [];
  let ttl = Number(pkt.ttl) || 0;
  let halted = false;

  if (!isValidIpv4(pkt.srcIp) || !isValidIpv4(pkt.dstIp)) {
    return {
      delivered: false,
      hops: [{ name: 'Input Validator', status: 'drop', color: '#F87171', detail: 'Invalid IPv4 header format.' }],
      logs: [{ t: '00:00', tone: 'error', msg: 'Invalid Src or Dst IPv4 address — packet could not be serialized.' }],
    };
  }

  // Optional DNS fault pre-check
  if (fault === 'dns_failure') {
    return {
      delivered: false,
      hops: [{ name: 'Stub DNS Resolver', status: 'drop', color: '#A855F7', detail: 'SERVFAIL / DNSSEC BOGUS — no IP resolved.' }],
      logs: [{ t: '00:00', tone: 'crypto', msg: FAULT_DEFS.dns_failure.log }],
    };
  }

  // Hop 1: Edge Router (LPM + TTL + QoS DSCP)
  const dscpMeta = DSCP_OPTIONS.find((d) => d.id === pkt.dscp) || DSCP_OPTIONS[0];
  const matchedRoute = ROUTES.filter((r) => matchCidr(pkt.dstIp, r.prefix)).sort((a, b) => b.bits - a.bits)[0];
  ttl -= 1;

  if (fault === 'link_down') {
    hops.push({ name: 'Hop 1 · Edge Router', status: 'drop', color: '#F87171', detail: 'Primary uplink carrier LOST — BFD adjacency down.' });
    logs.push({ t: '00:01', tone: 'error', msg: FAULT_DEFS.link_down.log });
    return { delivered: false, hops, logs };
  }

  if (ttl <= 0) {
    hops.push({ name: 'Hop 1 · Edge Router', status: 'drop', color: '#F87171', detail: `TTL hit 0! Sent ICMP Time Exceeded (11/0) to ${pkt.srcIp}.` });
    logs.push({ t: '00:01', tone: 'error', msg: `ROUTER: TTL decremented to 0 — DROPPED (prevents routing loop).` });
    return { delivered: false, hops, logs };
  }

  hops.push({
    name: 'Hop 1 · Edge Router',
    status: 'pass',
    color: '#22D3EE',
    detail: `LPM ${matchedRoute.prefix} → ${matchedRoute.nextHop} · TTL=${ttl} · DSCP ${pkt.dscp} (${dscpMeta.val}) → ${dscpMeta.queue}`,
  });
  logs.push({
    t: '00:01',
    tone: 'packet',
    msg: `ROUTER: LPM matched ${matchedRoute.prefix} (next-hop ${matchedRoute.nextHop}), TTL ${pkt.ttl}→${ttl}, QoS ${dscpMeta.queue}.`,
  });

  // Hop 2: Firewall ACL Evaluation (top-down first-match)
  ttl -= 1;
  let aclVerdict = { action: 'PERMIT', rule: 'ACE 40: permit established / app traffic' };
  if (fault === 'policy_violation') {
    aclVerdict = { action: 'DENY', rule: 'Injected Policy Violation Guard' };
  } else if (pkt.protocol === 'TCP' && Number(pkt.dstPort) === 23) {
    aclVerdict = { action: 'DENY', rule: 'ACE 10: deny tcp any any eq 23 log (Plaintext Telnet)' };
  } else if (pkt.protocol === 'TCP' && Number(pkt.dstPort) === 22 && !matchCidr(pkt.srcIp, '10.10.1.0/28')) {
    aclVerdict = { action: 'DENY', rule: 'ACE 20: deny tcp any any eq 22 log (Outside Mgmt /28)' };
  } else if (pkt.protocol === 'TCP' && ![443, 80, 22, 830, 3260].includes(Number(pkt.dstPort))) {
    aclVerdict = { action: 'DENY', rule: `ACE 99: implicit deny tcp dst port ${pkt.dstPort}` };
  } else if (ttl <= 0) {
    hops.push({ name: 'Hop 2 · Firewall ACL', status: 'drop', color: '#F87171', detail: 'TTL expired at Firewall (ICMP 11/0).' });
    logs.push({ t: '00:02', tone: 'error', msg: 'FIREWALL: TTL reached 0 — packet DROPPED.' });
    return { delivered: false, hops, logs };
  }

  if (aclVerdict.action === 'DENY') {
    hops.push({ name: 'Hop 2 · Firewall ACL', status: 'drop', color: '#F87171', detail: `BLOCKED — ${aclVerdict.rule}` });
    logs.push({ t: '00:02', tone: 'error', msg: `ACL DROP: ${aclVerdict.rule}. Immutable syslog event emitted.` });
    return { delivered: false, hops, logs };
  }

  hops.push({ name: 'Hop 2 · Firewall ACL', status: 'pass', color: '#34D399', detail: `ALLOWED — ${aclVerdict.rule} · TTL=${ttl}` });
  logs.push({ t: '00:02', tone: 'ok', msg: `ACL PASS: ${aclVerdict.rule} (TTL now ${ttl}).` });

  // Hop 3: VPN / WAN MTU Check
  const tunnelMtu = matchedRoute.tunnel || fault === 'mtu_blackhole' ? 1420 : 1500;
  const tooBig = Number(pkt.payloadSize) > tunnelMtu;
  if (tooBig && (pkt.df || fault === 'mtu_blackhole')) {
    hops.push({
      name: `Hop 3 · WAN Gateway (MTU ${tunnelMtu})`,
      status: 'drop',
      color: '#FBBF24',
      detail: `DROPPED: ${pkt.payloadSize}B > ${tunnelMtu}B with DF=1! Apply TCP MSS clamp ${tunnelMtu - 40}B.`,
    });
    logs.push({
      t: '00:03',
      tone: 'warn',
      msg: `MTU BLACKHOLE: ${pkt.payloadSize}B exceeds ${tunnelMtu}B (DF=1). ${fault === 'mtu_blackhole' ? 'ICMP 3/4 blocked!' : 'ICMP 3/4 Fragmentation Needed sent.'}`,
    });
    halted = true;
    return { delivered: false, hops, logs };
  }
  hops.push({
    name: `Hop 3 · WAN Gateway (MTU ${tunnelMtu})`,
    status: 'pass',
    color: tooBig ? '#FBBF24' : '#A855F7',
    detail: tooBig
      ? `DF=0: Fragmented ${pkt.payloadSize}B into <=${tunnelMtu}B packets (performance penalty).`
      : `Size ${pkt.payloadSize}B fits within ${tunnelMtu}B MTU cleanly.`,
  });
  logs.push({
    t: '00:03',
    tone: tooBig ? 'warn' : 'crypto',
    msg: tooBig ? `WAN: Fragmented payload to fit MTU ${tunnelMtu}.` : `WAN: Encapsulated cleanly inside MTU ${tunnelMtu}.`,
  });

  // Hop 4: Destination Endpoint
  if (!halted) {
    const flagStr = pkt.protocol === 'TCP' ? `[${pkt.flags.join(',') || 'NONE'}]` : pkt.protocol;
    hops.push({
      name: 'Hop 4 · Destination Host',
      status: 'pass',
      color: '#34D399',
      detail: `Delivered ${flagStr} to ${pkt.dstIp}${pkt.protocol !== 'ICMP' ? `:${pkt.dstPort}` : ''} · Remaining TTL=${ttl}`,
    });
    logs.push({
      t: '00:04',
      tone: 'ok',
      msg: `DELIVERED: ${pkt.srcIp} → ${pkt.dstIp} (${flagStr}, ${pkt.payloadSize}B, TTL=${ttl}) ✓`,
    });
  }

  return { delivered: true, hops, logs };
}

export default function PacketBuilderSandbox() {
  const [pkt, setPkt] = useState(PRESETS[0]);
  const [fault, setFault] = useState('none');
  const [runCount, setRunCount] = useState(1);

  const trace = useMemo(() => evaluatePacket(pkt, fault), [pkt, fault, runCount]);

  const toggleFlag = (fl) => {
    setPkt((prev) => ({
      ...prev,
      flags: prev.flags.includes(fl) ? prev.flags.filter((x) => x !== fl) : [...prev.flags, fl],
    }));
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17191C]">
      {/* Header + Presets */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <span className="rounded-full border border-[#D9F269]/40 bg-[#D9F269]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D9F269]">
            Interactive Sandbox
          </span>
          <h3 className="mt-1.5 text-base font-semibold text-[#F3F4F6] sm:text-lg">
            PacketBuilder Sandbox — Live Routing, ACL, QoS &amp; MTU Evaluator
          </h3>
          <p className="mt-0.5 text-xs text-[#8B919C]">
            Edit headers below and watch every router hop, firewall ACE, DSCP queue, and MTU boundary evaluate live.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setPkt({ ...p });
                setFault('none');
              }}
              className="rounded-full border border-white/[0.08] bg-[#1F2227] px-2.5 py-1 font-mono text-[10px] text-[#D1D5DB] transition hover:border-[#22D3EE]/50 hover:text-white"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header Editor Grid */}
      <div className="grid gap-3.5 border-b border-white/[0.06] bg-[#131518] p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <InputField label="Src IPv4" value={pkt.srcIp} onChange={(v) => setPkt({ ...pkt, srcIp: v })} />
        <InputField label="Dst IPv4" value={pkt.dstIp} onChange={(v) => setPkt({ ...pkt, dstIp: v })} />
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8B919C]">Protocol</label>
          <select
            value={pkt.protocol}
            onChange={(e) => setPkt({ ...pkt, protocol: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D0E10] px-3 py-2 font-mono text-xs text-[#F3F4F6] focus:border-[#D9F269] focus:outline-none"
          >
            <option>TCP</option>
            <option>UDP</option>
            <option>ICMP</option>
          </select>
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8B919C]">DSCP (QoS)</label>
          <select
            value={pkt.dscp}
            onChange={(e) => setPkt({ ...pkt, dscp: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D0E10] px-3 py-2 font-mono text-xs text-[#F3F4F6] focus:border-[#D9F269] focus:outline-none"
          >
            {DSCP_OPTIONS.map((d) => (
              <option key={d.id} value={d.id}>{d.id} ({d.val})</option>
            ))}
          </select>
        </div>

        <InputField
          label="Dst Port"
          type="number"
          value={pkt.dstPort}
          disabled={pkt.protocol === 'ICMP'}
          onChange={(v) => setPkt({ ...pkt, dstPort: Number(v) })}
        />
        <InputField label="TTL (1–64)" type="number" value={pkt.ttl} onChange={(v) => setPkt({ ...pkt, ttl: Math.max(1, Math.min(64, Number(v) || 1)) })} />
        <InputField label="Packet Size (B)" type="number" value={pkt.payloadSize} onChange={(v) => setPkt({ ...pkt, payloadSize: Math.max(64, Math.min(9000, Number(v) || 64)) })} />

        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8B919C]">DF &amp; TCP Flags</span>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setPkt({ ...pkt, df: !pkt.df })}
              className={`rounded border px-2 py-1 font-mono text-[10px] font-bold transition ${
                pkt.df ? 'border-[#FBBF24] bg-[#FBBF24]/18 text-[#FCD34D]' : 'border-white/10 bg-[#0D0E10] text-[#7A808A]'
              }`}
            >
              DF={pkt.df ? '1' : '0'}
            </button>
            {pkt.protocol === 'TCP' &&
              FLAGS.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => toggleFlag(fl)}
                  className={`rounded border px-2 py-1 font-mono text-[10px] font-bold transition ${
                    pkt.flags.includes(fl)
                      ? 'border-[#22D3EE] bg-[#22D3EE]/18 text-[#22D3EE]'
                      : 'border-white/10 bg-[#0D0E10] text-[#7A808A]'
                  }`}
                >
                  {fl}
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Hop-by-Hop Evaluation Results */}
      <div className="terminal-grid p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold ${
              trace.delivered
                ? 'border-[#34D399]/50 bg-[#34D399]/12 text-[#6EE7B7]'
                : 'border-[#F87171]/55 bg-[#F87171]/12 text-[#FCA5A5]'
            }`}
          >
            {trace.delivered ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {trace.delivered ? 'PACKET DELIVERED' : 'PACKET DROPPED'}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setPkt({ ...PRESETS[0] }); setFault('none'); }}
              className="hx-btn-ghost inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <button
              type="button"
              onClick={() => setRunCount((c) => c + 1)}
              className="hx-btn-lime inline-flex items-center gap-1.5 px-4 py-1.5 text-xs"
            >
              <Play className="h-3 w-3 fill-current" /> Trace Again
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {trace.hops.map((h) => (
            <div
              key={h.name}
              className="rounded-xl border bg-[#17191C] p-3.5"
              style={{ borderColor: h.color }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-[#F3F4F6]">{h.name}</span>
                {h.status === 'pass' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />
                )}
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#D1D5DB]">{h.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Reusable Fault Injector */}
      <FaultInjectorBar activeFault={fault} onChange={setFault} />

      {/* Live Trace Log */}
      <div className="border-t border-white/[0.06] bg-[#0B0C0F] px-4 py-3 sm:px-6">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#7A808A]">
          <Terminal className="h-3 w-3 text-[#34D399]" />
          Hop-by-Hop Evaluation Log
        </div>
        <div className="space-y-1 font-mono text-[11px]">
          {trace.logs.map((l, i) => (
            <div key={i} className="flex gap-2.5">
              <span className="text-[#4B5563]">[{l.t}]</span>
              <span className={l.tone === 'error' ? 'text-[#F87171]' : l.tone === 'warn' ? 'text-[#FBBF24]' : l.tone === 'crypto' ? 'text-[#A855F7]' : l.tone === 'ok' ? 'text-[#34D399]' : 'text-[#22D3EE]'}>
                {l.msg}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, type = 'text', disabled = false }) {
  return (
    <div>
      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8B919C]">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D0E10] px-3 py-2 font-mono text-xs text-[#F3F4F6] focus:border-[#D9F269] focus:outline-none disabled:opacity-40"
      />
    </div>
  );
}
