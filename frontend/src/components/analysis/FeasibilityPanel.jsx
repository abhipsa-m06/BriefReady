import { useState, useEffect } from 'react';
import { Gauge, Info, SlidersHorizontal, Loader2 } from 'lucide-react';

export function FeasibilityPanel({ feasibility, teamContext, onUpdateTeamContext }) {
  const [editingContext, setEditingContext] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    availableTime: teamContext?.availableTime || '',
    teamSize: teamContext?.teamSize || '',
    skills: teamContext?.skills || '',
    tools: teamContext?.tools || '',
    constraints: teamContext?.constraints || '',
  });

  useEffect(() => {
    setForm({
      availableTime: teamContext?.availableTime || '',
      teamSize: teamContext?.teamSize || '',
      skills: teamContext?.skills || '',
      tools: teamContext?.tools || '',
      constraints: teamContext?.constraints || '',
    });
  }, [teamContext]);

  if (!feasibility) return null;

  const statusLabels = {
    achievable: {
      label: 'Appears Achievable',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      bar: 'bg-emerald-500',
    },
    at_risk: {
      label: 'At Risk',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      bar: 'bg-amber-500',
    },
    insufficient_info: {
      label: 'Insufficient Info',
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
      bar: 'bg-slate-400',
    },
    unrealistic: {
      label: 'Unrealistic Scope/Time',
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      bar: 'bg-rose-500',
    },
  };

  const factorStyles = {
    strong: { pill: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-500', label: 'Strong' },
    moderate: { pill: 'bg-amber-50 text-amber-800', bar: 'bg-amber-500', label: 'Partial' },
    risk: { pill: 'bg-rose-50 text-rose-700', bar: 'bg-rose-500', label: 'Risk' },
    missing: { pill: 'bg-slate-100 text-slate-600', bar: 'bg-slate-300', label: 'Missing' },
  };

  const st = statusLabels[feasibility.status] || statusLabels.insufficient_info;

  const handleSaveContext = async (e) => {
    e.preventDefault();
    if (!onUpdateTeamContext) return;
    setSaving(true);
    try {
      await onUpdateTeamContext(form);
      setEditingContext(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-4.5 w-4.5 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">Feasibility Checker</h2>
        </div>
        <div className="flex items-center gap-2">
          {onUpdateTeamContext && (
            <button
              type="button"
              onClick={() => setEditingContext((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3 w-3" />
              {editingContext ? 'Close' : 'Adjust Capacity'}
            </button>
          )}
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>
            {st.label}
          </span>
        </div>
      </div>

      {/* Inline Capacity Context Editor */}
      {editingContext && (
        <form
          onSubmit={handleSaveContext}
          className="mt-4 space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5"
        >
          <p className="text-xs font-semibold text-slate-800">
            Update Delivery Capacity &amp; Recalculate Feasibility
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={form.availableTime}
              onChange={(e) => setForm((f) => ({ ...f, availableTime: e.target.value }))}
              placeholder="Available time (e.g. 3 weeks)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={form.teamSize}
              onChange={(e) => setForm((f) => ({ ...f, teamSize: e.target.value }))}
              placeholder="Team size (e.g. 2 developers)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={form.skills}
              onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
              placeholder="Skills (e.g. React, Node, MongoDB)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={form.tools}
              onChange={(e) => setForm((f) => ({ ...f, tools: e.target.value }))}
              placeholder="Tools (e.g. Vercel, Atlas, Stripe)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <input
            type="text"
            value={form.constraints}
            onChange={(e) => setForm((f) => ({ ...f, constraints: e.target.value }))}
            placeholder="Constraints (e.g. Free-tier hosting)"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3 w-3 animate-spin" />}
              Recalculate Score
            </button>
          </div>
        </form>
      )}

      {/* Overall Score progress bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Confidence / Readiness Index</span>
          <span className="font-semibold text-slate-900">{feasibility.score}/100</span>
        </div>
        <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${st.bar}`}
            style={{ width: `${feasibility.score}%` }}
          />
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-700">{feasibility.summary}</p>

      {/* Multi-factor Breakdown */}
      {feasibility.breakdown?.length > 0 && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            5-Factor Feasibility Breakdown
          </p>
          {feasibility.breakdown.map((item) => {
            const fs = factorStyles[item.status] || factorStyles.moderate;
            return (
              <div key={item.factor} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800">{item.factor}</span>
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${fs.pill}`}>
                      {fs.label}
                    </span>
                    <span className="w-8 text-right font-mono text-[11px] text-slate-500">
                      {item.score}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${fs.bar}`}
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                {item.detail && <p className="text-[11px] text-slate-500">{item.detail}</p>}
              </div>
            );
          })}
        </div>
      )}

      {feasibility.concerns?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-800">Potential Concerns</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
            {feasibility.concerns.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {feasibility.missingInfo?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-rose-800">Missing Feasibility Inputs</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-rose-700">
            {feasibility.missingInfo.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
        <span>
          {feasibility.disclaimer ||
            'AI-assisted assessment based on provided inputs only. Not a delivery guarantee.'}
        </span>
      </div>
    </div>
  );
}
