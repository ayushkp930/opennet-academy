import { isValidIpv4, ipToInt } from './subnet.js';

export const PROTO_PORT = {
  ICMP: 0,
  TCP: 443,
  DNS: 53,
  HTTP: 443,
};

function sameSubnet(ipA, ipB, maskStr) {
  if (!isValidIpv4(ipA) || !isValidIpv4(ipB) || !isValidIpv4(maskStr)) return false;
  const mask = ipToInt(maskStr);
  return ((ipToInt(ipA) & mask) >>> 0) === ((ipToInt(ipB) & mask) >>> 0);
}

/**
 * Evaluates live BGP Route Flap health, dampening (RFD), Local Preference,
 * AS-Path Prepending, and peer availability across a multi-AS topology.
 */
export function evaluateBgpFlapState(topology, flapInjected = true) {
  const nodes = topology?.nodes || [];
  const links = topology?.links || [];
  const flapLink = links.find((l) => l.bgpFlap);
  const edge = nodes.find((n) => n.bgp?.asn === 65000 || n.bgp?.role === 'edge');
  const ispA = nodes.find((n) => n.bgp?.asn === 65001 || n.id === 'ispa');
  const ispB = nodes.find((n) => n.bgp?.asn === 65002 || n.id === 'ispb');

  if (!flapLink || !edge) {
    return {
      hasBgp: false,
      isFlapping: false,
      status: 'healthy',
      churnPerMin: 0,
      cpuPct: 14,
      bestPath: 'DEFAULT',
      activeLinkId: null,
      preferredPeerId: null,
      flapLinkId: null,
      asPathA: '',
      asPathB: '',
      fixReason: '',
      recovered: true,
    };
  }

  const bgp = edge.bgp || {};
  const rfdEnabled = Boolean(bgp.rfdEnabled);
  const penalty = Number(bgp.rfdPenalty) || 1000;
  const threshold = Number(bgp.rfdSuppressThreshold) || 2000;
  const localPrefA = Number(bgp.localPrefA ?? 120);
  const localPrefB = Number(bgp.localPrefB ?? 100);
  const prependA = Math.max(0, Number(bgp.asPathPrependA) || 0);

  const linkA = flapLink;
  const linkB = links.find(
    (l) => ispB && ((l.a === edge.id && l.b === ispB.id) || (l.b === edge.id && l.a === ispB.id)),
  );
  const linkAUp = linkA.status === 'up';
  const linkBUp = Boolean(linkB && linkB.status === 'up');

  const asPathA = `65000 ${Array(prependA + 1).fill('65001').join(' ')} 65100`;
  const asPathB = '65000 65002 65100';

  if (!linkAUp && !linkBUp) {
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'outage',
      churnPerMin: 0,
      cpuPct: 22,
      bestPath: 'NONE',
      activeLinkId: null,
      preferredPeerId: null,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: 'Both ISP-A (AS65001) and ISP-B (AS65002) uplinks are DOWN — restore ISP-B!',
      recovered: false,
    };
  }

  // RFD suppresses flapping peer after 2 consecutive flaps when 2 * penalty >= suppress threshold
  const rfdSuppressesA = rfdEnabled && penalty * 2 >= threshold;
  const localPrefPrefersB = localPrefB > localPrefA;
  const asPathPrefersB = localPrefB === localPrefA && prependA >= 2;
  const drainedA = !linkAUp && linkBUp;

  if (!flapInjected) {
    const preferB = linkBUp && (!linkAUp || localPrefPrefersB || asPathPrefersB);
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'healthy',
      churnPerMin: 0,
      cpuPct: 14,
      bestPath: preferB ? 'AS65002' : 'AS65001',
      activeLinkId: preferB ? linkB?.id : linkA.id,
      preferredPeerId: preferB ? ispB?.id : ispA?.id,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: 'Healthy baseline — zero BGP withdrawals.',
      recovered: true,
    };
  }

  // Flapping IS injected on ISP-A: evaluate mitigations
  if (drainedA) {
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'drained',
      churnPerMin: 0,
      cpuPct: 16,
      bestPath: 'AS65002',
      activeLinkId: linkB.id,
      preferredPeerId: ispB.id,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: 'Flapping peer ISP-A (AS65001) shut down cleanly; traffic locked on ISP-B (AS65002).',
      recovered: true,
    };
  }

  if (rfdSuppressesA && linkBUp) {
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'dampened',
      churnPerMin: 0,
      cpuPct: 18,
      bestPath: 'AS65002',
      activeLinkId: linkB.id,
      preferredPeerId: ispB.id,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: `RFD suppressed AS65001 (penalty ${penalty * 2} ≥ suppress ${threshold}); traffic locked on AS65002.`,
      recovered: true,
    };
  }

  if (localPrefPrefersB && linkBUp) {
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'shifted',
      churnPerMin: 0,
      cpuPct: 17,
      bestPath: 'AS65002',
      activeLinkId: linkB.id,
      preferredPeerId: ispB.id,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: `Local-Pref shifted best path to ISP-B (LP ${localPrefB} > ISP-A LP ${localPrefA}).`,
      recovered: true,
    };
  }

  if (asPathPrefersB && linkBUp) {
    return {
      hasBgp: true,
      isFlapping: false,
      status: 'shifted',
      churnPerMin: 0,
      cpuPct: 19,
      bestPath: 'AS65002',
      activeLinkId: linkB.id,
      preferredPeerId: ispB.id,
      flapLinkId: linkA.id,
      asPathA,
      asPathB,
      fixReason: `AS-Path Prepend (×${prependA} on AS65001) shifted best path to shorter AS65002.`,
      recovered: true,
    };
  }

  // Still flapping unmitigated!
  return {
    hasBgp: true,
    isFlapping: true,
    status: 'flapping',
    churnPerMin: Number(linkA.flapRatePerMin) || 18,
    cpuPct: 86,
    bestPath: 'OSCILLATING',
    activeLinkId: linkA.id,
    preferredPeerId: ispA?.id || null,
    flapLinkId: linkA.id,
    asPathA,
    asPathB,
    fixReason: rfdEnabled
      ? `RFD enabled but threshold too high (2×${penalty} < ${threshold}). Lower suppress threshold or shift via Local-Pref / Prepend / Drain ISP-A.`
      : 'Unmitigated BGP Route Flap on ISP-A (AS65001) — enable RFD, shift Local-Pref to ISP-B, prepend AS65001, or drain ISP-A.',
    recovered: false,
  };
}

