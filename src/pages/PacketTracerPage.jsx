import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  Cable,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  Globe,
  Laptop,
  Network,
  Play,
  Plus,
  RotateCcw,
  Router,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  CABLE_TYPES,
  DEFAULT_DEVICE_TEMPLATES,
  DEVICE_CATALOG,
  STARTER_TOPOLOGIES,
} from '../data/tracerTopologies.js';
import { evaluateBgpFlapState, tracePacket } from '../utils/tracerEngine.js';
import { safeJsonParse, validateTopologyJson } from '../utils/sanitize.js';

const DEV_ICON = {
  pc: Laptop,
  switch: Network,
  router: Router,
  firewall: Shield,
  dns: Globe,
  server: Server,
  cloud: Cloud,
};

const DEV_COLOR = Object.fromEntries(DEVICE_CATALOG.map((d) => [d.type, d.color]));
const CABLE_META = Object.fromEntries(CABLE_TYPES.map((c) => [c.id, c]));

function cloneTopo(t) {
  return JSON.parse(JSON.stringify(t));
}

export default function PacketTracerPage() {
  const [searchParams] = useSearchParams();
  const initialIdx = (() => {
    const wanted = searchParams.get('topo');
    if (!wanted) return 0;
    const found = STARTER_TOPOLOGIES.findIndex((t) => t.id === wanted);
    return found >= 0 ? found : 0;
  })();

  const [topoIdx, setTopoIdx] = useState(initialIdx);
  const [topology, setTopology] = useState(() => cloneTopo(STARTER_TOPOLOGIES[initialIdx]));
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedLinkId, setSelectedLinkId] = useState(null);

  const [connectMode, setConnectMode] = useState(false);
  const [cableType, setCableType] = useState('ethernet');
  const [connectStartId, setConnectStartId] = useState(null);

  const [srcId, setSrcId] = useState(STARTER_TOPOLOGIES[initialIdx].defaultSrc);
  const [dstId, setDstId] = useState(STARTER_TOPOLOGIES[initialIdx].defaultDst);
  const [protocol, setProtocol] = useState(STARTER_TOPOLOGIES[initialIdx].defaultProto);
  const [payloadSize, setPayloadSize] = useState(1400);
  const [dnsHost, setDnsHost] = useState('app.opennet.lab');
  const [traceResult, setTraceResult] = useState(null);
  const [animIdx, setAnimIdx] = useState(0);

  // BGP Route Flap live simulation state
  const [flapInjected, setFlapInjected] = useState(Boolean(STARTER_TOPOLOGIES[initialIdx].defaultBgpFlap));
  const [flapTick, setFlapTick] = useState(0);
  const [bgpEvents, setBgpEvents] = useState([]);
  const [bgpVerified, setBgpVerified] = useState(null); // null | { ok, reason, rtt }

  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const svgRef = useRef(null);
  const fileRef = useRef(null);
  const dragRef = useRef(null);

  const bgpState = useMemo(
    () => evaluateBgpFlapState(topology, flapInjected),
    [topology, flapInjected],
  );

  const selectedNode = topology.nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedLink = topology.links.find((l) => l.id === selectedLinkId) || null;
  const inspectorOpen = Boolean(selectedNode || selectedLink);

  const loadStarter = (idx) => {
    const t = cloneTopo(STARTER_TOPOLOGIES[idx]);
    setTopoIdx(idx);
    setTopology(t);
    setSelectedNodeId(null);
    setSelectedLinkId(null);
    setConnectMode(false);
    setConnectStartId(null);
    setSrcId(t.defaultSrc);
    setDstId(t.defaultDst);
    setProtocol(t.defaultProto);
    setTraceResult(null);
    setFlapInjected(Boolean(t.defaultBgpFlap));
    setFlapTick(0);
    setBgpEvents([]);
    setBgpVerified(null);
  };

  // Sync URL ?topo=... navigation (e.g., jumping from Outage Drill -> BGP Lab)
  useEffect(() => {
    const wanted = searchParams.get('topo');
    if (!wanted) return;
    const found = STARTER_TOPOLOGIES.findIndex((t) => t.id === wanted);
    if (found >= 0 && found !== topoIdx) {
      loadStarter(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Live BGP UPDATE / WITHDRAW burst ticker + oscillating best-path animation
  useEffect(() => {
    if (!bgpState.hasBgp || !bgpState.isFlapping) return undefined;
    if (prefersReduced) {
      setBgpEvents([
        { id: 1, tone: 'error', msg: 'BGP WITHDRAW 192.0.2.0/24 from ISP-A (AS65001) — carrier flap!' },
        { id: 2, tone: 'warn', msg: 'RECONVERGE: oscillating AS65001 ⇄ AS65002 (CPU 86%, 18 flaps/min).' },
      ]);
      return undefined;
    }
    const pushEvent = (tickVal) => {
      const withdraw = tickVal % 2 === 0;
      const msg = withdraw
        ? `BGP WITHDRAW 192.0.2.0/24 ← AS65001 (HOLD expired, flap #${tickVal + 1})`
        : `BGP UPDATE 192.0.2.0/24 ← AS65001 (re-advertising, best-path flapping → AS65002)`;
      setBgpEvents((prev) => [{ id: `${Date.now()}-${tickVal}`, tone: withdraw ? 'error' : 'warn', msg }, ...prev].slice(0, 4));
    };
    pushEvent(0);
    const id = window.setInterval(() => {
      setFlapTick((c) => {
        const next = c + 1;
        pushEvent(next);
        return next;
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [bgpState.hasBgp, bgpState.isFlapping, prefersReduced]);

  // Clear stale verification when user edits BGP parameters back into flapping state
  useEffect(() => {
    if (bgpState.hasBgp && bgpState.isFlapping && bgpVerified?.ok) {
      setBgpVerified(null);
    }
  }, [bgpState.hasBgp, bgpState.isFlapping, bgpVerified?.ok]);

  // Log stabilization event when learner fixes the flap
  useEffect(() => {
    if (!bgpState.hasBgp || bgpState.isFlapping || !flapInjected) return;
    setBgpEvents((prev) => {
      const head = prev[0]?.msg || '';
      if (head.includes(bgpState.fixReason)) return prev;
      return [{ id: `fix-${Date.now()}`, tone: bgpState.recovered ? 'ok' : 'error', msg: bgpState.fixReason }, ...prev].slice(0, 4);
    });
  }, [bgpState.hasBgp, bgpState.isFlapping, bgpState.recovered, bgpState.fixReason, flapInjected]);

  useEffect(() => {
    if (!traceResult || !traceResult.path || traceResult.path.length < 2) return undefined;
    setAnimIdx(0);
    if (prefersReduced) {
      setAnimIdx(traceResult.path.length - 1);
      return undefined;
    }
    const id = window.setInterval(() => {
      setAnimIdx((c) => (c + 1 >= traceResult.path.length ? 0 : c + 1));
    }, 850);
    return () => window.clearInterval(id);
  }, [traceResult, prefersReduced]);

  const addDevice = (type) => {
    const tpl = DEFAULT_DEVICE_TEMPLATES[type] || DEFAULT_DEVICE_TEMPLATES.pc;
    const count = topology.nodes.filter((n) => n.type === type).length + 1;
    const newNode = {
      id: `${type}-${Date.now()}`,
      type,
      name: `${type.toUpperCase()}-${count}`,
      x: 180 + ((topology.nodes.length * 63) % 520),
      y: 120 + ((topology.nodes.length * 57) % 240),
      ...cloneTopo(tpl),
    };
    setTopology((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
    setSelectedNodeId(newNode.id);
    setSelectedLinkId(null);
  };

  const updateNode = (id, patch) => {
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const updateEdgeBgp = (patch) => {
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.bgp?.asn === 65000 || n.bgp?.role === 'edge'
          ? { ...n, bgp: { ...n.bgp, ...patch } }
          : n,
      ),
    }));
  };

  const deleteNode = (id) => {
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== id),
      links: prev.links.filter((l) => l.a !== id && l.b !== id),
    }));
    setSelectedNodeId(null);
    setTraceResult(null);
  };

  const updateLink = (id, patch) => {
    setTopology((prev) => ({
      ...prev,
      links: prev.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const deleteLink = (id) => {
    setTopology((prev) => ({ ...prev, links: prev.links.filter((l) => l.id !== id) }));
    setSelectedLinkId(null);
    setTraceResult(null);
  };

  const handleNodeClick = (nodeId) => {
    if (connectMode) {
      if (!connectStartId) {
        setConnectStartId(nodeId);
        return;
      }
      if (connectStartId !== nodeId) {
        const exists = topology.links.some(
          (l) => (l.a === connectStartId && l.b === nodeId) || (l.a === nodeId && l.b === connectStartId),
        );
        if (!exists) {
          const meta = CABLE_META[cableType] || CABLE_TYPES[0];
          const newLink = {
            id: `l-${Date.now()}`,
            a: connectStartId,
            b: nodeId,
            type: cableType,
            status: 'up',
            mtu: meta.defaultMtu,
            latencyMs: meta.defaultLatency,
            lossPct: 0,
          };
          setTopology((prev) => ({ ...prev, links: [...prev.links, newLink] }));
          setSelectedLinkId(newLink.id);
          setSelectedNodeId(null);
        }
      }
      setConnectStartId(null);
      return;
    }
    setSelectedNodeId(nodeId);
    setSelectedLinkId(null);
  };

  // Drag-and-drop Pointer Events (desktop + touch)
  const getSvgCoords = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 400, y: 240 };
    const rect = svg.getBoundingClientRect();
    return {
      x: Math.max(54, Math.min(846, ((e.clientX - rect.left) / rect.width) * 900)),
      y: Math.max(54, Math.min(426, ((e.clientY - rect.top) / rect.height) * 480)),
    };
  };

  const onNodePointerDown = (e, node) => {
    if (connectMode) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { id: node.id, moved: false, startX: e.clientX, startY: e.clientY };
  };

  const onSvgPointerMove = (e) => {
    if (!dragRef.current) return;
    const dist = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
    if (dist > 4) dragRef.current.moved = true;
    const pt = getSvgCoords(e);
    updateNode(dragRef.current.id, { x: Math.round(pt.x), y: Math.round(pt.y) });
  };

  const onSvgPointerUp = () => {
    if (!dragRef.current) return;
    const { id, moved } = dragRef.current;
    dragRef.current = null;
    if (!moved) handleNodeClick(id);
  };

  const runTrace = () => {
    const res = tracePacket(topology, {
      srcId,
      dstId,
      protocol,
      payloadSize,
      hostname: dnsHost,
      flapInjected,
    });
    setTraceResult(res);
    return res;
  };

  const verifyBgpRecovery = () => {
    const res = runTrace();
    const curBgp = evaluateBgpFlapState(topology, flapInjected);
    if (curBgp.churnPerMin === 0 && curBgp.recovered && res.ok) {
      setBgpVerified({
        ok: true,
        reason: curBgp.fixReason,
        rtt: res.totalLatencyMs,
        path: curBgp.bestPath,
      });
    } else {
      setBgpVerified({
        ok: false,
        reason: curBgp.isFlapping
          ? curBgp.fixReason
          : res.reason || 'Traffic did not reach Core-Dest cleanly.',
        rtt: res.totalLatencyMs,
        path: curBgp.bestPath,
      });
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(topology, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topology.id || 'opennet-topology'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [importError, setImportError] = useState('');
  const importJson = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 250000) {
      setImportError('File too large (max 250 KB).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = safeJsonParse(String(reader.result));
        const safeTopo = validateTopologyJson(parsed);
        setTopology(safeTopo);
        setSelectedNodeId(null);
        setSelectedLinkId(null);
        setSrcId(safeTopo.nodes[0]?.id || '');
        setDstId(safeTopo.nodes[safeTopo.nodes.length - 1]?.id || '');
        setTraceResult(null);
        setBgpVerified(null);
        setFlapInjected(safeTopo.links.some((l) => l.bgpFlap));
        setImportError('');
      } catch (err) {
        setImportError(err?.message || 'Invalid topology JSON.');
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const activePulseNode = useMemo(() => {
    if (!traceResult?.path?.length) return null;
    const id = traceResult.path[Math.min(animIdx, traceResult.path.length - 1)];
    return topology.nodes.find((n) => n.id === id) || null;
  }, [traceResult, animIdx, topology.nodes]);

  const edgeNode = topology.nodes.find((n) => n.bgp?.asn === 65000 || n.bgp?.role === 'edge') || null;
  const nodeById = Object.fromEntries(topology.nodes.map((n) => [n.id, n]));
  const flapLink = topology.links.find((l) => l.bgpFlap) || null;
  const flapBurstIsWithdraw = flapTick % 2 === 0;
  const liveCpu = bgpState.isFlapping ? Math.min(96, bgpState.cpuPct + ((flapTick % 3) * 3 - 2)) : bgpState.cpuPct;

  return (
    <div className="page-shell py-4 space-y-4">
      {/* Top Toolbar: Starters + Actions */}
      <div className="hx-card rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h1 className="text-lg font-bold text-[#F1F5F9] sm:text-xl">Packet Tracer Lab</h1>
            <p className="text-xs text-[#94A3B8]">
              Drag nodes, connect cables, click any device or link to edit live configs, then trace real packets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => loadStarter(topoIdx)} className="hx-btn-ghost inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button type="button" onClick={exportJson} className="hx-btn-ghost inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs">
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="hx-btn-ghost inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs">
              <Upload className="h-3.5 w-3.5" /> Import JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={importJson} className="hidden" />
          </div>
        </div>

        {importError && (
          <div role="alert" className="rounded-lg border border-[#F87171]/45 bg-[#F87171]/10 px-3 py-2 font-mono text-[11px] text-[#FCA5A5]">
            Import rejected: {importError}
          </div>
        )}

        {/* 5 Starter Topologies (incl. BGP Multi-AS Flap) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-400/15 pt-3">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Topologies:</span>
          {STARTER_TOPOLOGIES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => loadStarter(idx)}
              className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold transition ${
                topoIdx === idx
                  ? t.id === 'bgp-flap'
                    ? 'border-[#F87171]/65 bg-[#F87171]/15 text-[#FCA5A5]'
                    : 'border-[#22D3EE]/60 bg-[#22D3EE]/15 text-[#22D3EE]'
                  : 'border-slate-400/15 bg-[#070D19] text-[#94A3B8] hover:text-white'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Add Devices + Connect Cable Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/15 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Add:</span>
            {DEVICE_CATALOG.map((d) => {
              const Icon = DEV_ICON[d.type];
              return (
                <button
                  key={d.type}
                  type="button"
                  onClick={() => addDevice(d.type)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#070D19] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] transition hover:border-[#22D3EE]/50 hover:text-white"
                >
                  <Plus className="h-3 w-3 text-[#64748B]" />
                  <Icon className="h-3.5 w-3.5" style={{ color: d.color }} />
                  <span>{d.short}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Cable type"
              value={cableType}
              onChange={(e) => setCableType(e.target.value)}
              className="min-h-[36px] rounded-lg border border-slate-400/20 bg-[#070D19] px-2.5 font-mono text-[11px] text-[#F1F5F9]"
            >
              {CABLE_TYPES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => { setConnectMode((v) => !v); setConnectStartId(null); }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                connectMode
                  ? 'border-[#D9F269] bg-[#D9F269] text-[#070D19]'
                  : 'border-slate-400/20 bg-[#070D19] text-[#CBD5E1] hover:border-[#D9F269]/60'
              }`}
            >
              <Cable className="h-3.5 w-3.5" />
              {connectMode ? (connectStartId ? 'Click 2nd Node…' : 'Connect Mode ON') : 'Connect Cable'}
            </button>
          </div>
        </div>
      </div>

      {/* Live BGP Route Flap Telemetry & Recovery Strip (shown on multi-AS BGP topologies) */}
      {bgpState.hasBgp && (
        <div
          className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
            bgpState.isFlapping
              ? 'border-[#F87171]/45 bg-[#1C0F14]/85'
              : bgpState.status === 'outage'
                ? 'border-[#FBBF24]/45 bg-[#1F1A10]/85'
                : 'border-[#34D399]/45 bg-[#0A1F1A]/85'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={flapInjected}
                onClick={() => {
                  setFlapInjected((v) => !v);
                  setBgpVerified(null);
                }}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-bold transition ${
                  flapInjected
                    ? 'border-[#F87171] bg-[#F87171]/20 text-[#FCA5A5]'
                    : 'border-slate-400/25 bg-[#070D19] text-[#CBD5E1] hover:border-[#F87171]/50'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                {flapInjected ? 'BGP Flap Injected' : 'Inject BGP Flap'}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#070D19] px-3 py-1 font-mono text-[10.5px]">
                <span className="text-[#94A3B8]">Churn:</span>
                <strong className={bgpState.churnPerMin > 0 ? 'text-[#F87171]' : 'text-[#34D399]'}>
                  {bgpState.churnPerMin}/min
                </strong>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#070D19] px-3 py-1 font-mono text-[10.5px]">
                <Cpu className="h-3 w-3 text-[#94A3B8]" />
                <span className="text-[#94A3B8]">CPU:</span>
                <strong className={liveCpu > 50 ? 'text-[#F87171]' : 'text-[#34D399]'}>
                  {liveCpu}%
                </strong>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#070D19] px-3 py-1 font-mono text-[10.5px]">
                <span className="text-[#94A3B8]">Best Path:</span>
                <strong className={bgpState.bestPath === 'OSCILLATING' ? 'text-[#FBBF24]' : bgpState.bestPath === 'NONE' ? 'text-[#F87171]' : 'text-[#34D399]'}>
                  {bgpState.bestPath === 'OSCILLATING'
                    ? (flapTick % 2 === 0 ? 'AS65001 ⇄ AS65002' : 'AS65002 ⇄ AS65001')
                    : `${bgpState.bestPath}${bgpState.status === 'dampened' ? ' (DAMPENED)' : ''}`}
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={verifyBgpRecovery}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#22D3EE] px-3.5 text-xs font-bold text-[#070D19] transition hover:brightness-110"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verify BGP Recovery
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#CBD5E1]">
            <span className="flex items-center gap-1.5">
              {bgpState.isFlapping ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#F87171]" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
              )}
              <span>
                Click <strong>Enterprise-Edge</strong> or the <strong>flapping ISP-A fiber link</strong> to enable <strong>RFD</strong>, shift <strong>Local-Pref</strong>, add <strong>AS-Path Prepend</strong>, or drain <strong>ISP-A</strong>.
              </span>
            </span>
          </div>

          {bgpVerified && (
            <div
              role="status"
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 font-mono text-[11px] ${
                bgpVerified.ok
                  ? 'border-[#34D399]/50 bg-[#34D399]/12 text-[#DCFCE7]'
                  : 'border-[#F87171]/50 bg-[#F87171]/12 text-[#FEE2E2]'
              }`}
            >
              <span>
                {bgpVerified.ok
                  ? `RECOVERY VERIFIED · 0 churn · ${bgpVerified.path} locked (${bgpVerified.rtt}ms RTT) — ${bgpVerified.reason}`
                  : `NOT RECOVERED · ${bgpVerified.reason}`}
              </span>
            </div>
          )}

          {bgpEvents.length > 0 && (
            <div className="rounded-lg border border-white/[0.08] bg-[#04060D]/90 px-3 py-2 font-mono text-[10.5px] space-y-1">
              {bgpEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={
                    ev.tone === 'error'
                      ? 'text-[#FCA5A5]'
                      : ev.tone === 'warn'
                        ? 'text-[#FCD34D]'
                        : 'text-[#6EE7B7]'
                  }
                >
                  <Terminal className="mr-1.5 inline h-3 w-3 opacity-70" />
                  {ev.msg}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Center Interactive Canvas + Collapsible Right Inspector */}
      <div className={`grid gap-4 ${inspectorOpen ? 'lg:grid-cols-12' : ''}`}>
        <div className={`hx-card overflow-hidden rounded-xl ${inspectorOpen ? 'lg:col-span-8' : ''}`}>
          <div className="terminal-grid relative overflow-x-auto">
            <svg
              ref={svgRef}
              viewBox="0 0 900 480"
              className="block h-auto min-w-[640px] w-full select-none touch-none"
              onPointerMove={onSvgPointerMove}
              onPointerUp={onSvgPointerUp}
              onPointerLeave={onSvgPointerUp}
              role="img"
              aria-label="Interactive Packet Tracer topology canvas"
            >
              {/* Links */}
              {topology.links.map((l) => {
                const a = nodeById[l.a];
                const b = nodeById[l.b];
                if (!a || !b) return null;
                const meta = CABLE_META[l.type] || CABLE_TYPES[0];
                const isSel = selectedLinkId === l.id;
                const isDown = l.status === 'down';
                const isFlapLink = Boolean(l.bgpFlap && bgpState.isFlapping);
                const isActiveBgpBest =
                  bgpState.hasBgp &&
                  bgpState.recovered &&
                  (l.id === bgpState.activeLinkId ||
                    (bgpState.bestPath === 'AS65002' && (l.a === 'ispb' || l.b === 'ispb')) ||
                    (bgpState.bestPath === 'AS65001' && (l.a === 'ispa' || l.b === 'ispa')));
                const inPath =
                  traceResult?.path?.some((_, idx) => {
                    const p = traceResult.path;
                    return (p[idx] === l.a && p[idx + 1] === l.b) || (p[idx] === l.b && p[idx + 1] === l.a);
                  }) || false;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                const strokeColor = isDown
                  ? '#F87171'
                  : isFlapLink
                    ? flapBurstIsWithdraw ? '#F87171' : '#FBBF24'
                    : isSel
                      ? '#D9F269'
                      : inPath
                        ? traceResult.ok ? '#34D399' : '#FBBF24'
                        : isActiveBgpBest
                          ? '#34D399'
                          : meta.color;
                return (
                  <g
                    key={l.id}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedLinkId(l.id);
                      setSelectedNodeId(null);
                    }}
                  >
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="18" />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={strokeColor}
                      strokeWidth={isSel || inPath || isFlapLink || isActiveBgpBest ? 3.6 : 2.2}
                      strokeDasharray={isDown ? '4 6' : isFlapLink ? '8 5' : meta.dash}
                      opacity={isDown ? 0.85 : 0.88}
                    />
                    <rect
                      x={mx - (isFlapLink ? 44 : 34)}
                      y={my - 11}
                      width={isFlapLink ? 88 : 68}
                      height="20"
                      rx="10"
                      fill="#070D19"
                      stroke={isDown || isFlapLink ? strokeColor : 'rgba(148,163,184,0.28)'}
                      strokeWidth="1"
                    />
                    <text
                      x={mx}
                      y={my + 2.5}
                      textAnchor="middle"
                      fill={isDown ? '#FCA5A5' : isFlapLink ? strokeColor : '#94A3B8'}
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={isFlapLink ? '700' : '400'}
                    >
                      {isDown
                        ? 'DOWN'
                        : isFlapLink
                          ? (flapBurstIsWithdraw ? 'BGP WITHDRAW' : 'BGP UPDATE')
                          : `${l.mtu}B · ${l.latencyMs}ms`}
                    </text>
                  </g>
                );
              })}

              {/* Animated BGP UPDATE / WITHDRAW Burst Pill on Flapping Link */}
              {flapLink && bgpState.isFlapping && !prefersReduced && (() => {
                const a = nodeById[flapLink.a];
                const b = nodeById[flapLink.b];
                if (!a || !b) return null;
                const t = flapBurstIsWithdraw ? 0.32 : 0.68;
                const bx = a.x + (b.x - a.x) * t;
                const by = a.y + (b.y - a.y) * t - 26;
                return (
                  <g pointerEvents="none">
                    <rect
                      x={bx - 36}
                      y={by - 10}
                      width="72"
                      height="18"
                      rx="9"
                      fill={flapBurstIsWithdraw ? '#F87171' : '#FBBF24'}
                    />
                    <text
                      x={bx}
                      y={by + 2.5}
                      textAnchor="middle"
                      fill="#070D19"
                      fontSize="8"
                      fontWeight="800"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {flapBurstIsWithdraw ? 'WITHDRAW' : 'UPDATE'}
                    </text>
                  </g>
                );
              })()}

              {/* Animated Packet Pulse */}
              {activePulseNode && (
                <g pointerEvents="none">
                  <circle
                    cx={activePulseNode.x}
                    cy={activePulseNode.y - 42}
                    r="9"
                    fill={traceResult.ok ? '#34D399' : '#F87171'}
                    opacity="0.92"
                  />
                  <text x={activePulseNode.x} y={activePulseNode.y - 54} textAnchor="middle" fill="#F1F5F9" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {protocol}
                  </text>
                </g>
              )}

              {/* Nodes */}
              {topology.nodes.map((n) => {
                const isSel = selectedNodeId === n.id || connectStartId === n.id;
                const col = DEV_COLOR[n.type] || '#22D3EE';
                return (
                  <g
                    key={n.id}
                    transform={`translate(${n.x}, ${n.y})`}
                    style={{ cursor: connectMode ? 'crosshair' : 'grab' }}
                    onPointerDown={(e) => onNodePointerDown(e, n)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (connectMode) handleNodeClick(n.id);
                    }}
                  >
                    {n.bgp?.asn && (
                      <g transform="translate(0, -40)">
                        <rect x="-28" y="-9" width="56" height="16" rx="8" fill="#070D19" stroke={n.bgp.role === 'primary-flap' && bgpState.isFlapping ? '#F87171' : '#A855F7'} strokeWidth="1" />
                        <text x="0" y="2" textAnchor="middle" fill={n.bgp.role === 'primary-flap' && bgpState.isFlapping ? '#FCA5A5' : '#D8B4FE'} fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          AS{n.bgp.asn}
                        </text>
                      </g>
                    )}
                    <rect
                      x="-56"
                      y="-30"
                      width="112"
                      height="60"
                      rx="14"
                      fill="#0E172A"
                      stroke={isSel ? '#D9F269' : col}
                      strokeWidth={isSel ? 2.6 : 1.5}
                    />
                    <text x="0" y="-10" textAnchor="middle" fill={col} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      {n.type.toUpperCase()}
                    </text>
                    <text x="0" y="6" textAnchor="middle" fill="#F1F5F9" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
                      {n.name.slice(0, 16)}
                    </text>
                    <text x="0" y="21" textAnchor="middle" fill="#94A3B8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                      {n.ip}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Packet Simulation Bar */}
          <div className="border-t border-slate-400/15 bg-[#0A1222] p-3.5 sm:p-4 space-y-3">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 items-end">
              <SelectField label="Source" value={srcId} onChange={setSrcId} options={topology.nodes.map((n) => [n.id, `${n.name} (${n.ip})`])} />
              <SelectField label="Destination" value={dstId} onChange={setDstId} options={topology.nodes.map((n) => [n.id, `${n.name} (${n.ip})`])} />
              <SelectField label="Protocol" value={protocol} onChange={setProtocol} options={[['ICMP', 'ICMP Ping'], ['TCP', 'TCP 3-Way'], ['DNS', 'DNS Query'], ['HTTP', 'HTTP / TLS']]} />
              <div>
                <label className="block font-mono text-[9.5px] uppercase tracking-wider text-[#94A3B8]">
                  {protocol === 'DNS' ? 'Hostname' : 'Payload (B)'}
                </label>
                {protocol === 'DNS' ? (
                  <input value={dnsHost} onChange={(e) => setDnsHost(e.target.value)} className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-400/20 bg-[#070D19] px-2.5 font-mono text-xs text-white" />
                ) : (
                  <input type="number" min={64} max={9000} value={payloadSize} onChange={(e) => setPayloadSize(Number(e.target.value) || 64)} className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-400/20 bg-[#070D19] px-2.5 font-mono text-xs text-white" />
                )}
              </div>
              <button type="button" onClick={runTrace} className="hx-btn-lime inline-flex min-h-[40px] items-center justify-center gap-1.5 px-4 text-xs font-bold">
                <Play className="h-3.5 w-3.5 fill-current" /> Trace Packet
              </button>
            </div>

            {traceResult && (
              <div className={`rounded-xl border p-3 space-y-2 ${traceResult.ok ? 'border-[#34D399]/45 bg-[#34D399]/8' : 'border-[#F87171]/45 bg-[#F87171]/8'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span className={`inline-flex items-center gap-1.5 font-mono ${traceResult.ok ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                    {traceResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {traceResult.ok ? `DELIVERED · ${traceResult.reason}` : `DROPPED · ${traceResult.reason}`}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#94A3B8]">Total RTT: {traceResult.totalLatencyMs}ms</span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[10.5px]">
                  {traceResult.logs.map((lg, i) => (
                    <div key={i} className={lg.tone === 'error' ? 'text-[#FCA5A5]' : lg.tone === 'warn' ? 'text-[#FCD34D]' : lg.tone === 'crypto' ? 'text-[#D8B4FE]' : lg.tone === 'ok' ? 'text-[#6EE7B7]' : 'text-[#67E8F9]'}>
                      <Terminal className="mr-1.5 inline h-3 w-3 opacity-70" />{lg.msg}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Inspector Drawer (Desktop) / Slide-Up Bottom Sheet (Mobile <768px) */}
        {inspectorOpen && (
          <aside className="fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-slate-400/25 bg-[#0E172A] p-4 shadow-2xl lg:static lg:col-span-4 lg:max-h-[720px] lg:rounded-xl lg:border">
            <div className="mb-3 flex items-center justify-between border-b border-slate-400/15 pb-2.5">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#22D3EE]">
                {selectedNode ? `Inspector · ${selectedNode.name}` : 'Cable Inspector'}
              </span>
              <button
                type="button"
                aria-label="Close inspector"
                onClick={() => { setSelectedNodeId(null); setSelectedLinkId(null); }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedNode && (
              <NodeInspector
                node={selectedNode}
                edgeBgp={edgeNode?.bgp || null}
                flapLink={flapLink}
                onChange={(patch) => updateNode(selectedNode.id, patch)}
                onChangeEdgeBgp={updateEdgeBgp}
                onToggleFlapPeer={(status) => flapLink && updateLink(flapLink.id, { status })}
                onDelete={() => deleteNode(selectedNode.id)}
              />
            )}
            {selectedLink && (
              <LinkInspector
                link={selectedLink}
                edgeBgp={edgeNode?.bgp || null}
                onChange={(patch) => updateLink(selectedLink.id, patch)}
                onChangeEdgeBgp={updateEdgeBgp}
                onDelete={() => deleteLink(selectedLink.id)}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function BgpControlsPanel({ edgeBgp, flapLink, onChangeEdgeBgp, onToggleFlapPeer }) {
  if (!edgeBgp) return null;
  const rfdWillSuppress = edgeBgp.rfdEnabled && Number(edgeBgp.rfdPenalty) * 2 >= Number(edgeBgp.rfdSuppressThreshold);

  return (
    <div className="space-y-2.5 rounded-xl border border-[#A855F7]/35 bg-[#070D19] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D8B4FE]">
          BGP Route Flap Controls
        </span>
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
            rfdWillSuppress ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-[#FBBF24]/15 text-[#FBBF24]'
          }`}
        >
          {rfdWillSuppress ? 'RFD SUPPRESSING' : 'RFD IDLE'}
        </span>
      </div>

      {/* Route Flap Dampening (RFD) */}
      <label className="flex min-h-[38px] cursor-pointer items-center justify-between rounded-lg border border-slate-400/15 bg-[#0E172A] px-2.5">
        <span className="font-mono text-[10.5px] text-[#E2E8F0]">Route Flap Dampening (RFD)</span>
        <input
          type="checkbox"
          checked={Boolean(edgeBgp.rfdEnabled)}
          onChange={(e) => onChangeEdgeBgp({ rfdEnabled: e.target.checked })}
          className="accent-[#34D399]"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <Field
          label="Penalty / Flap"
          type="number"
          value={edgeBgp.rfdPenalty}
          onChange={(v) => onChangeEdgeBgp({ rfdPenalty: Math.max(100, Math.min(3000, Number(v) || 1000)) })}
        />
        <Field
          label="Suppress Threshold"
          type="number"
          value={edgeBgp.rfdSuppressThreshold}
          onChange={(v) => onChangeEdgeBgp({ rfdSuppressThreshold: Math.max(500, Math.min(6000, Number(v) || 2000)) })}
        />
      </div>

      {/* Traffic Engineering: Local Preference + AS-Path Prepend */}
      <div className="grid grid-cols-2 gap-2">
        <Field
          label="ISP-A Local-Pref"
          type="number"
          value={edgeBgp.localPrefA}
          onChange={(v) => onChangeEdgeBgp({ localPrefA: Math.max(0, Math.min(500, Number(v) || 0)) })}
        />
        <Field
          label="ISP-B Local-Pref"
          type="number"
          value={edgeBgp.localPrefB}
          onChange={(v) => onChangeEdgeBgp({ localPrefB: Math.max(0, Math.min(500, Number(v) || 0)) })}
        />
      </div>

      <Field
        label="AS-Path Prepend (AS65001 ×N)"
        type="number"
        value={edgeBgp.asPathPrependA}
        onChange={(v) => onChangeEdgeBgp({ asPathPrependA: Math.max(0, Math.min(5, Number(v) || 0)) })}
      />

      {flapLink && onToggleFlapPeer && (
        <button
          type="button"
          onClick={() => onToggleFlapPeer(flapLink.status === 'down' ? 'up' : 'down')}
          className={`flex min-h-[38px] w-full items-center justify-center rounded-lg border font-mono text-[10.5px] font-bold transition ${
            flapLink.status === 'down'
              ? 'border-[#34D399]/50 bg-[#34D399]/12 text-[#6EE7B7]'
              : 'border-[#FBBF24]/50 bg-[#FBBF24]/12 text-[#FEF3C7]'
          }`}
        >
          {flapLink.status === 'down' ? 'Re-enable ISP-A Peer Link' : 'Shut Down / Drain Flapping ISP-A Peer'}
        </button>
      )}
    </div>
  );
}

function NodeInspector({ node, edgeBgp, flapLink, onChange, onChangeEdgeBgp, onToggleFlapPeer, onDelete }) {
  const [newAclAction, setNewAclAction] = useState('deny');
  const [newAclProto, setNewAclProto] = useState('HTTP');
  const [newHost, setNewHost] = useState('');
  const [newIp, setNewIp] = useState('');

  const showBgp = Boolean(edgeBgp && (node.bgp?.asn === 65000 || node.bgp?.asn === 65001 || node.bgp?.asn === 65002));

  return (
    <div className="space-y-3 text-xs">
      {showBgp && (
        <BgpControlsPanel
          edgeBgp={edgeBgp}
          flapLink={flapLink}
          onChangeEdgeBgp={onChangeEdgeBgp}
          onToggleFlapPeer={onToggleFlapPeer}
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        <Field label="Label" value={node.name} onChange={(v) => onChange({ name: v })} />
        <Field label="VLAN ID" type="number" value={node.vlan ?? 1} onChange={(v) => onChange({ vlan: Number(v) || 1 })} />
      </div>
      <Field label="IPv4 Address" value={node.ip} onChange={(v) => onChange({ ip: v })} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Subnet Mask" value={node.mask} onChange={(v) => onChange({ mask: v })} />
        <Field label="Default Gateway" value={node.gateway || ''} onChange={(v) => onChange({ gateway: v })} />
      </div>
      <Field label="MAC Address" value={node.mac || ''} onChange={(v) => onChange({ mac: v })} />

      {(node.type === 'router' || node.type === 'firewall') && (
        <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg border border-slate-400/15 bg-[#070D19] px-3">
          <span className="font-mono text-[11px] text-[#CBD5E1]">Enable NAT Overload</span>
          <input type="checkbox" checked={Boolean(node.nat)} onChange={(e) => onChange({ nat: e.target.checked })} className="accent-[#22D3EE]" />
        </label>
      )}

      {node.type === 'firewall' && (
        <div className="space-y-2 border-t border-slate-400/15 pt-2.5">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F87171]">Firewall ACLs</div>
          {(node.acls || []).map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#070D19] px-2.5 py-1.5 font-mono text-[10.5px]">
              <span className={r.action === 'deny' ? 'text-[#FCA5A5]' : 'text-[#6EE7B7]'}>
                {r.action.toUpperCase()} {r.proto}{r.port ? `:${r.port}` : ''}
              </span>
              <button
                type="button"
                onClick={() => onChange({ acls: node.acls.filter((x) => x.id !== r.id) })}
                className="text-[#64748B] hover:text-[#F87171]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-1.5">
            <select value={newAclAction} onChange={(e) => setNewAclAction(e.target.value)} className="rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1.5 font-mono text-[10.5px] text-white">
              <option value="allow">allow</option>
              <option value="deny">deny</option>
            </select>
            <select value={newAclProto} onChange={(e) => setNewAclProto(e.target.value)} className="flex-1 rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1.5 font-mono text-[10.5px] text-white">
              <option>HTTP</option><option>ICMP</option><option>DNS</option><option>TCP</option><option>ANY</option>
            </select>
            <button
              type="button"
              onClick={() => onChange({ acls: [...(node.acls || []), { id: `acl-${Date.now()}`, action: newAclAction, proto: newAclProto, port: newAclProto === 'HTTP' || newAclProto === 'TCP' ? 443 : newAclProto === 'DNS' ? 53 : 0 }] })}
              className="rounded-lg bg-[#22D3EE] px-2.5 py-1.5 font-bold text-[#070D19]"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {node.type === 'dns' && (
        <div className="space-y-2 border-t border-slate-400/15 pt-2.5">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">DNS A-Records</div>
          {(node.dnsRecords || []).map((rec) => (
            <div key={rec.host} className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#070D19] px-2.5 py-1.5 font-mono text-[10.5px]">
              <span className="truncate text-[#CBD5E1]">{rec.host} → {rec.ip}</span>
              <button type="button" onClick={() => onChange({ dnsRecords: node.dnsRecords.filter((x) => x.host !== rec.host) })} className="text-[#64748B] hover:text-[#F87171]">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-1.5">
            <input value={newHost} onChange={(e) => setNewHost(e.target.value)} placeholder="host.lab" className="rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1.5 font-mono text-[10.5px] text-white" />
            <input value={newIp} onChange={(e) => setNewIp(e.target.value)} placeholder="198.51.100.40" className="rounded-lg border border-slate-400/20 bg-[#070D19] px-2 py-1.5 font-mono text-[10.5px] text-white" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newHost.trim() || !newIp.trim()) return;
              onChange({ dnsRecords: [...(node.dnsRecords || []), { host: newHost.trim(), ip: newIp.trim() }] });
              setNewHost('');
              setNewIp('');
            }}
            className="w-full rounded-lg bg-[#FBBF24] py-1.5 font-bold text-[#070D19]"
          >
            Add A-Record
          </button>
        </div>
      )}

      <button type="button" onClick={onDelete} className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 font-semibold text-[#FCA5A5] hover:bg-[#F87171]/20">
        <Trash2 className="h-3.5 w-3.5" /> Delete Device
      </button>
    </div>
  );
}

function LinkInspector({ link, edgeBgp, onChange, onChangeEdgeBgp, onDelete }) {
  return (
    <div className="space-y-3 text-xs">
      {link.bgpFlap && edgeBgp && (
        <BgpControlsPanel
          edgeBgp={edgeBgp}
          flapLink={link}
          onChangeEdgeBgp={onChangeEdgeBgp}
          onToggleFlapPeer={(status) => onChange({ status })}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <SelectField label="Cable Type" value={link.type} onChange={(v) => onChange({ type: v })} options={CABLE_TYPES.map((c) => [c.id, c.label])} />
        <SelectField label="Link Status" value={link.status} onChange={(v) => onChange({ status: v })} options={[['up', 'UP (Healthy)'], ['down', 'DOWN (Cut)']]} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="MTU (B)" type="number" value={link.mtu} onChange={(v) => onChange({ mtu: Math.max(576, Math.min(9000, Number(v) || 1500)) })} />
        <Field label="Latency (ms)" type="number" value={link.latencyMs} onChange={(v) => onChange({ latencyMs: Math.max(0, Math.min(500, Number(v) || 0)) })} />
        <Field label="Loss (%)" type="number" value={link.lossPct} onChange={(v) => onChange({ lossPct: Math.max(0, Math.min(100, Number(v) || 0)) })} />
      </div>
      <button type="button" onClick={onDelete} className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 font-semibold text-[#FCA5A5] hover:bg-[#F87171]/20">
        <Trash2 className="h-3.5 w-3.5" /> Remove Cable
      </button>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="block font-mono text-[9.5px] uppercase tracking-wider text-[#94A3B8]">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-400/20 bg-[#070D19] px-2.5 font-mono text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block font-mono text-[9.5px] uppercase tracking-wider text-[#94A3B8]">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-400/20 bg-[#070D19] px-2.5 font-mono text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
      >
        {options.map(([v, lbl]) => (
          <option key={v} value={v}>{lbl}</option>
        ))}
      </select>
    </div>
  );
}
