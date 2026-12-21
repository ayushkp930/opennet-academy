import { Eye, EyeOff } from 'lucide-react';

/**
 * BlindSymptomToggle — available on advanced steps (Steps 13+).
 * Masks node/protocol labels so learners diagnose strictly from headers, TTL, latency & logs.
 */
export default function BlindSymptomToggle({ active = false, onToggle, lockedOff = false }) {
  if (lockedOff) return null;

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold transition ${
        active
          ? 'border-[#A855F7]/70 bg-[#A855F7]/18 text-[#E9D5FF]'
          : 'border-white/[0.12] bg-[#060913] text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#F1F5F9]'
      }`}
    >
      {active ? <EyeOff className="h-3.5 w-3.5 text-[#A855F7]" /> : <Eye className="h-3.5 w-3.5 text-[#22D3EE]" />}
      <span>{active ? 'Blind Mode: ON (Masked)' : 'Blind Diagnosis'}</span>
    </button>
  );
}