/**
 * Deterministic BFS + Policy-Aware Packet Tracer Engine.
 * Evaluates learner-edited IPv4s, Gateways, VLANs, Link Up/Down, MTU, Loss %,
 * Firewall ACLs (top-down first-match), DNS A-Records, and BGP Route Flap state hop-by-hop.
 */
export function tracePacket(
  topology,
  { srcId, dstId, protocol = 'ICMP', payloadSize = 1400, hostname = 'app.opennet.lab', flapInjected = false, forceReconvergeDrop = false },
) {
  const nodes = topology?.nodes || [];
  const links = topology?.links || [];
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const src = nodeById[srcId];
  const dst = nodeById[dstId];
  const logs = [];
  const port = PROTO_PORT[protocol] ?? 0;

  if (!src || !dst) {
    return { ok: false, path: [], hops: [], totalLatencyMs: 0, reason: 'Select valid Source and Destination nodes.', logs: [{ tone: 'error', msg: 'Missing source or destination endpoint.' }] };
  }
  if (src.id === dst.id) {
    return { ok: true, path: [src.id], hops: [{ nodeId: src.id, label: src.name, status: 'pass', detail: 'Loopback delivery' }], totalLatencyMs: 0, reason: 'Loopback OK', logs: [{ tone: 'ok', msg: `Loopback check passed on ${src.name} (127.0.0.1).` }] };
  }
  if (!isValidIpv4(src.ip) || !isValidIpv4(dst.ip)) {
    return {
      ok: false,
      path: [src.id],
      hops: [{ nodeId: src.id, label: src.name, status: 'drop', detail: 'Invalid IPv4 header' }],
      totalLatencyMs: 0,
      reason: 'Invalid IPv4 address',
      logs: [{ tone: 'error', msg: `DROP: Invalid IPv4 config (${src.ip || 'empty'} → ${dst.ip || 'empty'}).` }],
    };
  }

  const bgpState = evaluateBgpFlapState(topology, flapInjected);

  // BFS ignoring down links (and skipping flapping ISP-A link when BGP best-path locked onto ISP-B)
  const findPath = (allowDown, avoidLinkId = null) => {
    const q = [[src.id]];
    const seen = new Set([src.id]);
    while (q.length > 0) {
      const p = q.shift();
      const cur = p[p.length - 1];
      if (cur === dst.id) return p;
      for (const l of links) {
        if (!allowDown && l.status === 'down') continue;
        if (avoidLinkId && l.id === avoidLinkId) continue;
        const next = l.a === cur ? l.b : l.b === cur ? l.a : null;
        if (next && !seen.has(next)) {
          seen.add(next);
          q.push([...p, next]);
        }
      }
    }
    return null;
  };

  let avoidLinkId = null;
  if (bgpState.hasBgp && bgpState.bestPath === 'AS65002' && bgpState.flapLinkId) {
    avoidLinkId = bgpState.flapLinkId;
  }

  let path = findPath(false, avoidLinkId) || findPath(false, null);
  if (!path) {
    const fallback = findPath(true, null);
    if (!fallback) {
      return {
        ok: false,
        path: [src.id],
        hops: [{ nodeId: src.id, label: src.name, status: 'drop', detail: 'No physical path' }],
        totalLatencyMs: 0,
        reason: 'No route to host (disconnected)',
        logs: [{ tone: 'error', msg: `DROP [${src.name}]: No route to host — connect devices with a cable.` }],
      };
    }
    path = fallback;
  }

  // Check L3 gateway configuration when source and destination are on different subnets
  const crossSubnet = !sameSubnet(src.ip, dst.ip, src.mask || '255.255.255.0');
  if (crossSubnet && src.type !== 'cloud' && !isValidIpv4(src.gateway)) {
    return {
      ok: false,
      path: [src.id],
      hops: [{ nodeId: src.id, label: src.name, status: 'drop', detail: 'Missing default gateway' }],
      totalLatencyMs: 0,
      reason: 'No default gateway for remote subnet',
      logs: [{ tone: 'error', msg: `DROP [${src.name}]: ${dst.ip} is off-subnet and no valid Default Gateway is set.` }],
    };
  }

  if (crossSubnet && src.gateway && path.length >= 2) {
    const gwCandidate = nodes.find((n) => (n.type === 'router' || n.type === 'firewall') && path.includes(n.id));
    if (gwCandidate && src.type === 'pc' && gwCandidate.ip !== src.gateway) {
      logs.push({ tone: 'error', msg: `DROP [${src.name}]: Gateway ${src.gateway} unreachable (expected router IP ${gwCandidate.ip}).` });
      return {
        ok: false,
        path: [src.id],
        hops: [{ nodeId: src.id, label: src.name, status: 'drop', detail: `Bad gateway ${src.gateway}` }],
        totalLatencyMs: 0,
        reason: `Unreachable gateway (${src.gateway})`,
        logs,
      };
    }
  }

  const hops = [];
  let totalLatencyMs = 0;
  let ttl = 64;
  logs.push({ tone: 'packet', msg: `TX [${src.name}] ${protocol} ${src.ip} → ${dst.ip} (${payloadSize}B, TTL=${ttl})` });
  hops.push({ nodeId: src.id, label: src.name, status: 'pass', detail: `${src.ip} (VLAN ${src.vlan || 1})` });

  for (let i = 0; i < path.length - 1; i += 1) {
    const cur = nodeById[path[i]];
    const next = nodeById[path[i + 1]];
    const link = links.find((l) => (l.a === cur.id && l.b === next.id) || (l.a === next.id && l.b === cur.id));
    if (!link) continue;

    if (link.status === 'down') {
      logs.push({ tone: 'error', msg: `DROP [${cur.name} → ${next.name}]: Link status is DOWN (carrier lost).` });
      hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: 'Link DOWN' });
      return { ok: false, path: path.slice(0, i + 2), hops, totalLatencyMs, reason: `Link DOWN (${cur.name} ↔ ${next.name})`, logs };
    }

    if (link.bgpFlap && bgpState.isFlapping && (forceReconvergeDrop || flapInjected)) {
      logs.push({ tone: 'warn', msg: `BGP WITHDRAW [${cur.name} ↔ ${next.name}]: AS65001 prefix withdrawn (${bgpState.churnPerMin} flaps/min, CPU ${bgpState.cpuPct}%).` });
      logs.push({ tone: 'error', msg: `DROP [${cur.name} → ${next.name}]: Reconvergence blackhole while best-path oscillates AS65001 ⇄ AS65002!` });
      hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: 'BGP flap drop' });
      return {
        ok: false,
        path: path.slice(0, i + 2),
        hops,
        totalLatencyMs: totalLatencyMs + 190,
        reason: 'BGP Route Flap reconvergence drop',
        logs,
        bgpState,
      };
    }

    totalLatencyMs += Number(link.latencyMs) || 1;

    if (Number(payloadSize) > (Number(link.mtu) || 1500)) {
      logs.push({ tone: 'warn', msg: `DROP [${cur.name} → ${next.name}]: MTU exceeded (${payloadSize}B > ${link.mtu}B)!` });
      hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: `MTU ${link.mtu}B exceeded` });
      return { ok: false, path: path.slice(0, i + 2), hops, totalLatencyMs, reason: `MTU exceeded (${payloadSize}B > ${link.mtu}B)`, logs };
    }

    if (Number(link.lossPct) >= 100) {
      logs.push({ tone: 'error', msg: `DROP [${cur.name} → ${next.name}]: 100% packet loss on ${link.type} link.` });
      hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: '100% packet loss' });
      return { ok: false, path: path.slice(0, i + 2), hops, totalLatencyMs, reason: 'Packet loss (100%)', logs };
    }
    if (Number(link.lossPct) > 0) {
      logs.push({ tone: 'warn', msg: `WARN [${cur.name} → ${next.name}]: ${link.lossPct}% packet loss (retransmissions likely).` });
    }

    // Direct PC-to-PC / switch VLAN check when same subnet
    if (cur.type === 'switch' && next.type === 'pc' && src.type === 'pc' && !crossSubnet && Number(src.vlan) !== Number(next.vlan)) {
      logs.push({ tone: 'error', msg: `DROP [${cur.name}]: VLAN mismatch (src VLAN ${src.vlan} ≠ dst VLAN ${next.vlan}).` });
      hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: 'VLAN mismatch' });
      return { ok: false, path: path.slice(0, i + 2), hops, totalLatencyMs, reason: `VLAN mismatch (${src.vlan} ≠ ${next.vlan})`, logs };
    }

    if (next.type === 'router' || next.type === 'firewall') {
      ttl -= 1;
      if (next.nat) {
        logs.push({ tone: 'crypto', msg: `NAT [${next.name}]: Translating ${src.ip} via SNAT (TTL=${ttl}).` });
      } else {
        logs.push({ tone: 'packet', msg: `HOP [${next.name}]: Forwarded via ${link.type} (+${link.latencyMs}ms, TTL=${ttl}).` });
      }
    } else {
      logs.push({ tone: 'packet', msg: `HOP [${next.name}]: Arrived via ${link.type} (+${link.latencyMs}ms, MTU ${link.mtu}B).` });
    }

    // Firewall ACL check (top-down first match)
    if (next.type === 'firewall' && Array.isArray(next.acls) && next.acls.length > 0) {
      const rule = next.acls.find(
        (r) =>
          (r.proto === 'ANY' || r.proto === protocol) &&
          (Number(r.port) === 0 || Number(r.port) === port),
      );
      if (rule && rule.action === 'deny') {
        logs.push({ tone: 'error', msg: `ACL DENY [${next.name}]: Rule blocked ${protocol}${port ? `:${port}` : ''}!` });
        hops.push({ nodeId: next.id, label: next.name, status: 'drop', detail: `ACL deny ${protocol}` });
        return { ok: false, path: path.slice(0, i + 2), hops, totalLatencyMs, reason: `ACL deny on ${next.name}`, logs };
      }
      if (rule && rule.action === 'allow') {
        logs.push({ tone: 'ok', msg: `ACL ALLOW [${next.name}]: Permitted ${protocol}${port ? `:${port}` : ''}.` });
      }
    }

    hops.push({ nodeId: next.id, label: next.name, status: 'pass', detail: `${next.ip} (+${link.latencyMs}ms)` });
  }

  // Destination DNS A-record validation
  if (protocol === 'DNS' && dst.type === 'dns') {
    const rec = (dst.dnsRecords || []).find((r) => r.host.toLowerCase() === String(hostname || '').trim().toLowerCase());
    if (!rec) {
      logs.push({ tone: 'warn', msg: `DNS NXDOMAIN [${dst.name}]: No A-record found for "${hostname}".` });
      return { ok: false, path, hops, totalLatencyMs, reason: `DNS NXDOMAIN (${hostname})`, logs };
    }
    logs.push({ tone: 'ok', msg: `DNS ANSWER [${dst.name}]: ${rec.host} → ${rec.ip} (AD=1, ${totalLatencyMs}ms) ✓` });
    return { ok: true, path, hops, totalLatencyMs, reason: `${rec.host} → ${rec.ip}`, logs };
  }

  const endMsg =
    protocol === 'ICMP'
      ? `ECHO REPLY ✓ ${dst.name} (${dst.ip}) replied in ${totalLatencyMs}ms (TTL=${ttl}).`
      : protocol === 'TCP'
        ? `TCP 3-WAY ✓ SYN → SYN-ACK → ACK established with ${dst.name}:443 (${totalLatencyMs}ms).`
        : `HTTP/TLS 200 OK ✓ Delivered cleanly to ${dst.name}:443 (${totalLatencyMs}ms).`;
  if (bgpState.hasBgp && bgpState.recovered) {
    logs.push({
      tone: 'ok',
      msg: `BGP BEST-PATH [${bgpState.bestPath}]: ${bgpState.bestPath === 'AS65002' ? bgpState.asPathB : bgpState.asPathA} · 0 flaps/min · CPU ${bgpState.cpuPct}%`,
    });
  }
  logs.push({ tone: 'ok', msg: endMsg });
  return { ok: true, path, hops, totalLatencyMs, reason: `Delivered (${totalLatencyMs}ms)`, logs, bgpState };
}
