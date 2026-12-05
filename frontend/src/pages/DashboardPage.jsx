import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  FolderKanban,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Loader2,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { ProjectStatusBadge } from '../components/common/StatusBadge.jsx';
import { projectsApi } from '../api/projectsApi.js';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadProjects = async () => {
    try {
      setError('');
      const res = await projectsApi.list();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete project "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await projectsApi.remove(id);
      await loadProjects();
    } catch (err) {
      setError(err.message || 'Could not delete project.');
    } finally {
      setDeletingId('');
    }
  };

  const stats = data?.stats || {
    total: 0,
    needsClarification: 0,
    ready: 0,
    completed: 0,
    draft: 0,
  };
  const projects = data?.projects || [];
  const aiStatus = data?.aiStatus;

  const totalForBar = Math.max(stats.total, 1);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Track client scopes, open clarifications, and deliverable readiness"
      actions={
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Project
        </Link>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* AI Provider Status Pill */}
      {aiStatus && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <div className="flex items-center gap-2.5 text-sm">
            {aiStatus.mode === 'demo' ? (
              <FlaskConical className="h-4 w-4 text-amber-600" />
            ) : (
              <Sparkles className="h-4 w-4 text-indigo-600" />
            )}
            <span className="font-medium text-slate-800">
              AI Engine:{' '}
              {aiStatus.mode === 'demo'
                ? 'Demo Mode (No API key configured — deterministic sample analysis)'
                : `${aiStatus.provider.toUpperCase()} (${aiStatus.model})`}
            </span>
          </div>
          <Link
            to="/projects/new"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Scope a new client request &rarr;
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={stats.total}
          icon={FolderKanban}
          tone="indigo"
        />
        <StatCard
          label="Requires Clarification"
          value={stats.needsClarification}
          icon={AlertCircle}
          tone="amber"
        />
        <StatCard
          label="Scope Ready"
          value={stats.ready}
          icon={Sparkles}
          tone="slate"
        />
        <StatCard
          label="Completed Projects"
          value={stats.completed}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Pipeline Distribution Bar */}
      {stats.total > 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Project Scoping Pipeline</h2>
            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Completed ({stats.completed})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Ready ({stats.ready})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Clarification ({stats.needsClarification})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Draft ({stats.draft})
              </span>
            </div>
          </div>
          <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${(stats.completed / totalForBar) * 100}%` }}
            />
            <div
              className="bg-indigo-500 transition-all"
              style={{ width: `${(stats.ready / totalForBar) * 100}%` }}
            />
            <div
              className="bg-amber-500 transition-all"
              style={{ width: `${(stats.needsClarification / totalForBar) * 100}%` }}
            />
            <div
              className="bg-slate-300 transition-all"
              style={{ width: `${(stats.draft / totalForBar) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Recent Projects */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Recent Projects</h2>
          <span className="text-xs text-slate-500">{projects.length} total</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading projects...
          </div>
        ) : projects.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No projects yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Paste your first client message to extract confirmed, unclear, and missing requirements.
            </p>
            <Link
              to="/projects/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create First Project
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {projects.map((project) => {
              const reqs = project.analysis?.requirements || [];
              const confirmed = reqs.filter((r) => r.classification === 'CONFIRMED').length;
              const unclear = reqs.filter((r) => r.classification === 'UNCLEAR').length;
              const missing = reqs.filter((r) => r.classification === 'MISSING').length;
              const totalChk = project.checklist?.length || 0;
              const doneChk = project.checklist?.filter((c) => c.completed).length || 0;

              return (
                <div
                  key={project._id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/projects/${project._id}/analysis`}
                        className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {project.name}
                      </Link>
                      <ProjectStatusBadge status={project.status} />
                      {project.pendingComparison && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          Pending Diff Review
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      {project.clientName ? `${project.clientName} • ` : ''}
                      {project.originalRequest}
                    </p>
                    {project.analysis?.isAnalyzed && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-medium text-emerald-700">{confirmed} Confirmed</span>
                        <span className="font-medium text-amber-700">{unclear} Unclear</span>
                        <span className="font-medium text-rose-700">{missing} Missing</span>
                        {totalChk > 0 && (
                          <span className="text-slate-500">
                            Checklist: {doneChk}/{totalChk}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/projects/${project._id}/analysis`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Analysis
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={`/projects/${project._id}/brief`}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Brief
                    </Link>
                    <Link
                      to={`/projects/${project._id}/compare`}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Compare
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === project._id}
                      onClick={() => handleDelete(project._id, project.name)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete project"
                    >
                      {deletingId === project._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}
