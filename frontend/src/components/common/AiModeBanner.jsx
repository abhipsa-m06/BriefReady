import { Sparkles, FlaskConical } from 'lucide-react';

export function AiModeBanner({ analysisSource, modelName }) {
  if (!analysisSource) return null;

  const isDemo = analysisSource === 'demo';

  if (isDemo) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-medium">
            Demo Mode Active <span className="font-normal text-amber-800">({modelName})</span>
          </p>
          <p className="mt-0.5 text-xs text-amber-800/90">
            No live LLM API key was used for this run. Results come from BriefReady&apos;s deterministic
            rule-based Demo Analyzer so you can test every workflow safely without false AI claims.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-900">
      <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
      <span>
        Analyzed with <strong className="font-semibold uppercase">{analysisSource}</strong> ({modelName})
      </span>
    </div>
  );
}
