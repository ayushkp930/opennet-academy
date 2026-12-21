import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import FaultInjectorBar, { FAULT_DEFS } from './FaultInjectorBar.jsx';

const SPEEDS = [0.5, 1, 2];

export function useSimTimeline({ stepCount, intervalMs = 2000, resetKey = '' }) {
  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(!prefersReduced);
  const [speed, setSpeed] = useState(1);
  const timerRef = useRef(null);

  useEffect(() => {
    setStep(0);
  }, [resetKey, stepCount]);

  useEffect(() => {
    if (!playing || prefersReduced || stepCount <= 1) return undefined;
    timerRef.current = window.setInterval(() => {
      setStep((cur) => (cur + 1) % stepCount);
    }, Math.max(450, Math.round(intervalMs / speed)));
    return () => window.clearInterval(timerRef.current);
  }, [playing, speed, stepCount, intervalMs, prefersReduced]);

  const prev = () => {
    setPlaying(false);
    setStep((cur) => (cur - 1 + stepCount) % stepCount);
  };

  const next = () => {
    setPlaying(false);
    setStep((cur) => (cur + 1) % stepCount);
  };

  const reset = () => {
    setStep(0);
    if (!prefersReduced) setPlaying(true);
  };

  return { step, setStep, playing, setPlaying, speed, setSpeed, prev, next, reset, prefersReduced };
}

const LOG_COLOR = {
  packet: 'text-[#22D3EE]',
  ok: 'text-[#34D399]',
  crypto: 'text-[#A855F7]',
  warn: 'text-[#FBBF24]',
  error: 'text-[#F87171]',
};

/**
 * Shared simulation frame with FaultInjectorBar + Live Event Log Terminal
 * + strict prefers-reduced-motion fallback.
 */
