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

  const cleanHolderName = String(cert?.holderName || '').trim();
  const hasValidName = cleanHolderName.length >= 2;
  const isCloud = cert.verificationSource === 'cloud';
  const url = buildVerifyUrl(cert.id);

  return (
    <div className="hx-card rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {isCloud ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-3 py-1 font-mono font-semibold text-[#34D399]">
            <ShieldCheck className="h-3.5 w-3.5" /> Cloud-Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-3 py-1 font-mono font-semibold text-[#FBBF24]">
            <AlertTriangle className="h-3.5 w-3.5" /> Local Mode — Not Cloud Verified
          </span>
        )}
        <span className="font-mono text-[11px] text-[#94A3B8]">ID: <strong className="text-[#22D3EE]">{cert.id}</strong></span>
      </div>

      {!hasValidName && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3 py-2 text-xs text-[#FEF3C7]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24]" />
          <span>Enter a valid full name (at least 2 characters) before downloading PNG or PDF.</span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#060913]">
        <canvas ref={ref} aria-label={`Master Certificate for ${hasValidName ? cleanHolderName : 'Learner Name'}`} className="block h-auto w-full" />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={busy !== null || !hasValidName}
          onClick={async () => { setBusy('png'); try { await downloadPNG({ ...cert, holderName: cleanHolderName }); } finally { setBusy(null); } }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3 py-2 text-xs font-semibold text-[#22D3EE] disabled:opacity-40"
        >
          <FileImage className="h-3.5 w-3.5" /> {busy === 'png' ? 'Rendering…' : 'PNG'}
        </button>
        <button
          type="button"
          disabled={busy !== null || !hasValidName}
          onClick={async () => { setBusy('pdf'); try { await downloadPDF({ ...cert, holderName: cleanHolderName }); } finally { setBusy(null); } }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3.5 py-2 text-xs font-bold text-[#060913] disabled:opacity-40"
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#060913] px-3 py-2 text-xs text-[#CBD5E1]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Verify Link'}
        </button>
        <Link
          to={`/verify/${encodeURIComponent(cert.id)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#060913] px-3 py-2 text-xs text-[#CBD5E1] hover:border-[#22D3EE]/50"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Open
        </Link>
      </div>
    </div>
  );
}
