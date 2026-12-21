import { useState } from 'react';
import { AlertTriangle, Check, Copy, Terminal, X } from 'lucide-react';

/**
 * Targeted Recap Card shown at the start of Step N when the learner previously missed
 * a Break-to-Learn fault category in Step N-1 (persisted in localStorage).
 */
export default function MissedFaultRecapCard({ prevStepNumber, missed, onDismiss }) {
  const [copied, setCopied] = useState(false);

  if (!missed) return null;

  const copyCmd = async () => {
    try {
      await navigator.clipboard.writeText(missed.recapCommand || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section
      aria-label="Targeted recap from previous step fault drill"
      className="overflow-hidden rounded-2xl border border-[#FBBF24]/45 bg-[#0D1322] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/45 bg-[#FBBF24]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">
              <AlertTriangle className="h-3 w-3" /> Targeted Recap · From Step {prevStepNumber}
            </span>
            <span className="rounded-full bg-[#060913] px-2.5 py-0.5 font-mono text-[10px] text-[#22D3EE]">
              {missed.category}
            </span>
            {missed.count > 1 && (
              <span className="rounded-full bg-[#F87171]/15 px-2 py-0.5 font-mono text-[10px] text-[#F87171]">
                Missed {missed.count}×
              </span>
            )}
          </div>

          <h2 className="text-sm font-bold text-[#F1F5F9] sm:text-base">
            {missed.title}
          </h2>
          <p className="text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
            {missed.takeaway}
          </p>

          {missed.recapCommand && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#060913] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-[#34D399]">
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <code className="truncate">{missed.recapCommand}</code>
              </div>
              <button
                type="button"
                onClick={copyCmd}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#0D1322] px-2 py-1 font-mono text-[10px] text-[#CBD5E1] hover:text-white"
              >
                {copied ? <Check className="h-3 w-3 text-[#34D399]" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-[#060913] px-3 py-1.5 font-mono text-[10.5px] font-semibold text-[#94A3B8] transition hover:border-[#34D399]/50 hover:text-[#34D399]"
        >
          <X className="h-3.5 w-3.5" /> Got it
        </button>
      </div>
    </section>
  );
}
