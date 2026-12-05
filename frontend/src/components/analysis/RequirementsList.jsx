import { useState } from 'react';
import { ClassificationBadge } from '../common/StatusBadge.jsx';
import { Check, Plus } from 'lucide-react';

export function RequirementsList({
  requirements,
  selectedReqId,
  onSelectReq,
  onToggleInclude,
  togglingId,
}) {
  const [filter, setFilter] = useState('ALL');

  const counts = {
    ALL: requirements.length,
    CONFIRMED: requirements.filter((r) => r.classification === 'CONFIRMED').length,
    UNCLEAR: requirements.filter((r) => r.classification === 'UNCLEAR').length,
    MISSING: requirements.filter((r) => r.classification === 'MISSING').length,
  };

  const filtered =
    filter === 'ALL' ? requirements : requirements.filter((r) => r.classification === filter);

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">Extracted Requirements</h2>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'CONFIRMED', 'UNCLEAR', 'MISSING'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[580px] divide-y divide-slate-100 overflow-y-auto">
        {filtered.map((req) => {
          const isSelected = req.reqId === selectedReqId;
          return (
            <div
              key={req.reqId}
              onClick={() => onSelectReq(req.reqId)}
              className={`cursor-pointer p-4 transition ${
                isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-slate-400">{req.reqId}</span>
                  <h3 className="text-sm font-semibold text-slate-900">{req.title}</h3>
                </div>
                <ClassificationBadge classification={req.classification} />
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">{req.explanation}</p>

              {req.sourceQuote && (
                <blockquote className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs italic text-slate-700">
                  &ldquo;{req.sourceQuote}&rdquo;
                </blockquote>
              )}

              {req.classification === 'UNCLEAR' && req.clarificationReason && (
                <p className="mt-2 text-xs text-amber-800">
                  <strong>Why clarification is needed:</strong> {req.clarificationReason}
                </p>
              )}

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  disabled={togglingId === req.reqId}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleInclude(req.reqId);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    req.includedInBrief
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {req.includedInBrief ? (
                    <>
                      <Check className="h-3 w-3" /> Included in Brief
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3" /> Include in Brief
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
