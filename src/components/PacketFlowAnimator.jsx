import { useEffect, useMemo, useRef, useState } from 'react';
import { Gauge, Info, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { PACKET_FLOW_PRESETS } from '../data/packetFlows.js';

const SPEEDS = [0.5, 1, 2];

const LEGEND = [
  { label: 'TCP / HTTP / QUIC', color: '#22D3EE' },
  { label: 'GossipSub / PQC', color: '#A855F7' },
  { label: 'ACK / Verified', color: '#34D399' },
  { label: 'Drop / Retransmit', color: '#FBBF24' },
];

/**
 * Interactive JS + SVG PacketFlowAnimator.
 * Dark terminal-grid stage with semantic glowing packet pills (SVG feGaussianBlur strictly
 * on moving packet pills — never on static labels or body paragraphs).
 */
export default function PacketFlowAnimator({ presetId = 'osi-encapsulation', showSelector = true }) {
  const [selected, setSelected] = useState(presetId);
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
    setStepIdx(0);
    setProgress(prefersReduced ? 1 : 0);
    lastRef.current = null;
  }, [selected, prefersReduced]);

  useEffect(() => {
    if (!playing || prefersReduced) return undefined;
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
  }, [playing, speed, preset.steps.length, prefersReduced]);

  const step = preset.steps[stepIdx] || preset.steps[0];
  const fromNode = preset.nodes[step.from] || preset.nodes[0];
  const toNode = preset.nodes[step.to] || preset.nodes[0];
  const eased =
    step.from === step.to
      ? 0.5
      : progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
  const px = fromNode.x + (toNode.x - fromNode.x) * (prefersReduced ? 0.5 : eased);
  const py = step.from === step.to ? 56 : 74;
  const dir = toNode.x >= fromNode.x ? 1 : -1;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700/75 bg-[#0D1322]/90 shadow-xl">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
            <span className={`h-2 w-2 rounded-full ${playing ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
            PacketFlow Animator
            {prefersReduced && (
              <span className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[9px] text-[#E2E8F0]">
                Static Fallback
              </span>
            )}
          </div>
          <h3 className="mt-0.5 text-sm font-bold text-[#F1F5F9] sm:text-base">{preset.title}</h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{preset.subtitle}</p>
        </div>

        {showSelector && (
          <select
            aria-label="Select packet flow preset"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#060913] px-2.5 py-1.5 font-mono text-[11px] text-[#F1F5F9] focus:border-cyan-400 focus:outline-none"
          >
            {Object.values(PACKET_FLOW_PRESETS).map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Terminal Grid Animation Stage */}
      <div className="terminal-grid px-3 pt-3 pb-1 sm:px-5">
        <div className="overflow-x-auto">
          <svg viewBox="0 0 668 158" className="w-full min-w-[520px]" role="img" aria-label={preset.title}>
            <defs>
              {/* Soft SVG blur glow used strictly on moving packet pills */}
              <filter id="on-pkt-glow" x="-45%" y="-45%" width="190%" height="190%">
                <feGaussianBlur stdDeviation="3.4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Connecting links */}
            {preset.nodes.slice(0, -1).map((n, i) => {
              const nxt = preset.nodes[i + 1];
              const active =
                step.from !== step.to &&
                i >= Math.min(step.from, step.to) &&
                i < Math.max(step.from, step.to);
              return (
                <line
                  key={n.label}
                  x1={n.x + 52}
                  y1={98}
                  x2={nxt.x - 52}
                  y2={98}
                  stroke={active ? step.color : '#334155'}
                  strokeWidth={active ? 2.6 : 1.5}
                  strokeDasharray={active ? '6 4' : ''}
                  strokeOpacity={active ? 0.9 : 0.6}
                />
              );
            })}

            {/* Moving Packet Direction Arrow */}
            {step.from !== step.to && (
              <polygon
                points={
                  dir === 1
                    ? `${px + 12},74 ${px + 4},69 ${px + 4},79`
                    : `${px - 12},74 ${px - 4},69 ${px - 4},79`
                }
                fill={step.color}
              />
            )}

            {/* Moving Glowing Packet Pill */}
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
                x={px - 68}
                y={py - 34}
                width="136"
                height="24"
                rx="12"
                fill="#0D1322"
                stroke={step.color}
                strokeWidth="1.6"
                filter="url(#on-pkt-glow)"
              />
              <text
                x={px}
                y={py - 18}
                textAnchor="middle"
                fill={step.color}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {step.pdu.slice(0, 21)}
              </text>
              <circle cx={px} cy={py} r="6" fill={step.color} filter="url(#on-pkt-glow)" />
            </g>

            {/* Static Labeled Nodes (clean, zero blur filter) */}
            {preset.nodes.map((n, i) => {
              const active = i === step.from || i === step.to;
              return (
                <g key={n.label}>
                  <rect
                    x={n.x - 52}
                    y={74}
                    width="104"
                    height="50"
                    rx="10"
                    fill={active ? '#0D1322' : '#080C17'}
                    stroke={active ? n.color : '#334155'}
                    strokeWidth={active ? 1.9 : 1.2}
                  />
                  <text
                    x={n.x}
                    y={96}
                    textAnchor="middle"
                    fill="#F1F5F9"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Inter, sans-serif"
                  >
                    {n.label}
                  </text>
                  <text
                    x={n.x}
                    y={112}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.sub}
                  </text>
                </g>
              );
            })}

            <text
              x="334"
              y="146"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              STEP {stepIdx + 1}/{preset.steps.length} • {step.label.toUpperCase()}
            </text>
          </svg>
        </div>
      </div>

      {/* Semantic Color Legend + Inspector + Controls */}
      <div className="space-y-3 border-t border-slate-800/80 px-4 py-3.5 sm:px-5">
        {/* Packet Color Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-[#94A3B8]">
          {LEGEND.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
        </div>

        {/* Header Inspector Panel */}
        <div className="rounded-xl border border-slate-800 bg-[#060913]/90 p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs leading-relaxed text-[#E2E8F0] sm:text-[13px]">{step.info}</p>
            <button
              type="button"
              onClick={() => setInspectOpen((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-[#0D1322] px-2 py-1 font-mono text-[10px] text-[#E2E8F0] hover:border-cyan-400/50"
            >
              <Info className="h-3 w-3 text-cyan-400" />
              {inspectOpen ? 'Hide' : 'Inspect'}
            </button>
          </div>
          {inspectOpen && step.headers && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-2">
              {Object.entries(step.headers).map(([k, v]) => (
                <span
                  key={k}
                  className="rounded border border-slate-700/80 bg-[#0D1322] px-2 py-0.5 font-mono text-[10.5px]"
                >
                  <span className="text-[#94A3B8]">{k}: </span>
                  <span className="font-semibold text-[#F1F5F9]">{v}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Step back"
              onClick={() => {
                setPlaying(false);
                setProgress(prefersReduced ? 1 : 0.5);
                setStepIdx((c) => (c - 1 + preset.steps.length) % preset.steps.length);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#060913] text-[#E2E8F0] transition hover:border-cyan-400/50"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={prefersReduced}
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 text-xs font-bold text-[#060913] transition hover:bg-cyan-300 disabled:opacity-45"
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#060913] text-[#E2E8F0] transition hover:border-cyan-400/50"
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
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-[#060913] px-2.5 text-xs text-[#E2E8F0] transition hover:border-cyan-400/50"
            >
              <RotateCcw className="h-3 w-3" />
              Replay
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#060913] p-0.5">
            <Gauge className="ml-1.5 h-3 w-3 text-[#94A3B8]" />
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-semibold transition ${
                  speed === sp
                    ? 'bg-cyan-400/20 text-cyan-300'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
