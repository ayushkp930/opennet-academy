import { Activity, AlertTriangle, Gauge, Server } from 'lucide-react';

const SCALE_LABELS = [
  { max: 25, label: 'Single Host', short: 'Host' },
  { max: 50, label: 'Rack / Subnet', short: 'Subnet' },
  { max: 75, label: 'AZ / Core', short: 'AZ' },
  { max: 100, label: 'Multi-Region / Global', short: 'Global' },
];

export function computeBlastMetrics(drill, loadPct = 40, recovered = false) {
  const clamped = Math.max(10, Math.min(100, Number(loadPct) || 40));
  const scaleMeta = SCALE_LABELS.find((s) => clamped <= s.max) || SCALE_LABELS[3];
  const affectedHops = recovered ? 0 : Math.max(1, Math.min(4, Math.ceil((clamped / 100) * 4)));
  const services = drill?.downstreamServices || ['Edge VIP', 'Auth API', 'DB Pool', 'DNS Cache', 'SIEM Pipeline'];
  const impactedCount = recovered ? 0 : Math.max(1, Math.min(services.length, Math.ceil((clamped / 100) * services.length)));
  const impactedServices = services.slice(0, impactedCount);

  const baseLat = drill?.baseLatencyMs || 35;
  const baseErr = drill?.baseErrorPct || 40;
  const latencyMs = recovered ? baseLat : Math.round(baseLat * (1 + (clamped / 100) * 8.5));
  const errorPct = recovered ? 0 : Math.min(99, Math.round(baseErr * (0.35 + (clamped / 100) * 0.95)));

  const color = recovered
    ? '#34D399'
    : errorPct >= 65
      ? '#F87171'
      : errorPct >= 30
        ? '#FBBF24'
        : '#22D3EE';

  return {
    loadPct: clamped,
    scaleLabel: scaleMeta.label,
    affectedHops,
    impactedServices,
    latencyMs,
    errorPct,
    color,
  };
}

/**
 * Interactive BlastRadiusSlider inside Break-to-Learn drills (`#060913` / `#0D1322`).
 * Live-updates affected hops, downstream services, latency spikes, and error rates.
 */
export default function BlastRadiusSlider({ drill, loadPct = 40, onChange, recovered = false }) {
  const m = computeBlastMetrics(drill, loadPct, recovered);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D1322] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#22D3EE]">
          <Gauge className="h-3.5 w-3.5" />
          <span>Blast Radius &amp; Traffic Load</span>
        </div>
        <span
          className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tabular-nums"
          style={{ color: m.color, borderColor: `${m.color}55`, backgroundColor: `${m.color}16` }}
        >
          {recovered ? 'CONTAINED (0% impact)' : `${m.loadPct}% Load · ${m.scaleLabel}`}
        </span>
      </div>

      {/* Slider */}
      <div className="space-y-1">
        <input
          type="range"
          min={10}
          max={100}
          step={10}
          value={loadPct}
          aria-label="Adjust incident blast radius and traffic load"
          onChange={(e) => onChange?.(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#060913]"
          style={{ accentColor: m.color }}
        />
        <div className="flex justify-between font-mono text-[9.5px] text-[#64748B]">
          <span>10% Host</span>
          <span>40% Subnet</span>
          <span>70% AZ / Core</span>
          <span>100% Global</span>
        </div>
      </div>

      {/* Live Impact Metrics Grid */}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div className="rounded-lg border border-white/[0.06] bg-[#060913] px-3 py-2">
          <div className="flex items-center gap-1 font-mono text-[9.5px] text-[#94A3B8]">
            <Activity className="h-3 w-3 text-[#22D3EE]" /> Affected Hops
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums" style={{ color: m.color }}>
            {m.affectedHops} / 4
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.06] bg-[#060913] px-3 py-2">
          <div className="flex items-center gap-1 font-mono text-[9.5px] text-[#94A3B8]">
            <Server className="h-3 w-3 text-[#A855F7]" /> Services Hit
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums" style={{ color: m.color }}>
            {m.impactedServices.length} / {(drill?.downstreamServices || []).length || 5}
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.06] bg-[#060913] px-3 py-2">
          <div className="font-mono text-[9.5px] text-[#94A3B8]">Latency (p99)</div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums" style={{ color: m.color }}>
            {m.latencyMs}ms
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.06] bg-[#060913] px-3 py-2">
          <div className="flex items-center gap-1 font-mono text-[9.5px] text-[#94A3B8]">
            <AlertTriangle className="h-3 w-3" style={{ color: m.color }} /> Error Rate
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold tabular-nums" style={{ color: m.color }}>
            {m.errorPct}%
          </div>
        </div>
      </div>

      {/* Downstream Services Chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
        <span className="text-[#64748B]">Downstream:</span>
        {(drill?.downstreamServices || []).map((svc) => {
          const hit = !recovered && m.impactedServices.includes(svc);
          return (
            <span
              key={svc}
              className="rounded-full border px-2 py-0.5 transition"
              style={{
                color: recovered ? '#34D399' : hit ? m.color : '#64748B',
                borderColor: recovered ? '#34D39944' : hit ? `${m.color}55` : 'rgba(255,255,255,0.06)',
                backgroundColor: recovered ? '#34D39912' : hit ? `${m.color}14` : '#060913',
              }}
            >
              {recovered ? `✓ ${svc}` : hit ? `⚠ ${svc}` : svc}
            </span>
          );
        })}
      </div>
    </div>
  );
}
