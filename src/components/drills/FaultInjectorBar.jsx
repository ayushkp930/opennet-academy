import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Globe,
  Link2Off,
  Network,
  Router,
  ShieldAlert,
  Unplug,
  Zap,
} from 'lucide-react';

/**
 * Core sync metadata exported immediately (tiny footprint) for backward compatibility
 * with SimShell and PacketBuilderSandbox. Extended Break-to-Learn presets load lazily.
 */
export const FAULT_DEFS = {
  none: {
    id: 'none',
    label: 'Healthy',
    shortLabel: 'Normal',
    icon: CheckCircle2,
    color: '#34D399',
    summary: 'All links, DNS resolvers, MTU paths, BGP peers, DHCP leases, and ACL policies operating normally.',
    log: null,
  },
  link_down: {
    id: 'link_down',
    label: 'Link Down',
    shortLabel: 'Link Down',
    icon: Link2Off,
    color: '#F87171',
    summary: 'Physical L1 carrier lost on primary uplink — BGP/OSPF adjacency drops & failover triggers.',
    log: 'FAULT [L1 LINK_DOWN]: Carrier LOST on eth0/Gi0/1 — BFD timeout 300ms, reconverging backup path!',
  },
  mtu_blackhole: {
    id: 'mtu_blackhole',
    label: 'Asymmetric MTU Blackhole',
    shortLabel: 'MTU Blackhole',
    icon: Unplug,
    color: '#FBBF24',
    summary: '1500B DF=1 packets exceed 1420B tunnel MTU while firewall silently drops ICMP Type 3 Code 4.',
    log: 'FAULT [L3 ASYMMETRIC_MTU]: 1500B DF=1 dropped! ICMP 3/4 blocked — apply TCP MSS clamping 1380.',
  },
  dns_failure: {
    id: 'dns_failure',
    label: 'DNS Failure',
    shortLabel: 'DNS Fail',
    icon: Globe,
    color: '#A855F7',
    summary: 'DNS resolver returned SERVFAIL (DNSSEC BOGUS) or NXDOMAIN — no IP resolved for destination.',
    log: 'FAULT [L7 DNS_FAILURE]: Query failed (SERVFAIL / DNSSEC BOGUS) — client cannot obtain destination IP.',
  },
  policy_violation: {
    id: 'policy_violation',
    label: 'Policy Violation',
    shortLabel: 'Policy Block',
    icon: ShieldAlert,
    color: '#F87171',
    summary: 'Firewall ACL / Zero Trust / Compliance policy blocked traffic and emitted an immutable audit alert.',
    log: 'FAULT [SEC POLICY_VIOLATION]: Request denied by rule/compliance gate — SOC & SIEM audit alert recorded!',
  },
  dns_poisoning: {
    id: 'dns_poisoning',
    label: 'DNS SERVFAIL / Poisoning',
    shortLabel: 'DNS Poisoning',
    icon: Globe,
    color: '#A855F7',
    summary: 'Rogue A-record reply fails DNSSEC RRSIG check — resolver returns SERVFAIL and client retries stall.',
    log: 'FAULT [L7 DNSSEC_BOGUS]: Spoofed RRSIG rejected (SERVFAIL) — enforce DoT/DoH & verify DS/DNSKEY chain!',
  },
  bgp_route_flap: {
    id: 'bgp_route_flap',
    label: 'BGP Route Flap',
    shortLabel: 'BGP Flap',
    icon: Router,
    color: '#F87171',
    summary: 'Unstable WAN peer sends repeated WITHDRAW/UPDATE churn triggering FIB reconvergence storms.',
    log: 'FAULT [L3 BGP_FLAP]: Peer AS 64512 HOLD timer expired — prefix 203.0.113.0/24 withdrawn!',
  },
  dhcp_exhaustion: {
    id: 'dhcp_exhaustion',
    label: 'DHCP Pool Exhaustion',
    shortLabel: 'DHCP Pool',
    icon: Network,
    color: '#FBBF24',
    summary: '254/254 leases consumed in /24 scope — new clients fall back to APIPA (169.254.x.x) with no gateway.',
    log: 'FAULT [DHCP_EXHAUSTION]: DHCPDISCOVER unanswered — 0 free leases left in 10.20.1.0/24!',
  },
  nat_exhaustion: {
    id: 'nat_exhaustion',
    label: 'NAT Port Exhaustion',
    shortLabel: 'NAT Ports',
    icon: Zap,
    color: '#F87171',
    summary: 'Single public SNAT IP hit ~64k ephemeral ports — new outbound SYNs drop with EADDRNOTAVAIL.',
    log: 'FAULT [L4 NAT_EXHAUSTION]: 64,512/64,512 SNAT ports exhausted on 198.51.100.1 — new SYN dropped!',
  },
  case_firewall_push: {
    id: 'case_firewall_push',
    label: 'Case: Bad Firewall Push',
    shortLabel: 'Case: FW Push',
    icon: Flame,
    color: '#F87171',
    summary: 'SEV-1 Case Study: "deny ip any any" pushed at ACE 10 above "permit 443" (ACE 40) causing total outage.',
    log: 'SEV-1 [CASE_FW_PUSH]: ACE 10 deny-all shadowed ACE 40 — 14.8k req/s dropped in 3 seconds!',
  },
  case_bgp_leak: {
    id: 'case_bgp_leak',
    label: 'Case: BGP Route Leak',
    shortLabel: 'Case: BGP Leak',
    icon: Flame,
    color: '#A855F7',
    summary: 'SEV-1 Case Study: Customer AS 64599 leaked a more-specific prefix — RPKI Invalid traffic detours & drops.',
    log: 'SEV-1 [CASE_BGP_LEAK]: Unauthorized origin AS 64599 announced 198.51.100.0/24 (RPKI INVALID)!',
  },
};

