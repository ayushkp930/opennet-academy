export function isValidIpv4(ip) {
  if (typeof ip !== 'string') return false;
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

export function ipToInt(ip) {
  const p = ip.trim().split('.').map(Number);
  return (((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]) >>> 0;
}

export function intToIp(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function intToBinary(n) {
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

export function cidrToMaskInt(cidr) {
  const c = Math.max(0, Math.min(32, Number(cidr)));
  return c === 0 ? 0 : (0xffffffff << (32 - c)) >>> 0;
}

export function getIpScope(ipInt) {
  const o1 = (ipInt >>> 24) & 255;
  const o2 = (ipInt >>> 16) & 255;
  if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) {
    return 'Private (RFC 1918)';
  }
  if (o1 === 100 && o2 >= 64 && o2 <= 127) return 'CGNAT (RFC 6598)';
  if (o1 === 127) return 'Loopback';
  if (o1 === 169 && o2 === 254) return 'Link-Local / APIPA';
  if (o1 >= 224 && o1 <= 239) return 'Multicast';
  return 'Public Routable';
}

export function calculateSubnet(ip, cidrInput) {
  if (!isValidIpv4(ip)) return { valid: false, error: 'Enter a valid IPv4 address.' };
  const cidr = Number(cidrInput);
  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    return { valid: false, error: 'Prefix must be /0 to /32.' };
  }
  const ipInt = ipToInt(ip);
  const maskInt = cidrToMaskInt(cidr);
  const wildcardInt = (~maskInt) >>> 0;
  const netInt = (ipInt & maskInt) >>> 0;
  const bcastInt = (netInt | wildcardInt) >>> 0;
  const total = Math.pow(2, 32 - cidr);
  const usable = cidr === 32 ? 1 : cidr === 31 ? 2 : Math.max(0, total - 2);
  const first = cidr >= 31 ? intToIp(netInt) : intToIp((netInt + 1) >>> 0);
  const last = cidr >= 31 ? intToIp(bcastInt) : intToIp((bcastInt - 1) >>> 0);
  return {
    valid: true,
    ip: intToIp(ipInt),
    cidr,
    network: intToIp(netInt),
    broadcast: intToIp(bcastInt),
    mask: intToIp(maskInt),
    wildcard: intToIp(wildcardInt),
    first,
    last,
    total,
    usable,
    scope: getIpScope(ipInt),
    ipBinary: intToBinary(ipInt),
    maskBinary: intToBinary(maskInt),
  };
}
