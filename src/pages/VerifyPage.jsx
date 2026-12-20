import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, CloudOff, Search, ShieldCheck, ShieldX } from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { verifyMasterCertificate } from '../utils/certificateService.js';
import { scoreToGrade } from '../utils/progress.js';

export default function VerifyPage() {
  const { certId } = useParams();
  const navigate = useNavigate();
  const { state, cloudEnabled } = useOpenNet();
  const [input, setInput] = useState(certId || '');
  const [res, setRes] = useState({ status: 'idle', certificate: null });

  useEffect(() => {
    setInput(certId || '');
    if (!certId) {
      setRes({ status: 'idle', certificate: null });
      return undefined;
    }
    let active = true;
    verifyMasterCertificate(certId, state.masterCertificate).then((r) => {
      if (active) setRes(r);
    });
    return () => {
      active = false;
    };
  }, [certId, state.masterCertificate]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-400/10">
            <ShieldCheck className="h-6 w-6 text-cyan-300" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Verify Master Certificate</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Look up any <code className="text-cyan-300">ONA-MASTER-XXXXXX</code> credential ID.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const v = input.trim().toUpperCase();
            if (v) navigate(`/verify/${encodeURIComponent(v)}`);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="ONA-MASTER-XXXXXX"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/85 py-3 pl-10 pr-4 font-mono text-sm uppercase text-white placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 text-sm font-bold text-slate-950"
          >
            Verify
          </button>
        </form>

        {!cloudEnabled && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/8 p-3.5 text-xs text-amber-100">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong>Local Learning Mode:</strong> Connect Supabase to activate cross-device certificate verification.
            </span>
          </div>
        )}

        {(res.status === 'valid' || res.status === 'local_only') && res.certificate && (
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              res.status === 'valid' ? 'border-emerald-400/45 bg-emerald-500/8' : 'border-amber-400/45 bg-amber-500/8'
            }`}
          >
            <div className="flex items-center gap-3">
              {res.status === 'valid' ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-amber-400" />
              )}
              <div>
                <div className={`font-mono text-xs font-bold uppercase ${res.status === 'valid' ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {res.status === 'valid' ? 'Cloud-Verified Authentic' : 'Local Only — Not Cloud Verified'}
                </div>
                <div className="font-mono text-base font-bold text-white">{res.certificate.id}</div>
              </div>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3">
                <dt className="font-mono uppercase text-slate-500">Holder</dt>
                <dd className="mt-1 text-sm font-bold text-white">{res.certificate.holderName}</dd>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3">
                <dt className="font-mono uppercase text-slate-500">Overall Score</dt>
                <dd className="mt-1 text-sm font-bold text-cyan-300">
                  {res.certificate.overallScore}% ({scoreToGrade(res.certificate.overallScore)})
                </dd>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3 sm:col-span-2">
                <dt className="font-mono uppercase text-slate-500">SHA-256 Digest</dt>
                <dd className="mt-1 break-all font-mono text-[11px] text-slate-300">{res.certificate.sha256Hash}</dd>
              </div>
            </dl>
          </div>
        )}

        {res.status === 'revoked' && (
          <div className="flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-100">
            <ShieldX className="h-5 w-5 text-rose-400" />
            <span>Certificate {res.id} has been revoked.</span>
          </div>
        )}

        {res.status === 'not_found' && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/8 p-5 text-sm text-slate-200">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <span>No certificate found for <code className="text-amber-300">{res.id}</code>.</span>
          </div>
        )}

        <p className="text-center text-xs text-slate-500">
          <Link to="/account" className="text-cyan-300 hover:text-cyan-200">View your Account &amp; Master Certificate →</Link>
        </p>
      </div>
    </div>
  );
}
