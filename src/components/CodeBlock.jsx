import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';

export default function CodeBlock({ label, language = 'bash', snippet = '', output = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = snippet;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-[#050811]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <span className="truncate font-mono text-[11px] font-medium text-slate-300">{label || language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 font-mono text-[10.5px] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-cyan-100">
        <code>{snippet}</code>
      </pre>
      {output ? (
        <div className="border-t border-slate-800 bg-black/40 px-4 py-3">
          <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-emerald-400">Output</div>
          <pre className="overflow-x-auto font-mono text-[11.5px] leading-relaxed text-slate-400">
            <code>{output}</code>
          </pre>
        </div>
      ) : null}
    </div>
  );
}
