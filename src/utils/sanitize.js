/**
 * OWASP Input Sanitization, Prototype Pollution Defense & Safe URL Helpers.
 * Zero HTML injection — all React UI & Canvas/SVG renderers consume plain sanitized text only.
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_DEVICE_TYPES = new Set(['pc', 'switch', 'router', 'firewall', 'dns', 'server', 'cloud']);
const ALLOWED_CABLE_TYPES = new Set(['ethernet', 'fiber', 'wireless']);
const ALLOWED_ACL_ACTIONS = new Set(['allow', 'deny']);
const ALLOWED_ACL_PROTOS = new Set(['HTTP', 'ICMP', 'DNS', 'TCP', 'ANY']);

/**
 * Strips control chars and limits text length cleanly.
 */
export function sanitizeTextInput(raw, maxLen = 160) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Strict Certificate Learner Name sanitizer:
 * Allows Unicode letters, spaces, dots, hyphens, and apostrophes only. Max 80 chars.
 */
export function sanitizeLearnerName(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F<>`"'\\{}[\]|;$^~=*+]/g, '')
    .replace(/[^\p{L}\p{M}\s.'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export function isValidLearnerName(raw) {
  const clean = sanitizeLearnerName(raw);
  return clean.length >= 2 && clean.length <= 80;
}

/**
 * Safe URL validator — permits ONLY https: URLs or safe relative hash/root paths.
 * Blocks javascript:, data:, vbscript:, file:, protocol-relative //, tabs, backslashes.
 */
export function isSafeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001F\\]/.test(trimmed)) return false;
  if (trimmed.startsWith('#/') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Checks recursively for Prototype Pollution keys (`__proto__`, `constructor`, `prototype`).
 */
export function hasForbiddenProtoKeys(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== 'object') return false;
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenProtoKeys(value[key], depth + 1)) return true;
  }
  return false;
}

/**
 * Safe JSON parser rejecting Prototype Pollution keys.
 */
export function safeJsonParse(rawString, maxBytes = 250000) {
  if (typeof rawString !== 'string' || rawString.length > maxBytes) {
    throw new Error('JSON file exceeds maximum allowed size (250 KB).');
  }
  const parsed = JSON.parse(rawString, (key, val) => {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`Rejected forbidden key "${key}" in JSON payload.`);
    }
    return val;
  });
  if (hasForbiddenProtoKeys(parsed)) {
    throw new Error('Rejected unsafe prototype keys in JSON payload.');
  }
  return parsed;
}

/**
 * Strict schema validator for imported Packet Tracer JSON topologies.
 */
export function validateTopologyJson(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Topology root must be a JSON object.');
  }
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.links)) {
    throw new Error('Topology JSON must contain nodes[] and links[] arrays.');
  }
  if (raw.nodes.length === 0 || raw.nodes.length > 40) {
    throw new Error('Topology must contain between 1 and 40 devices.');
  }
  if (raw.links.length > 80) {
    throw new Error('Topology cannot exceed 80 cables.');
  }

  const seenNodeIds = new Set();
  const nodes = raw.nodes.map((n, idx) => {
    if (!n || typeof n !== 'object') throw new Error(`Invalid device at index ${idx}.`);
    const id = sanitizeTextInput(n.id, 40).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id || seenNodeIds.has(id)) throw new Error(`Duplicate or invalid device id at index ${idx}.`);
    seenNodeIds.add(id);

    const type = ALLOWED_DEVICE_TYPES.has(n.type) ? n.type : 'pc';
    const x = Math.max(54, Math.min(846, Number(n.x) || 200));
    const y = Math.max(54, Math.min(426, Number(n.y) || 240));
    const acls = Array.isArray(n.acls)
      ? n.acls.slice(0, 20).map((r, rIdx) => ({
          id: sanitizeTextInput(r?.id || `acl-${rIdx}`, 32).replace(/[^a-zA-Z0-9_-]/g, ''),
          action: ALLOWED_ACL_ACTIONS.has(r?.action) ? r.action : 'deny',
          proto: ALLOWED_ACL_PROTOS.has(r?.proto) ? r.proto : 'ANY',
          port: Math.max(0, Math.min(65535, Number(r?.port) || 0)),
        }))
      : [];
    const dnsRecords = Array.isArray(n.dnsRecords)
      ? n.dnsRecords.slice(0, 20).map((rec) => ({
          host: sanitizeTextInput(rec?.host, 120),
          ip: sanitizeTextInput(rec?.ip, 45),
        })).filter((rec) => rec.host && rec.ip)
      : [];

    const bgp =
      n.bgp && typeof n.bgp === 'object' && !Array.isArray(n.bgp)
        ? {
            asn: Math.max(1, Math.min(4294967295, Number(n.bgp.asn) || 65000)),
            rfdEnabled: Boolean(n.bgp.rfdEnabled),
            rfdPenalty: Math.max(100, Math.min(3000, Number(n.bgp.rfdPenalty) || 1000)),
            rfdSuppressThreshold: Math.max(500, Math.min(6000, Number(n.bgp.rfdSuppressThreshold) || 2000)),
            rfdHalfLifeMin: Math.max(1, Math.min(60, Number(n.bgp.rfdHalfLifeMin) || 15)),
            localPrefA: Math.max(0, Math.min(500, Number(n.bgp.localPrefA) || 100)),
            localPrefB: Math.max(0, Math.min(500, Number(n.bgp.localPrefB) || 100)),
            asPathPrependA: Math.max(0, Math.min(5, Number(n.bgp.asPathPrependA) || 0)),
          }
        : undefined;

    return {
      id,
      type,
      name: sanitizeTextInput(n.name || type.toUpperCase(), 32) || 'Device',
      x: Math.round(x),
      y: Math.round(y),
      ip: sanitizeTextInput(n.ip, 45),
      mask: sanitizeTextInput(n.mask || '255.255.255.0', 45),
      gateway: sanitizeTextInput(n.gateway || '', 45),
      vlan: Math.max(0, Math.min(4094, Number(n.vlan) || 1)),
      nat: Boolean(n.nat),
      mac: sanitizeTextInput(n.mac || '', 24),
      routes: [],
      acls,
      dnsRecords,
      ...(bgp ? { bgp } : {}),
    };
  });

  const links = raw.links.map((l, idx) => {
    if (!l || typeof l !== 'object') throw new Error(`Invalid link at index ${idx}.`);
    const a = sanitizeTextInput(l.a, 40).replace(/[^a-zA-Z0-9_-]/g, '');
    const b = sanitizeTextInput(l.b, 40).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!seenNodeIds.has(a) || !seenNodeIds.has(b) || a === b) {
      throw new Error(`Invalid cable endpoint at index ${idx}.`);
    }
    return {
      id: sanitizeTextInput(l.id || `l-${idx}`, 40).replace(/[^a-zA-Z0-9_-]/g, ''),
      a,
      b,
      type: ALLOWED_CABLE_TYPES.has(l.type) ? l.type : 'ethernet',
      status: l.status === 'down' ? 'down' : 'up',
      mtu: Math.max(576, Math.min(9000, Number(l.mtu) || 1500)),
      latencyMs: Math.max(0, Math.min(500, Number(l.latencyMs) || 2)),
      lossPct: Math.max(0, Math.min(100, Number(l.lossPct) || 0)),
      ...(l.bgpFlap ? { bgpFlap: true, flapRatePerMin: Math.max(0, Math.min(120, Number(l.flapRatePerMin) || 18)) } : {}),
    };
  });

  return {
    id: sanitizeTextInput(raw.id || 'imported-topology', 48).replace(/[^a-zA-Z0-9_-]/g, '') || 'imported',
    name: sanitizeTextInput(raw.name || 'Imported Topology', 60),
    description: sanitizeTextInput(raw.description || '', 180),
    nodes,
    links,
  };
}
