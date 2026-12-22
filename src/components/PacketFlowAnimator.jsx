import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  GitCompareArrows,
  Info,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Terminal,
  XCircle,
} from 'lucide-react';
import { PACKET_FLOW_PRESETS } from '../data/packetFlows.js';

const SPEEDS = [0.5, 1, 2];

const LEGEND = [
  { label: 'TCP/HTTP/QUIC', color: '#22D3EE' },
  { label: 'GossipSub/PQC', color: '#7C6CF6' },
  { label: 'ACK/Verified', color: '#22C55E' },
  { label: 'Drop/Warning', color: '#F59E0B' },
];

/**
 * Haulix-styled live PacketFlow telemetry panel:
 * - Matte `#17191C` card + recessed `#111316` grid stage
 * - Lime `#D9F269` Play pill matching Haulix primary CTA
 * - Responsive mobile 2x2 card track (`360px–639px`, zero clipping around CID=0x8f3a)
 * - Spacious SVG (`sm+`) with clamped packet pill safely above node boxes
 */
export default function PacketFlowAnimator({ presetId = 'osi-encapsulation', showSelector = true }) {
  const [selected, setSelected] = useState(presetId);
  const [viewMode, setViewMode] = useState('single'); // 'single' | 'compare'
  const [drillsModule, setDrillsModule] = useState(null);
  const [faultId, setFaultId] = useState('mtu_blackhole');
  const [laneStep, setLaneStep] = useState(0);
  const preset = PACKET_FLOW_PRESETS[selected] || PACKET_FLOW_PRESETS['osi-encapsulation'];

  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [progress, setProgress] = useState(prefersReduced ? 1 : 0);
  const [playing, setPlaying] = useState(!prefersReduced);
  const [speed, setSpeed] = useState(1);
  const [inspectOpen, setInspectOpen] = useState(true);
  const lastRef = useRef(null);

  useEffect(() => {
    setSelected(presetId);
  }, [presetId]);

  useEffect(() => {
    if (viewMode !== 'compare' || drillsModule) return undefined;
    let alive = true;
    import('../data/drills/faultPresets.js').then((mod) => {
      if (alive) setDrillsModule(mod);
    });
    return () => {
      alive = false;
    };
  }, [viewMode, drillsModule]);

  useEffect(() => {
    setLaneStep(0);
  }, [faultId, viewMode]);

  useEffect(() => {
    if (viewMode !== 'compare' || !playing || prefersReduced) return undefined;
    const t = window.setInterval(() => {
      setLaneStep((c) => (c + 1) % 4);
    }, Math.max(600, Math.round(1700 / speed)));
    return () => window.clearInterval(t);
  }, [viewMode, playing, speed, prefersReduced]);

  useEffect(() => {
    setStepIdx(0);
    setProgress(prefersReduced ? 1 : 0);
    lastRef.current = null;
  }, [selected, prefersReduced]);

  useEffect(() => {
    if (viewMode !== 'single' || !playing || prefersReduced) return undefined;
    let raf = 0;
    const tick = (now) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = Math.min(100, now - lastRef.current);
      lastRef.current = now;
      setProgress((prev) => {
        const next = prev + (dt * speed) / 2400;
        if (next >= 1) {
          setStepIdx((cur) => (cur + 1) % preset.steps.length);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    lastRef.current = null;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, playing, speed, preset.steps.length, prefersReduced]);

  const step = preset.steps[stepIdx] || preset.steps[0];
  const fromNode = preset.nodes[step.from] || preset.nodes[0];
  const toNode = preset.nodes[step.to] || preset.nodes[0];
  const eased =
    step.from === step.to
      ? 0.5
      : progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

  const mapX = (origX) => Math.round(88 + ((origX - 76) / (592 - 76)) * (632 - 88));
  const rawPx = mapX(fromNode.x) + (mapX(toNode.x) - mapX(fromNode.x)) * (prefersReduced ? 0.5 : eased);
  const pillX = Math.max(88, Math.min(632, rawPx));
  const dotX = step.from === step.to ? mapX(fromNode.x) : rawPx;
  const dir = toNode.x >= fromNode.x ? 1 : -1;

  return (
    <div className="hx-card w-full overflow-hidden rounded-2xl">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`h-2 w-2 rounded-full ${playing ? 'bg-[#22C55E] animate-pulse' : 'bg-[#7A808A]'}`} />
            <span className="font-semibold text-[#F3F4F6]">Live PacketFlow</span>
            <span className="rounded-full bg-[#24282E] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#D1D5DB] tabular-nums">
              {stepIdx + 1}/{preset.steps.length}
            </span>
          </div>
          <h3 className="mt-1 truncate text-sm font-medium text-[#F3F4F6] sm:text-[15px]">{preset.title}</h3>
          <p className="mt-0.5 text-xs text-[#7A808A]">{preset.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-white/[0.08] bg-[#060913] p-0.5 text-[10.5px]">
            <button
              type="button"
              aria-pressed={viewMode === 'single'}
              onClick={() => setViewMode('single')}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                viewMode === 'single' ? 'bg-white text-[#060913]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Single
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'compare'}
              onClick={() => setViewMode('compare')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                viewMode === 'compare' ? 'bg-[#22D3EE] text-[#060913]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <GitCompareArrows className="h-3 w-3" />
              Baseline vs Fault
            </button>
          </div>

          {viewMode === 'single' && showSelector && (
            <select
              aria-label="Select packet flow preset"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="w-full shrink-0 rounded-full border border-white/[0.08] bg-[#1F2227] px-3.5 py-2 font-mono text-[11px] text-[#E5E7EB] focus:border-[#D9F269] focus:outline-none sm:w-auto sm:max-w-[210px]"
            >
              {Object.values(PACKET_FLOW_PRESETS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {viewMode === 'compare' ? (
        <DualLaneComparison
          drillsModule={drillsModule}
          faultId={faultId}
          onChangeFault={setFaultId}
          laneStep={laneStep}
          onSetLaneStep={setLaneStep}
          playing={playing}
          setPlaying={setPlaying}
          speed={speed}
          setSpeed={setSpeed}
          prefersReduced={prefersReduced}
        />
      ) : (
        <>

      {/* MOBILE STAGE (360px–639px) */}
      <div className="terminal-grid space-y-3 p-4 sm:hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-[#17191C] px-3 py-2.5"
          style={{ borderColor: `${step.color}55` }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase" style={{ color: step.color }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: step.color }} />
              {step.label}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[#F3F4F6]">
              <span>{fromNode.label}</span>
              <ArrowRight className="h-3 w-3 shrink-0 text-[#7A808A]" />
              <span>{step.from === step.to ? 'Local' : toNode.label}</span>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border bg-[#111316] px-2.5 py-1 font-mono text-[10px] font-bold"
            style={{ color: step.color, borderColor: `${step.color}55` }}
          >
            {step.pdu}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {preset.nodes.map((n, i) => {
            const isFrom = i === step.from;
            const isTo = i === step.to;
            const active = isFrom || isTo;
            return (
              <div
                key={n.label}
                className="rounded-xl border px-3 py-2.5"
                style={{
                  backgroundColor: active ? '#1F2227' : '#14161A',
                  borderColor: active ? `${n.color}70` : 'rgba(255,255,255,0.06)',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-[#F3F4F6]">{n.label}</span>
                  {active && (
                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#F3F4F6]">
                      {isFrom && isTo ? 'LOCAL' : isFrom ? 'TX' : 'RX'}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-[#8B919C]">{n.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24282E]">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{ width: `${Math.round((prefersReduced ? 1 : progress) * 100)}%`, backgroundColor: step.color }}
          />
        </div>
      </div>

      {/* DESKTOP STAGE (`sm+`) */}
      <div className="terminal-grid hidden px-4 pt-4 pb-2 sm:block sm:px-5">
        <svg viewBox="0 0 720 192" className="block h-auto w-full" role="img" aria-label={preset.title}>
          <defs>
            <filter id="hx-pkt-glow" x="-45%" y="-45%" width="190%" height="190%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <line x1="88" y1="60" x2="632" y2="60" stroke="#26292E" strokeWidth="2" />
          {step.from !== step.to && (
            <line
              x1={mapX(fromNode.x)}
              y1="60"
              x2={mapX(toNode.x)}
              y2="60"
              stroke={step.color}
              strokeWidth="2.4"
              strokeDasharray="6 4"
            />
          )}

          {preset.nodes.map((n, i) => {
            const nx = mapX(n.x);
            const active = i === step.from || i === step.to;
            return (
              <line
                key={`drop-${n.label}`}
                x1={nx}
                y1="60"
                x2={nx}
                y2="92"
                stroke={active ? n.color : '#2E3238'}
                strokeWidth={active ? 2 : 1.2}
              />
            );
          })}

          {step.from !== step.to && (
            <polygon
              points={dir === 1 ? `${dotX + 14},60 ${dotX + 6},55 ${dotX + 6},65` : `${dotX - 14},60 ${dotX - 6},55 ${dotX - 6},65`}
              fill={step.color}
            />
          )}

          <g
            onClick={() => setInspectOpen((v) => !v)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setInspectOpen((v) => !v);
              }
            }}
            style={{ cursor: 'pointer' }}
            aria-label="Toggle packet header tooltip"
          >
            <rect
              x={pillX - 78}
              y="16"
              width="156"
              height="26"
              rx="13"
              fill="#17191C"
              stroke={step.color}
              strokeWidth="1.5"
              filter="url(#hx-pkt-glow)"
            />
            <text
              x={pillX}
              y="33"
              textAnchor="middle"
              fill={step.color}
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {step.pdu.slice(0, 22)}
            </text>
            <circle cx={dotX} cy="60" r="5.5" fill={step.color} filter="url(#hx-pkt-glow)" />
          </g>

          {preset.nodes.map((n, i) => {
            const nx = mapX(n.x);
            const active = i === step.from || i === step.to;
            return (
              <g key={n.label}>
                <rect
                  x={nx - 62}
                  y="92"
                  width="124"
                  height="60"
                  rx="12"
                  fill={active ? '#1F2227' : '#17191C'}
                  stroke={active ? n.color : 'rgba(255,255,255,0.08)'}
                  strokeWidth={active ? 1.6 : 1}
                />
                <text x={nx} y="117" textAnchor="middle" fill="#F3F4F6" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                  {n.label}
                </text>
                <text x={nx} y="136" textAnchor="middle" fill="#8B919C" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {n.sub}
                </text>
              </g>
            );
          })}

          <text x="360" y="177" textAnchor="middle" fill="#7A808A" fontSize="10" fontFamily="JetBrains Mono, monospace">
            {fromNode.label} {step.from === step.to ? '(Local)' : `→ ${toNode.label}`} · {step.label.toUpperCase()}
          </text>
        </svg>
      </div>

      {/* Footer: Legend + Inspector + Controls */}
      <div className="space-y-3 border-t border-white/[0.06] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] text-[#8B919C]">
          {LEGEND.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>

        <div className="hx-well rounded-xl p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs leading-relaxed text-[#D1D5DB] sm:text-[12.5px]">{step.info}</p>
            <button
              type="button"
              onClick={() => setInspectOpen((v) => !v)}
              className="hx-btn-ghost inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px]"
            >
              <Info className="h-3 w-3 text-[#D9F269]" />
              {inspectOpen ? 'Hide' : 'Headers'}
            </button>
          </div>
          {inspectOpen && step.headers && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2">
              {Object.entries(step.headers).map(([k, v]) => (
                <span key={k} className="max-w-full break-all rounded-md border border-white/[0.07] bg-[#1F2227] px-2 py-0.5 font-mono text-[10px]">
                  <span className="text-[#8B919C]">{k}: </span>
                  <span className="font-semibold text-[#F3F4F6]">{v}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-label="Step back"
              onClick={() => {
                setPlaying(false);
                setProgress(prefersReduced ? 1 : 0.5);
                setStepIdx((c) => (c - 1 + preset.steps.length) % preset.steps.length);
              }}
              className="hx-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-full"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={prefersReduced}
              onClick={() => setPlaying((p) => !p)}
              className="hx-btn-lime inline-flex h-8 items-center gap-1.5 px-3.5 text-xs"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              aria-label="Step next"
              onClick={() => {
                setPlaying(false);
                setProgress(prefersReduced ? 1 : 0.5);
                setStepIdx((c) => (c + 1) % preset.steps.length);
              }}
              className="hx-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-full"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                setProgress(prefersReduced ? 1 : 0);
                if (!prefersReduced) setPlaying(true);
              }}
              className="hx-btn-ghost inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              Replay
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#1F2227] p-0.5">
            <Gauge className="ml-2 h-3 w-3 text-[#7A808A]" />
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                  speed === sp ? 'bg-white text-[#0D0E10]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}

function DualLaneComparison({
  drillsModule,
  faultId,
  onChangeFault,
  laneStep,
  onSetLaneStep,
  playing,
  setPlaying,
  speed,
  setSpeed,
  prefersReduced,
}) {
  if (!drillsModule) {
    return (
      <div className="flex min-h-[220px] items-center justify-center bg-[#060913] p-8 font-mono text-xs text-[#94A3B8]">
        Loading Break-to-Learn fault presets…
      </div>
    );
  }

  const drill = drillsModule.FAULT_DRILLS[faultId] || drillsModule.FAULT_DRILLS.mtu_blackhole;
  const activeCount = prefersReduced ? 4 : laneStep + 1;
  const hopColor = (status) =>
    status === 'pass' ? '#34D399' : status === 'retry' ? '#FBBF24' : status === 'warn' ? '#FBBF24' : '#F87171';

  return (
    <div className="bg-[#060913]">
      {/* Fault Scenario Picker */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0D1322] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {drillsModule.DUAL_LANE_DRILL_IDS.map((id) => {
            const d = drillsModule.FAULT_DRILLS[id];
            const active = id === faultId;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFault(id)}
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                  active
                    ? 'text-[#060913]'
                    : 'border-white/[0.08] bg-[#060913] text-[#94A3B8] hover:border-white/20 hover:text-white'
                }`}
                style={active ? { backgroundColor: d.color, borderColor: d.color } : undefined}
              >
                {d.shortLabel}
              </button>
            );
          })}
        </div>
        <span className="rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/12 px-2.5 py-0.5 font-mono text-[9.5px] font-bold text-[#FBBF24]">
          {drill.severity} · {drill.category}
        </span>
      </div>

      {/* Live BGP Flap Telemetry Banner inside Dual-Lane Comparison */}
      {drill.id === 'bgp_route_flap' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F87171]/25 bg-[#1B0F14]/80 px-4 py-2.5 font-mono text-[10.5px] sm:px-5">
          <div className="flex flex-wrap items-center gap-3 text-[#FCA5A5]">
            <span>Baseline Churn: <strong className="text-[#34D399]">0/min · CPU 14%</strong></span>
            <span>Fault Churn: <strong className="text-[#F87171]">18 flaps/min · CPU 86%</strong></span>
          </div>
          <Link
            to="/tracer?topo=bgp-flap"
            className="inline-flex items-center gap-1 font-semibold text-[#22D3EE] hover:underline"
          >
            Open Interactive BGP Multi-AS Tracer <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      {/* Synchronized Dual Lanes */}
      <div className="terminal-grid space-y-4 p-4 sm:p-5">
        {/* Lane A: Baseline */}
        <div className="space-y-2">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#34D399]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Lane A · Baseline (Healthy)
            </span>
            <span className="text-[#94A3B8]">Synced Hop {activeCount}/4</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {drill.baselineHops.map((h, i) => {
              const reached = i < activeCount;
              const isCurr = !prefersReduced && i === laneStep;
              return (
                <div
                  key={`b-${h.node}-${i}`}
                  className="rounded-xl border bg-[#0D1322] p-3 transition"
                  style={{
                    borderColor: isCurr ? '#22D3EE' : reached ? '#34D39966' : 'rgba(255,255,255,0.06)',
                    opacity: reached ? 1 : 0.45,
                  }}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-[#F1F5F9]">{h.node}</span>
                    <span className="text-[#34D399] tabular-nums">+{h.tMs}ms · TTL {h.ttl}</span>
                  </div>
                  <div className="mt-1 inline-flex rounded bg-[#34D399]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#34D399]">
                    {h.pdu}
                  </div>
                  <p className="mt-1 text-[10.5px] leading-snug text-[#94A3B8]">{h.detail}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lane B: Injected Fault */}
        <div className="space-y-2">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#F87171]">
              <XCircle className="h-3.5 w-3.5" /> Lane B · Injected Fault ({drill.shortLabel})
            </span>
            <span className="text-[#FBBF24]">Drops / TTL=0 / Retransmits</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {drill.faultHops.map((h, i) => {
              const reached = i < activeCount;
              const isCurr = !prefersReduced && i === laneStep;
              const col = hopColor(h.status);
              return (
                <div
                  key={`f-${h.node}-${i}`}
                  className="rounded-xl border bg-[#0D1322] p-3 transition"
                  style={{
                    borderColor: isCurr ? col : reached ? `${col}77` : 'rgba(255,255,255,0.06)',
                    opacity: reached ? 1 : 0.45,
                  }}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-[#F1F5F9]">{h.node}</span>
                    <span className="tabular-nums" style={{ color: col }}>+{h.tMs}ms · TTL {h.ttl}</span>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold" style={{ color: col, backgroundColor: `${col}1F` }}>
                    {(h.status === 'drop' || h.status === 'retry') && <AlertTriangle className="h-2.5 w-2.5" />}
                    {h.pdu}
                  </div>
                  <p className="mt-1 text-[10.5px] leading-snug text-[#CBD5E1]">{h.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Synchronized Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.07] bg-[#0D1322] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous hop"
            onClick={() => { setPlaying(false); onSetLaneStep((c) => (c + 3) % 4); }}
            className="hx-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-full"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={prefersReduced}
            onClick={() => setPlaying((p) => !p)}
            className="hx-btn-lime inline-flex h-8 items-center gap-1.5 px-3.5 text-xs"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            aria-label="Next hop"
            onClick={() => { setPlaying(false); onSetLaneStep((c) => (c + 1) % 4); }}
            className="hx-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-full"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { onSetLaneStep(0); if (!prefersReduced) setPlaying(true); }}
            className="hx-btn-ghost inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Replay
          </button>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#060913] p-0.5">
          <Gauge className="ml-2 h-3 w-3 text-[#7A808A]" />
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                speed === sp ? 'bg-white text-[#060913]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Synchronized Event Log Terminal */}
      <div className="border-t border-white/[0.07] bg-[#04060D] px-4 py-3 sm:px-5">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3 w-3 text-[#22D3EE]" /> Synchronized Baseline vs. Fault Log
          </span>
          <span className="tabular-nums">{activeCount} hops</span>
        </div>
        <div className="space-y-1.5 font-mono text-[10.5px] leading-relaxed">
          {Array.from({ length: activeCount }, (_, i) => {
            const b = drill.baselineHops[i];
            const f = drill.faultHops[i];
            const fCol = hopColor(f.status);
            return (
              <div key={i} className="grid gap-1 sm:grid-cols-2 sm:gap-3">
                <div className="text-[#34D399]">
                  [+{String(b.tMs).padStart(3, '0')}ms] OK · {b.node}: {b.pdu}
                </div>
                <div style={{ color: fCol }}>
                  [+{String(f.tMs).padStart(3, '0')}ms] {f.status.toUpperCase()} · {f.node}: {f.pdu}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
