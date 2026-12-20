import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, Copy, ExternalLink, FileImage, FileText, ShieldCheck } from 'lucide-react';
import { downloadPDF, downloadPNG, renderCertificateCanvas } from '../utils/certificateRenderer.js';
import { buildVerifyUrl } from '../utils/certificateService.js';

export default function CertificateCard({ cert }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (ref.current && cert) renderCertificateCanvas(ref.current, cert).catch(() => {});
  }, [cert]);

  const isCloud = cert.verificationSource === 'cloud';
  const url = buildVerifyUrl(cert.id);

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {isCloud ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 font-mono font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Cloud-Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 font-mono font-semibold text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" /> Local Mode — Not Cloud Verified
          </span>
        )}
        <span className="font-mono text-[10.5px] text-slate-400">ID: <strong className="text-cyan-300">{cert.id}</strong></span>
      </div>

      <div className="overflow-hidden rounded-xl border border-amber-400/25 bg-[#060913]">
        <canvas ref={ref} aria-label={`Master Certificate for ${cert.holderName}`} className="block h-auto w-full" />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => { setBusy('png'); try { await downloadPNG(cert); } finally { setBusy(null); } }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/12 px-3 py-2 text-xs font-semibold text-cyan-200"
        >
          <FileImage className="h-3.5 w-3.5" /> {busy === 'png' ? 'Rendering…' : 'PNG'}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => { setBusy('pdf'); try { await downloadPDF(cert); } finally { setBusy(null); } }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950"
        >
          <FileText className="h-3.5 w-3.5" /> {busy === 'pdf' ? 'Exporting…' : 'PDF'}
        </button>
        <button
          type="button"
          onClick={async () => {
            try { await navigator.clipboard.writeText(url); } catch {}
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Verify Link'}
        </button>
        <Link
          to={`/verify/${encodeURIComponent(cert.id)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/50"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Open
        </Link>
      </div>
    </div>
  );
}