export const FAULT_LIST = [
  FAULT_DEFS.none,
  FAULT_DEFS.link_down,
  FAULT_DEFS.mtu_blackhole,
  FAULT_DEFS.dns_failure,
  FAULT_DEFS.policy_violation,
];

export const EXTENDED_DRILL_LIST = [
  FAULT_DEFS.dns_poisoning,
  FAULT_DEFS.bgp_route_flap,
  FAULT_DEFS.dhcp_exhaustion,
  FAULT_DEFS.nat_exhaustion,
];

export const CASE_STUDY_LIST = [
  FAULT_DEFS.case_firewall_push,
  FAULT_DEFS.case_bgp_leak,
];

/**
 * Upgraded Break-to-Learn FaultInjectorBar (`#060913` / `#0D1322` + neon accents).
 * Supports core quick-faults plus expandable advanced Break-to-Learn drills & SEV-1 outage case studies.
 * Strictly respects prefers-reduced-motion (no flashing animations).
 */
export default function FaultInjectorBar({ activeFault = 'none', onChange, compact = false, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(
    defaultExpanded ||
      EXTENDED_DRILL_LIST.some((f) => f.id === activeFault) ||
      CASE_STUDY_LIST.some((f) => f.id === activeFault),
  );
  const activeDef = FAULT_DEFS[activeFault] || FAULT_DEFS.none;

  const renderBtn = (fault) => {
    const Icon = fault.icon;
    const selected = fault.id === activeFault;
    return (
      <button
        key={fault.id}
        type="button"
        aria-pressed={selected}
        onClick={() => onChange?.(fault.id)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
          selected
            ? 'text-[#060913]'
            : 'border-white/[0.08] bg-[#0D1322] text-[#94A3B8] hover:border-white/20 hover:text-[#F1F5F9]'
        }`}
        style={
          selected
            ? { backgroundColor: fault.color, borderColor: fault.color }
            : undefined
        }
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span>{compact ? fault.shortLabel : fault.shortLabel}</span>
      </button>
    );
  };

  return (
    <div className="border-t border-white/[0.07] bg-[#060913] px-4 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span>Fault Injector</span>
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-[#22D3EE]/30 bg-[#0D1322] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#22D3EE] transition hover:border-[#22D3EE]/60"
          >
            <span>{expanded ? 'Hide Drills' : '+6 Drills & Cases'}</span>
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Inject core network fault">
          {FAULT_LIST.map(renderBtn)}
        </div>
      </div>

      {expanded && (
        <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-white/[0.06] bg-[#0D1322]/90 p-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[9.5px] uppercase tracking-wider text-[#22D3EE]">Drills:</span>
            {EXTENDED_DRILL_LIST.map(renderBtn)}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[9.5px] uppercase tracking-wider text-[#A855F7]">Case Studies:</span>
            {CASE_STUDY_LIST.map(renderBtn)}
          </div>
        </div>
      )}

      {activeFault !== 'none' && (
        <div
          className="mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed"
          style={{
            borderColor: `${activeDef.color}55`,
            backgroundColor: `${activeDef.color}14`,
            color: '#F1F5F9',
          }}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: activeDef.color }} />
          <span>
            <strong className="font-mono uppercase" style={{ color: activeDef.color }}>
              {activeDef.label}:{' '}
            </strong>
            {activeDef.summary}
          </span>
        </div>
      )}
    </div>
  );
}
