import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, GitCompare, Save } from 'lucide-react';
import { sanitizeTextInput } from '../../utils/sanitize.js';

/**
 * AttemptDiffViewer + Compact 3-Line Postmortem Builder.
 * Shows side-by-side failed run vs passing recovery diff (exact header/route/ACL lines)
 * and persists Impact / Root Cause / Prevention into localStorage via onSavePostmortem.
 */
export default function AttemptDiffViewer({
  stepNumber,
  drill,
  failedAttemptLabel = null,
  winningFixLabel = null,
  savedPostmortem = null,
  onSavePostmortem,
}) {
  const [impact, setImpact] = useState(savedPostmortem?.impact || '');
  const [rootCause, setRootCause] = useState(savedPostmortem?.rootCause || '');
  const [prevention, setPrevention] = useState(savedPostmortem?.prevention || '');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setImpact(savedPostmortem?.impact || '');
    setRootCause(savedPostmortem?.rootCause || '');
    setPrevention(savedPostmortem?.prevention || '');
    setJustSaved(false);
  }, [stepNumber, savedPostmortem?.savedAt]);

  if (!drill?.diffLines) return null;

  const handleSave = (e) => {
    e.preventDefault();
    if (!impact.trim() && !rootCause.trim() && !prevention.trim()) return;
    onSavePostmortem?.({
      impact: sanitizeTextInput(impact, 280),
      rootCause: sanitizeTextInput(rootCause, 280),
      prevention: sanitizeTextInput(prevention, 280),
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#22D3EE]/35 bg-[#0D1322] p-4 sm:p-5">
      {/* Side-by-Side Attempt Diff */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#22D3EE]">
            <GitCompare className="h-3.5 w-3.5" /> Attempt Diff · Failed Run vs. Verified Recovery
          </span>
          <span className="rounded-full bg-[#060913] px-2.5 py-0.5 font-mono text-[10px] text-[#34D399]">
            Exact Header / Route / ACL Delta
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-[#F87171]/40 bg-[#060913]">
            <div className="border-b border-[#F87171]/25 bg-[#F87171]/10 px-3 py-1.5 font-mono text-[10px] font-bold text-[#FCA5A5]">
              − BEFORE / FAILED RUN{failedAttemptLabel ? ` (${failedAttemptLabel})` : ''}
            </div>
            <div className="space-y-1 p-3 font-mono text-[11px] leading-relaxed text-[#FCA5A5]">
              {drill.diffLines.before.map((line, i) => (
                <div key={i} className="break-words">{line}</div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#34D399]/40 bg-[#060913]">
            <div className="border-b border-[#34D399]/25 bg-[#34D399]/10 px-3 py-1.5 font-mono text-[10px] font-bold text-[#6EE7B7]">
              + AFTER / CLEAN RECOVERY{winningFixLabel ? ' ✓' : ''}
            </div>
            <div className="space-y-1 p-3 font-mono text-[11px] leading-relaxed text-[#6EE7B7]">
              {drill.diffLines.after.map((line, i) => (
                <div key={i} className="break-words">{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Compact 3-Line Postmortem Builder */}
      <form onSubmit={handleSave} className="space-y-2.5 border-t border-white/[0.08] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#A855F7]">
            <FileText className="h-3.5 w-3.5" /> 3-Line Incident Postmortem
          </span>
          {(savedPostmortem || justSaved) && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#34D399]">
              <CheckCircle2 className="h-3 w-3" /> {justSaved ? 'Saved!' : 'Saved locally'}
            </span>
          )}
        </div>

        <div className="grid gap-2">
          <PmField
            id={`pm-impact-${stepNumber}`}
            label="Impact"
            placeholder="e.g. TLS downloads stalled across subnet (42% error spike, 5 services)"
            value={impact}
            onChange={setImpact}
          />
          <PmField
            id={`pm-root-${stepNumber}`}
            label="Root Cause"
            placeholder={`e.g. ${drill.recapCategory} — ${drill.summary.slice(0, 72)}...`}
            value={rootCause}
            onChange={setRootCause}
          />
          <PmField
            id={`pm-prev-${stepNumber}`}
            label="Prevention"
            placeholder={`e.g. ${drill.recapCommand}`}
            value={prevention}
            onChange={setPrevention}
          />
        </div>

        <div className="flex justify-end pt-0.5">
          <button
            type="submit"
            disabled={!impact.trim() && !rootCause.trim() && !prevention.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#A855F7] px-4 py-1.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" /> Save Postmortem
          </button>
        </div>
      </form>
    </div>
  );
}

function PmField({ id, label, placeholder, value, onChange }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <label
        htmlFor={id}
        className="w-24 shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 rounded-lg border border-white/[0.1] bg-[#060913] px-3 py-1.5 text-xs text-[#F1F5F9] placeholder-[#475569] focus:border-[#A855F7] focus:outline-none"
      />
    </div>
  );
}
