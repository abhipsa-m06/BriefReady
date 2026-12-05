import { useMemo } from 'react';
import { HelpCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function SourceHighlighter({
  originalRequest,
  requirements,
  selectedReqId,
  onSelectReq,
}) {
  const missingReqs = requirements.filter((r) => r.classification === 'MISSING');

  // Build non-overlapping highlighted segments from sourceQuote matches
  const segments = useMemo(() => {
    if (!originalRequest) return [];
    const matches = [];

    for (const req of requirements) {
      if (req.classification === 'MISSING' || !req.sourceQuote) continue;
      const quote = req.sourceQuote.trim();
      if (!quote) continue;
      const idx = originalRequest.toLowerCase().indexOf(quote.toLowerCase());
      if (idx === -1) continue;
      matches.push({
        start: idx,
        end: idx + quote.length,
        req,
      });
    }

    // Sort by start index; prefer UNCLEAR over CONFIRMED if overlapping at same start
    matches.sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      return a.req.classification === 'UNCLEAR' ? -1 : 1;
    });

    const resolved = [];
    let cursor = 0;
    for (const m of matches) {
      if (m.start < cursor) continue;
      if (m.start > cursor) {
        resolved.push({ type: 'text', text: originalRequest.slice(cursor, m.start) });
      }
      resolved.push({
        type: 'highlight',
        text: originalRequest.slice(m.start, m.end),
        req: m.req,
      });
      cursor = m.end;
    }

    if (cursor < originalRequest.length) {
      resolved.push({ type: 'text', text: originalRequest.slice(cursor) });
    }

    return resolved;
  }, [originalRequest, requirements]);

  const selectedReq = requirements.find((r) => r.reqId === selectedReqId);

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Original Client Request</h2>
          <p className="text-xs text-slate-500">
            Hover or click highlighted phrases to inspect why an item is confirmed or needs clarification.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unclear
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Missing
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-7 text-slate-800">
          {segments.map((seg, i) => {
            if (seg.type === 'text') {
              return <span key={i}>{seg.text}</span>;
            }

            const isSelected = seg.req.reqId === selectedReqId;
            const isConfirmed = seg.req.classification === 'CONFIRMED';

            const colorCls = isConfirmed
              ? `bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-500 hover:bg-emerald-200/80 ${
                  isSelected ? 'ring-2 ring-emerald-500' : ''
                }`
              : `bg-amber-100/95 text-amber-950 border-b-2 border-amber-500 hover:bg-amber-200/80 ${
                  isSelected ? 'ring-2 ring-amber-500' : ''
                }`;

            return (
              <button
                key={`${seg.req.reqId}-${i}`}
                type="button"
                onMouseEnter={() => onSelectReq(seg.req.reqId)}
                onClick={() => onSelectReq(seg.req.reqId)}
                className={`inline cursor-pointer rounded px-1 py-0.5 text-left transition ${colorCls}`}
              >
                {seg.text}
              </button>
            );
          })}
        </div>

        {/* Interactive Clarification Inspector */}
        {selectedReq && (
          <div
            className={`mt-4 rounded-xl border p-4 text-sm ${
              selectedReq.classification === 'CONFIRMED'
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                : selectedReq.classification === 'UNCLEAR'
                  ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                  : 'border-rose-200 bg-rose-50/80 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {selectedReq.classification === 'CONFIRMED' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : selectedReq.classification === 'UNCLEAR' ? (
                <HelpCircle className="h-4 w-4 text-amber-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              )}
              <span>
                {selectedReq.reqId}: {selectedReq.title}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              {selectedReq.classification === 'UNCLEAR'
                ? selectedReq.clarificationReason || selectedReq.explanation
                : selectedReq.explanation}
            </p>
          </div>
        )}

        {/* Missing Requirements Strip (Red) */}
        {missingReqs.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-800">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
              Missing Information (Not Mentioned in Client Text)
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {missingReqs.map((req) => (
                <button
                  key={req.reqId}
                  type="button"
                  onClick={() => onSelectReq(req.reqId)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    selectedReqId === req.reqId
                      ? 'border-rose-500 bg-rose-100 text-rose-900'
                      : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-100/70'
                  }`}
                >
                  {req.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
