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
 * Deterministic BFS + Policy-Aware Packet Tracer Engine.
 * Evaluates learner-edited IPv4s, Gateways, VLANs, Link Up/Down, MTU, Loss %,
 * Firewall ACLs (top-down first-match), and DNS A-Records hop-by-hop.
 */
export function tracePacket(topology, { srcId, dstId, protocol = 'ICMP', payloadSize = 1400, hostname = 'app.opennet.lab' }) {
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

  // BFS ignoring down links first to find a topological path (or detect link-down shortest path)
  const findPath = (allowDown) => {
    const q = [[src.id]];
    const seen = new Set([src.id]);
    while (q.length > 0) {
      const p = q.shift();
      const cur = p[p.length - 1];
      if (cur === dst.id) return p;
      for (const l of links) {
        if (!allowDown && l.status === 'down') continue;
        const next = l.a === cur ? l.b : l.b === cur ? l.a : null;
        if (next && !seen.has(next)) {
          seen.add(next);
          q.push([...p, next]);
        }
      }
    }
    return null;
  };

  let path = findPath(false);
  if (!path) {
    const fallback = findPath(true);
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
  logs.push({ tone: 'ok', msg: endMsg });
  return { ok: true, path, hops, totalLatencyMs, reason: `Delivered (${totalLatencyMs}ms)`, logs };
}