export default function SimShell({
  title,
  subtitle,
  badge,
  accentColor = '#22D3EE',
  timeline,
  stepCount,
  stepLabel,
  failureMode,
  onToggleFailure,
  failureLabel = 'Simulate Failure / Attack',
  headerExtras,
  logs = [],
  tooltip,
  showFaultBar = true,
  children,
}) {
  const { step, setStep, playing, setPlaying, speed, setSpeed, prev, next, reset, prefersReduced } =
    timeline;
  const [injectedFault, setInjectedFault] = useState('none');
  const [showEditor, setShowEditor] = useState(false);
  const [cfgTtl, setCfgTtl] = useState(64);
  const [cfgPort, setCfgPort] = useState(443);
  const [cfgTls, setCfgTls] = useState(true);
  const [cfgMfa, setCfgMfa] = useState(true);
  const [cfgAudit, setCfgAudit] = useState(true);
  const [cfgRisk, setCfgRisk] = useState(3);
  const logBoxRef = useRef(null);

  const isNetworkSim = /OSI|TCP\/IP/i.test(badge || '');

  const liveEditWarnings = useMemo(() => {
    const out = [];
    if (isNetworkSim) {
      if (cfgTtl <= 1) out.push({ t: 'CFG', tone: 'error', msg: `TTL=${cfgTtl} expired before reaching destination (ICMP 11/0 Time Exceeded)!` });
      if (cfgPort === 23) out.push({ t: 'CFG', tone: 'warn', msg: `Port 23 (Telnet) is plaintext — flagged insecure; prefer SSH :22 or HTTPS :443.` });
      if (!cfgTls) out.push({ t: 'CFG', tone: 'error', msg: `TLS 1.3 disabled — payload traverses the wire in cleartext!` });
    } else {
      if (!cfgTls) out.push({ t: 'POL', tone: 'error', msg: `CONTROL OFF [Encryption]: TLS 1.3 disabled — data exposed in transit!` });
      if (!cfgMfa) out.push({ t: 'POL', tone: 'error', msg: `CONTROL OFF [MFA]: Single-factor auth active — unauthorized access risk!` });
      if (!cfgAudit) out.push({ t: 'POL', tone: 'warn', msg: `CONTROL OFF [Audit Log]: SIEM logging disabled — compliance blind spot!` });
      if (cfgRisk >= 8) out.push({ t: 'RSK', tone: 'error', msg: `RISK SCORE ${cfgRisk}/10 (CRITICAL): Escalation & compensating control required!` });
    }
    return out;
  }, [isNetworkSim, cfgTtl, cfgPort, cfgTls, cfgMfa, cfgAudit, cfgRisk]);

  const mergedLogs = useMemo(() => {
    const out = [...logs, ...liveEditWarnings];
    if (injectedFault !== 'none' && FAULT_DEFS[injectedFault]?.log) {
      const tone = injectedFault === 'mtu_blackhole' ? 'warn' : injectedFault === 'dns_failure' || injectedFault === 'dns_poisoning' ? 'crypto' : 'error';
      out.push({ t: 'INJ', tone, msg: FAULT_DEFS[injectedFault].log });
    }
    return out;
  }, [logs, liveEditWarnings, injectedFault]);

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [mergedLogs.length, step]);

  const effectiveAccent =
    injectedFault !== 'none'
      ? FAULT_DEFS[injectedFault].color
      : liveEditWarnings.some((w) => w.tone === 'error')
        ? '#F87171'
        : accentColor;

  return (
    <div className="hx-card overflow-hidden rounded-xl">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                color: effectiveAccent,
                borderColor: `${effectiveAccent}55`,
                backgroundColor: `${effectiveAccent}16`,
              }}
            >
              {badge}
            </span>
            <span className="rounded-full bg-[#24282E] px-2 py-0.5 font-mono text-[10px] text-[#D1D5DB] tabular-nums">
              Frame {step + 1}/{stepCount}
            </span>
            {prefersReduced && (
              <span className="rounded-full border border-white/10 bg-[#1F2227] px-2 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
                Reduced Motion
              </span>
            )}
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-[#F3F4F6] sm:text-lg">{title}</h3>
          <p className="mt-0.5 text-xs text-[#8B919C]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerExtras}
          <button
            type="button"
            aria-pressed={showEditor}
            onClick={() => setShowEditor((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showEditor
                ? 'border-[#22D3EE] bg-[#22D3EE]/18 text-[#22D3EE]'
                : 'border-slate-400/20 bg-[#070D19] text-[#CBD5E1] hover:border-[#22D3EE]/50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Controls
          </button>
          {onToggleFailure && (
            <button
              type="button"
              onClick={onToggleFailure}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                failureMode
                  ? 'border-[#F87171]/70 bg-[#F87171]/18 text-[#FCA5A5]'
                  : 'border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FCD34D] hover:bg-[#FBBF24]/18'
              }`}
            >
              {failureMode ? <AlertTriangle className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              {failureMode ? 'Failure Active (Fix)' : failureLabel}
            </button>
          )}
        </div>
      </div>

      {/* Click-to-Edit Live Controls Drawer inside every Visual Lab simulator */}
      {showEditor && (
        <div className="border-b border-slate-400/15 bg-[#0A1222] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#22D3EE]">
              Live Edit:
            </span>
            {isNetworkSim ? (
              <>
                <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#CBD5E1]">
                  TTL
                  <input
                    type="number"
                    min={0}
                    max={128}
                    value={cfgTtl}
                    onChange={(e) => setCfgTtl(Math.max(0, Math.min(128, Number(e.target.value) || 0)))}
                    className="w-16 rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1 font-mono text-xs text-white"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#CBD5E1]">
                  Dst Port
                  <select
                    value={cfgPort}
                    onChange={(e) => setCfgPort(Number(e.target.value))}
                    className="rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1 font-mono text-xs text-white"
                  >
                    <option value={443}>443 (HTTPS)</option>
                    <option value={22}>22 (SSH)</option>
                    <option value={53}>53 (DNS)</option>
                    <option value={23}>23 (Telnet — Insecure)</option>
                  </select>
                </label>
              </>
            ) : (
              <label className="inline-flex items-center gap-2 font-mono text-[11px] text-[#CBD5E1]">
                Risk Score: <strong className={cfgRisk >= 8 ? 'text-[#F87171]' : cfgRisk >= 5 ? 'text-[#FBBF24]' : 'text-[#34D399]'}>{cfgRisk}/10</strong>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={cfgRisk}
                  onChange={(e) => setCfgRisk(Number(e.target.value))}
                  className="w-24 accent-[#22D3EE]"
                />
              </label>
            )}

            <button
              type="button"
              onClick={() => setCfgTls((v) => !v)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold ${cfgTls ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]' : 'border-[#F87171]/60 bg-[#F87171]/15 text-[#F87171]'}`}
            >
              TLS 1.3: {cfgTls ? 'ON' : 'OFF'}
            </button>
            {!isNetworkSim && (
              <>
                <button
                  type="button"
                  onClick={() => setCfgMfa((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold ${cfgMfa ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]' : 'border-[#F87171]/60 bg-[#F87171]/15 text-[#F87171]'}`}
                >
                  MFA: {cfgMfa ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setCfgAudit((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold ${cfgAudit ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]' : 'border-[#FBBF24]/60 bg-[#FBBF24]/15 text-[#FBBF24]'}`}
                >
                  Audit Log: {cfgAudit ? 'ON' : 'OFF'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Stage */}
      <div className="terminal-grid relative px-3 py-4 sm:px-6 sm:py-5">
        {children}

        {tooltip && (
          <div
            className="mt-3 rounded-xl border bg-[#131518]/95 px-4 py-3 text-xs shadow-xl"
            style={{ borderColor: `${tooltip.color || effectiveAccent}55` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-semibold" style={{ color: tooltip.color || effectiveAccent }}>
                {tooltip.title}
              </span>
              {tooltip.tag && (
                <span className="rounded bg-[#24282E] px-2 py-0.5 font-mono text-[10px] text-[#E5E7EB]">
                  {tooltip.tag}
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed text-[#D1D5DB]">{tooltip.body}</p>
            {tooltip.meta && (
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                {Object.entries(tooltip.meta).map(([k, v]) => (
                  <span key={k} className="rounded border border-white/[0.08] bg-[#1F2227] px-2 py-0.5">
                    <span className="text-[#8B919C]">{k}: </span>
                    <span className="text-[#F3F4F6]">{v}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reusable FaultInjectorBar */}
      {showFaultBar && (
        <FaultInjectorBar
          activeFault={injectedFault}
          onChange={(nextFault) => {
            const wasPolicy = injectedFault === 'policy_violation';
            setInjectedFault(nextFault);
            if (nextFault === 'policy_violation' && !failureMode && onToggleFailure) {
              onToggleFailure();
            } else if (wasPolicy && nextFault !== 'policy_violation' && failureMode && onToggleFailure) {
              onToggleFailure();
            }
          }}
        />
      )}

      {/* Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-[#141619] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Step back"
            onClick={prev}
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
            onClick={next}
            className="hx-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-full"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (injectedFault === 'policy_violation' && failureMode && onToggleFailure) {
                onToggleFailure();
              }
              setInjectedFault('none');
              reset();
            }}
            className="hx-btn-ghost inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="hidden items-center gap-1 lg:flex">
          {Array.from({ length: stepCount }, (_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Jump to frame ${idx + 1}`}
              onClick={() => {
                setPlaying(false);
                setStep(idx);
              }}
              className={`h-1.5 rounded-full transition-all ${
                idx === step
                  ? 'w-6 bg-[#22D3EE]'
                  : idx < step
                    ? 'w-2 bg-[#34D399]/70'
                    : 'w-2 bg-[#2E3238] hover:bg-[#4B5563]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {stepLabel && (
            <span className="hidden font-mono text-[10.5px] text-[#9CA3AF] xl:inline">{stepLabel}</span>
          )}
          <div className="inline-flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-[#1F2227] p-0.5">
            <Gauge className="ml-2 mr-0.5 h-3 w-3 text-[#7A808A]" />
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold transition ${
                  speed === sp ? 'bg-white text-[#0D0E10]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Event Log Terminal */}
      <div className="border-t border-white/[0.06] bg-[#0B0C0F] px-4 py-3 sm:px-6">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#7A808A]">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3 w-3 text-[#34D399]" />
            Live Event Log
          </span>
          <span className="tabular-nums">{mergedLogs.length} events</span>
        </div>
        <div
          ref={logBoxRef}
          className="max-h-32 overflow-y-auto space-y-1 font-mono text-[11px] leading-relaxed"
          aria-live="polite"
        >
          {mergedLogs.map((entry, idx) => (
            <div key={`${entry.t}-${idx}`} className="flex items-start gap-2.5">
              <span className="shrink-0 text-[#4B5563] tabular-nums">[{entry.t}]</span>
              <span className={LOG_COLOR[entry.tone] || 'text-[#D1D5DB]'}>{entry.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
