import { useState } from 'react';
import {
  Activity,
  Award,
  CreditCard,
  Globe,
  Layers,
  RefreshCw,
  Scale,
  Shield,
  ShieldCheck,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import PacketBuilderSandbox from './PacketBuilderSandbox.jsx';
import OsiSim from './OsiSim.jsx';
import TcpIpSim from './TcpIpSim.jsx';
import PciDssSim from './PciDssSim.jsx';
import GdprSim from './GdprSim.jsx';
import HipaaSim from './HipaaSim.jsx';
import Iso27001Sim from './Iso27001Sim.jsx';
import Soc2Sim from './Soc2Sim.jsx';
import NistCsfSim from './NistCsfSim.jsx';
import DpdpSim from './DpdpSim.jsx';

const SIMS = [
  { id: 'builder', title: 'Packet Builder', badge: 'Sandbox', subtitle: 'Edit IPs, ports, DSCP, TTL & flags; trace live hops & ACLs.', color: '#D9F269', icon: Wrench, Component: PacketBuilderSandbox },
  { id: 'osi', title: 'OSI Model', badge: '7 Layers', subtitle: 'L7→L1 header wrap, wire transit & L1→L7 strip + FCS test.', color: '#22D3EE', icon: Layers, Component: OsiSim },
  { id: 'tcpip', title: 'TCP/IP Model', badge: '4 Layers', subtitle: 'OSI mapping + TCP 3-way handshake vs UDP loss toggle.', color: '#22D3EE', icon: Activity, Component: TcpIpSim },
  { id: 'pcidss', title: 'PCI-DSS v4.0', badge: 'Payments', subtitle: 'PAN → TOK_9X8A vault flow, TLS 1.3 & violation alert.', color: '#A855F7', icon: CreditCard, Component: PciDssSim },
  { id: 'gdpr', title: 'GDPR', badge: 'EU Privacy', subtitle: 'Consent, Right to Erasure & 72h breach notification timer.', color: '#34D399', icon: Globe, Component: GdprSim },
  { id: 'hipaa', title: 'HIPAA', badge: 'Healthcare', subtitle: 'MFA + RBAC gate, ePHI vault & immutable SIEM audit.', color: '#34D399', icon: Stethoscope, Component: HipaaSim },
  { id: 'iso27001', title: 'ISO/IEC 27001', badge: 'PDCA / ISMS', subtitle: 'Circular PDCA state machine & Annex A risk reduction.', color: '#FBBF24', icon: RefreshCw, Component: Iso27001Sim },
  { id: 'soc2', title: 'SOC 2 Type II', badge: 'Trust TSC', subtitle: '5 Trust Services Criteria evidence & offboarding exception.', color: '#34D399', icon: Award, Component: Soc2Sim },
  { id: 'nistcsf', title: 'NIST CSF 2.0', badge: '6 Functions', subtitle: 'Govern → Identify → Protect → Detect → Respond → Recover.', color: '#22D3EE', icon: Shield, Component: NistCsfSim },
  { id: 'dpdp', title: 'India DPDP Act', badge: 'DPDP 2023', subtitle: 'Itemized consent, Consent Manager erasure & DPB breach notice.', color: '#A855F7', icon: Scale, Component: DpdpSim },
];

export default function VisualLab({ initialSim = 'builder' }) {
  const [activeId, setActiveId] = useState(
    SIMS.some((s) => s.id === initialSim) ? initialSim : 'builder',
  );
  const current = SIMS.find((s) => s.id === activeId) || SIMS[0];
  const ActiveComponent = current.Component;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#17191C] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#22D3EE]/12 text-[#22D3EE]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#F3F4F6] sm:text-[15px]">
              Visual Lab: Packet Builder, Models &amp; Compliance Simulators (10 Live Tools)
            </h2>
            <p className="text-[11.5px] text-[#7A808A]">
              All simulators include the FaultInjectorBar (Link Down, MTU Blackhole, DNS Fail, Policy Block)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#8B919C]">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#22D3EE]" />Packets/OSI</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#34D399]" />Compliant</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#A855F7]" />Crypto/DPDP</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#F87171]" />Violation</span>
        </div>
      </div>

      {/* 10 Click-to-Run Cards */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {SIMS.map((sim) => {
          const Icon = sim.icon;
          const active = sim.id === activeId;
          return (
            <button
              key={sim.id}
              type="button"
              onClick={() => setActiveId(sim.id)}
              aria-pressed={active}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                active ? 'bg-[#1F2227]' : 'border-white/[0.07] bg-[#17191C] hover:border-white/20 hover:bg-[#1B1E22]'
              }`}
              style={active ? { borderColor: sim.color, boxShadow: `0 0 18px -6px ${sim.color}80` } : undefined}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-4 w-4 shrink-0" style={{ color: active ? sim.color : '#7A808A' }} />
                  <span className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold" style={{ color: sim.color, backgroundColor: `${sim.color}16` }}>
                    {sim.badge}
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-[#F3F4F6] sm:text-sm">{sim.title}</div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#8B919C] line-clamp-2">{sim.subtitle}</p>
              </div>
              {active && <div className="mt-2 font-mono text-[9.5px] font-semibold" style={{ color: sim.color }}>● Active</div>}
            </button>
          );
        })}
      </div>

      <ActiveComponent key={current.id} />
    </div>
  );
}
