import { useState } from 'react';
import { MessageSquareQuote, Copy, Check, CheckCircle2 } from 'lucide-react';

export function QuestionGenerator({
  questions = [],
  draftMessage = '',
  onToggleQuestion,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const priorityCls = {
    high: 'bg-rose-50 text-rose-700 border-rose-200',
    medium: 'bg-amber-50 text-amber-800 border-amber-200',
    low: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Prioritized Questions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Prioritized Client Questions ({questions.length})
          </h2>
          <span className="text-xs text-slate-500">
            {questions.filter((q) => q.resolved).length} resolved
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {questions.map((q) => (
            <div
              key={q.questionId}
              className={`rounded-xl border p-3.5 transition ${
                q.resolved ? 'border-emerald-200 bg-emerald-50/40 opacity-75' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      priorityCls[q.priority] || priorityCls.medium
                    }`}
                  >
                    {q.priority}
                  </span>
                  {q.relatedRequirementId && (
                    <span className="font-mono text-[11px] text-slate-400">
                      {q.relatedRequirementId}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onToggleQuestion(q.questionId)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    q.resolved
                      ? 'text-emerald-700 hover:bg-emerald-100'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {q.resolved ? 'Resolved' : 'Mark resolved'}
                </button>
              </div>
              <p className={`mt-2 text-sm font-medium text-slate-900 ${q.resolved ? 'line-through' : ''}`}>
                {q.question}
              </p>
              {q.reason && <p className="mt-1 text-xs text-slate-500">{q.reason}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Copy-ready Client Message */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-4.5 w-4.5 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">Ready-to-Send Client Message</h2>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Message
              </>
            )}
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Copy and send this message to your client, then paste their reply on the Response Comparison page.
        </p>

        <pre className="mt-4 flex-1 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800">
          {draftMessage || 'Run analysis to generate a client clarification message.'}
        </pre>
      </div>
    </div>
  );
}
