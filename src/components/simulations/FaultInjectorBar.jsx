import { AlertTriangle, Globe, Link2Off, ShieldAlert, Unplug, CheckCircle2 } from 'lucide-react';

export const FAULT_DEFS = {
  none: {
    id: 'none',
    label: 'Healthy',
    shortLabel: 'Normal',
    icon: CheckCircle2,
    color: '#34D399',
    summary: 'All links, DNS resolvers, MTU paths, and security policies operating normally.',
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
    label: 'MTU Blackhole',
    shortLabel: 'MTU Blackhole',
    icon: Unplug,
    color: '#FBBF24',
    summary: '1500B DF=1 packets exceed 1420B tunnel MTU while firewall silently drops ICMP Type 3 Code 4.',
    log: 'FAULT [L3 PMTUD_BLACKHOLE]: 1500B DF=1 dropped! ICMP 3/4 blocked — apply TCP MSS clamping 1380.',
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
};

export const FAULT_LIST = Object.values(FAULT_DEFS);

/**
 * Reusable FaultInjectorBar for all Visual Lab simulations and PacketBuilderSandbox.
 * Strictly respects prefers-reduced-motion (no flashing animations when reduced motion is set).
 */
export default function FaultInjectorBar({ activeFault = 'none', onChange, compact = false }) {
  const activeDef = FAULT_DEFS[activeFault] || FAULT_DEFS.none;

  return (
    <div className="border-t border-white/[0.06] bg-[#101216] px-4 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
          <AlertTriangle className="h-3.5 w-3.5 text-[#FBBF24]" />
          <span>Fault Injector</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Inject network fault">
          {FAULT_LIST.map((fault) => {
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
                    : 'border-white/[0.08] bg-[#1F2227] text-[#9CA3AF] hover:border-white/20 hover:text-[#F3F4F6]'
                }`}
                style={
                  selected
                    ? {
                        backgroundColor: fault.color,
                        borderColor: fault.color,
                      }
                    : undefined
                }
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{compact ? fault.shortLabel : fault.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeFault !== 'none' && (
        <div
          className="mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed"
          style={{
            borderColor: `${activeDef.color}55`,
            backgroundColor: `${activeDef.color}14`,
            color: '#F3F4F6',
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
