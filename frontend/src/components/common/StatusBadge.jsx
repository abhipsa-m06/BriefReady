export function ClassificationBadge({ classification }) {
  const styles = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/10',
    UNCLEAR: 'bg-amber-50 text-amber-800 border-amber-200 ring-amber-600/10',
    MISSING: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/10',
  };

  const dots = {
    CONFIRMED: 'bg-emerald-500',
    UNCLEAR: 'bg-amber-500',
    MISSING: 'bg-rose-500',
  };

  const cls = styles[classification] || styles.UNCLEAR;
  const dot = dots[classification] || dots.UNCLEAR;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {classification}
    </span>
  );
}

export function ProjectStatusBadge({ status }) {
  const config = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
    needs_clarification: {
      label: 'Needs Clarification',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    ready: { label: 'Scope Ready', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };
  const item = config[status] || config.draft;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}>
      {item.label}
    </span>
  );
}
