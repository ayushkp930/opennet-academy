import { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  CreditCard,
  Globe,
  Layers,
  RefreshCw,
  Scale,
  Shield,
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
  { id: 'builder', title: 'Packet Builder', color: '#D9F269', icon: Wrench, Component: PacketBuilderSandbox },
  { id: 'osi', title: 'OSI Model', color: '#22D3EE', icon: Layers, Component: OsiSim },
  { id: 'tcpip', title: 'TCP/IP', color: '#22D3EE', icon: Activity, Component: TcpIpSim },
  { id: 'pcidss', title: 'PCI-DSS v4.0', color: '#A855F7', icon: CreditCard, Component: PciDssSim },
  { id: 'gdpr', title: 'GDPR', color: '#34D399', icon: Globe, Component: GdprSim },
  { id: 'hipaa', title: 'HIPAA', color: '#34D399', icon: Stethoscope, Component: HipaaSim },
  { id: 'iso27001', title: 'ISO 27001', color: '#FBBF24', icon: RefreshCw, Component: Iso27001Sim },
  { id: 'soc2', title: 'SOC 2', color: '#34D399', icon: Award, Component: Soc2Sim },
  { id: 'nistcsf', title: 'NIST CSF 2.0', color: '#22D3EE', icon: Shield, Component: NistCsfSim },
  { id: 'dpdp', title: 'India DPDP', color: '#A855F7', icon: Scale, Component: DpdpSim },
];

/**
 * Full-focus Visual Lab: NO 10-card wall above the canvas!
 * Simulator selection lives in the Left Sidebar (desktop) and this sleek
 * single-row scrollable switcher pill bar (mobile + quick switching).
 */
export default function VisualLab({ initialSim = 'builder', onSelectSim }) {
  const [activeId, setActiveId] = useState(
    SIMS.some((s) => s.id === initialSim) ? initialSim : 'builder',
  );

  useEffect(() => {
    if (SIMS.some((s) => s.id === initialSim)) {
      setActiveId(initialSim);
    }
  }, [initialSim]);

  const select = (id) => {
    setActiveId(id);
    onSelectSim?.(id);
  };

  const current = SIMS.find((s) => s.id === activeId) || SIMS[0];
  const ActiveComponent = current.Component;

  return (
    <div className="space-y-4">
      {/* Compact single-row scrollable pill switcher (eliminates stacked 10-card wall) */}
      <div
        role="tablist"
        aria-label="Visual Lab simulator switcher"
        className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-400/15 bg-[#0E172A]/85 p-1.5 backdrop-blur-md"
      >
        {SIMS.map((sim) => {
          const Icon = sim.icon;
          const active = sim.id === activeId;
          return (
            <button
              key={sim.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => select(sim.id)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-[#070D19] text-white'
                  : 'border-transparent text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F1F5F9]'
              }`}
              style={active ? { borderColor: sim.color, color: sim.color } : undefined}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{sim.title}</span>
            </button>
          );
        })}
      </div>

      {/* Full-focus active interactive canvas immediately above the fold */}
      <ActiveComponent key={current.id} />
    </div>
  );
}
