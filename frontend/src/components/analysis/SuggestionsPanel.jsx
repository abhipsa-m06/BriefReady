import { Lightbulb } from 'lucide-react';

export function SuggestionsPanel({ suggestions = [] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4.5 w-4.5 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">Optional Improvement Suggestions</h2>
        </div>
        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
          AI Suggestions — Separate from Confirmed Requirements
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((sug) => (
          <div
            key={sug.suggestionId}
            className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
          >
            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-700">
              {sug.category}
            </span>
            <h3 className="mt-2 text-sm font-semibold text-slate-900">{sug.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{sug.description}</p>
            {sug.rationale && (
              <p className="mt-2 text-[11px] text-slate-500">
                <strong>Why:</strong> {sug.rationale}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
