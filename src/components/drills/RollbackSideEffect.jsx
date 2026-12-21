import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';

/**
 * RollbackSideEffect — models real change-management collateral traps.
 * Shows green check matrix on clean fixes, or red collateral breakage + Rollback button on trap fixes.
 */
export default function RollbackSideEffect({ mode = 'hidden', sideEffect, cleanChecks = [], onRollback }) {
  if (mode === 'hidden') return null;

  const isTrap = mode === 'trap' && sideEffect;
  const checks = isTrap ? sideEffect.brokenChecks || [] : cleanChecks;

  return (
    <div
      className={`rounded-xl border p-3.5 space-y-2.5 ${
        isTrap
          ? 'border-[#F87171]/60 bg-[#F87171]/8'
          : 'border-[#34D399]/50 bg-[#34D399]/8'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider ${
            isTrap ? 'text-[#F87171]' : 'text-[#34D399]'
          }`}
        >
          {isTrap ? <ShieldAlert className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{isTrap ? sideEffect.title : 'Change-Safety Check: Zero Collateral Breakage'}</span>
        </div>

        {isTrap && onRollback && (
          <button
            type="button"
            onClick={onRollback}
            className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/60 bg-[#FBBF24]/18 px-3 py-1 font-mono text-[10px] font-bold text-[#FEF3C7] transition hover:bg-[#FBBF24]/28"
          >
            <RotateCcw className="h-3 w-3" /> Roll Back Change
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {checks.map((c) => {
          const ok = c.status === 'fixed';
          return (
            <div
              key={c.name}
              className="rounded-lg border bg-[#060913]/90 p-2.5"
              style={{ borderColor: ok ? '#34D39944' : '#F8717166' }}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#F1F5F9]">
                <span className="truncate">{c.name}</span>
                {ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-[#F87171]" />
                )}
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#94A3B8]">{c.note}</p>
            </div>
          );
        })}
      </div>

      {isTrap && (
        <div className="flex items-start gap-2 rounded-lg border border-[#FBBF24]/35 bg-[#060913]/75 px-3 py-2 text-[11px] text-[#FEF3C7]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
          <span>
            <strong>Side-Effect Trap Caught:</strong> {sideEffect.rollbackNote}
          </span>
        </div>
      )}
    </div>
  );
}
