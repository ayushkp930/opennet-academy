import { useMemo, useState } from 'react';
import { calculateSubnet } from '../utils/subnet.js';

const PRESETS = [
  ['192.168.10.42', 26],
  ['10.40.0.0', 22],
  ['172.16.5.1', 30],
  ['10.0.0.0', 31],
];

export default function SubnetCalculator() {
  const [ip, setIp] = useState('192.168.10.42');
  const [cidr, setCidr] = useState(26);
  const res = useMemo(() => calculateSubnet(ip, cidr), [ip, cidr]);

  const colorBits = (bin, prefix) => {
    let idx = 0;
    return bin.split('.').map((oct, oi) => (
      <span key={oi}>
        {oi > 0 && <span className="mx-0.5 text-slate-600">.</span>}
        {oct.split('').map((b, bi) => {
          const net = idx < prefix;
          idx += 1;
          return (
            <span key={bi} className={net ? 'text-cyan-300 font-semibold' : 'text-emerald-300'}>
              {b}
            </span>
          );
        })}
      </span>
    ));
  };

  return (
    <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Interactive IPv4 Subnet Calculator</h2>
          <p className="text-xs text-slate-400">Practice binary boundaries, CIDR masks, wildcards, and usable ranges live.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map(([pIp, pCidr]) => (
            <button
              key={`${pIp}/${pCidr}`}
              type="button"
              onClick={() => { setIp(pIp); setCidr(pCidr); }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
            >
              {pIp}/{pCidr}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="on-calc-ip" className="font-mono text-[11px] uppercase tracking-wider text-slate-400">IPv4 Address</label>
          <input
            id="on-calc-ip"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/85 px-4 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div>
          <div className="flex justify-between font-mono text-[11px] uppercase tracking-wider text-slate-400">
            <label htmlFor="on-calc-cidr">CIDR Prefix</label>
            <span className="text-cyan-300 font-bold">/{cidr}</span>
          </div>
          <input
            id="on-calc-cidr"
            type="range"
            min="0"
            max="32"
            value={cidr}
            onChange={(e) => setCidr(Number(e.target.value))}
            className="open-range mt-4 w-full"
          />
        </div>
      </div>

      {!res.valid ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{res.error}</div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Network ID', `${res.network}/${res.cidr}`, 'text-cyan-300'],
              ['Broadcast', res.broadcast, 'text-amber-300'],
              ['Subnet Mask', res.mask, 'text-white'],
              ['Wildcard', res.wildcard, 'text-indigo-300'],
              ['First Usable', res.first, 'text-emerald-300'],
              ['Last Usable', res.last, 'text-emerald-300'],
              ['Usable Hosts', res.usable.toLocaleString(), 'text-cyan-300'],
              ['Scope', res.scope, 'text-slate-200'],
            ].map(([k, v, cls]) => (
              <div key={k} className="rounded-xl border border-slate-800 bg-slate-950/65 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{k}</div>
                <div className={`mt-1 truncate font-mono text-xs font-bold sm:text-sm ${cls}`}>{v}</div>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050811] p-4 font-mono text-xs space-y-1.5">
            <div className="flex justify-between gap-4 min-w-[360px]">
              <span className="text-slate-500">IP</span>
              <span>{colorBits(res.ipBinary, res.cidr)}</span>
            </div>
            <div className="flex justify-between gap-4 min-w-[360px]">
              <span className="text-slate-500">Mask</span>
              <span>{colorBits(res.maskBinary, res.cidr)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
