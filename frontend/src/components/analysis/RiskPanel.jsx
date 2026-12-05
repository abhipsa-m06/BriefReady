import { ShieldAlert } from 'lucide-react';

export function RiskPanel({ risks = [] }) {
  const severityStyles = {
    high: 'border-rose-200 bg-rose-50/70 text-rose-800',
    medium: 'border-amber-200 bg-amber-50/70 text-amber-800',
    low: 'border-slate-200 bg-slate-50 text-slate-700',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4.5 w-4.5 text-rose-600" />
        <h2 className="text-sm font-semibold text-slate-900">Risk Detector</h2>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Risks derived strictly from scope, timeline, dependencies, and provided context.
      </p>

      {risks.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">No major scoping risks flagged.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {risks.map((risk) => (
            <div
              key={risk.riskId}
              className={`rounded-xl border p-3.5 ${severityStyles[risk.severity] || severityStyles.medium}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{risk.title}</p>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase">
                  <span className="rounded bg-white/80 px-2 py-0.5">{risk.category}</span>
                  <span className="rounded bg-white/80 px-2 py-0.5">{risk.severity} risk</span>
                </div>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed opacity-90">{risk.explanation}</p>
              {risk.evidenceQuote && (
                <p className="mt-1.5 text-[11px] italic opacity-80">
                  Source signal: &ldquo;{risk.evidenceQuote}&rdquo;
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
