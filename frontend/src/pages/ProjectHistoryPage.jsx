import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { History, Clock, Loader2, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { projectsApi } from '../api/projectsApi.js';

export function ProjectHistoryPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    if (id) {
      projectsApi
        .get(id)
        .then((res) => setProject(res.project))
        .catch((err) => setError(err.message || 'Failed to load project history.'))
        .finally(() => setLoading(false));
    } else {
      projectsApi
        .list()
        .then((res) => setAllProjects(res.projects || []))
        .catch((err) => setError(err.message || 'Failed to load workspace history.'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <AppShell title="Project History">
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading history...
        </div>
      </AppShell>
    );
  }

  // Workspace-wide history view (/history)
  if (!id) {
    const flattened = allProjects
      .flatMap((p) =>
        (p.history || []).map((ev) => ({
          ...ev,
          projectId: p._id,
          projectName: p.name,
        }))
      )
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return (
      <AppShell
        title="Project History"
        subtitle="Audit trail of analyses, brief updates, client replies, and approved changes"
      >
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          {flattened.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-slate-500">
              No scoping history events recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {flattened.map((ev) => (
                <div
                  key={`${ev.projectId}-${ev.eventId}`}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/projects/${ev.projectId}/history`}
                        className="text-sm font-semibold text-indigo-600 hover:underline"
                      >
                        {ev.projectName}
                      </Link>
                      <EventTypePill type={ev.eventType} />
                    </div>
                    <p className="mt-1 text-xs text-slate-700">{ev.summary}</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(ev.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <Link
                    to={`/projects/${ev.projectId}/history`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Inspect <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </AppShell>
    );
  }

  const events = project?.history || [];

  return (
    <AppShell
      title={`${project?.name || 'Project'} — History & Snapshots`}
      subtitle="Immutable audit log of prior project requirements, briefs, and client replies"
      actions={
        <Link
          to={`/projects/${id}/analysis`}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to Analysis
        </Link>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {events.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            <History className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No history events recorded for this project yet.
          </div>
        ) : (
          events.map((ev) => {
            const isExpanded = expandedId === ev.eventId;
            return (
              <div
                key={ev.eventId}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <EventTypePill type={ev.eventType} />
                      {ev.analysisSource && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-600">
                          {ev.analysisSource}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-900">{ev.summary}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(ev.timestamp).toLocaleString()} • {ev.actor}
                    </p>
                  </div>

                  {ev.previousSnapshot && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? '' : ev.eventId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {isExpanded ? (
                        <>
                          Hide Previous Snapshot <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          View Previous Snapshot <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                {ev.clientResponseText && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <p className="font-semibold text-slate-800">Client Response Recorded:</p>
                    <p className="mt-1 whitespace-pre-wrap">{ev.clientResponseText}</p>
                  </div>
                )}

                {isExpanded && ev.previousSnapshot && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    <p className="font-semibold text-slate-800">
                      Preserved Snapshot Before This Update ({ev.previousSnapshot.requirements?.length || 0} requirements)
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {(ev.previousSnapshot.requirements || []).map((req) => (
                        <div
                          key={req.reqId}
                          className="rounded border border-slate-200 bg-white px-3 py-2"
                        >
                          <span className="font-semibold text-slate-900">
                            [{req.classification}] {req.title}
                          </span>
                          <p className="text-slate-600">{req.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </AppShell>
  );
}

function EventTypePill({ type }) {
  const styles = {
    initial_analysis: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    brief_updated: 'bg-slate-100 text-slate-700 border-slate-200',
    response_compared: 'bg-amber-50 text-amber-800 border-amber-200',
    changes_applied: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    changes_rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
        styles[type] || styles.brief_updated
      }`}
    >
      {type.replace(/_/g, ' ')}
    </span>
  );
}
