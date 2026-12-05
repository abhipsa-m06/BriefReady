import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Save,
  Copy,
  Check,
  Loader2,
  Plus,
  CheckSquare,
  Square,
  FileSearch,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { ClassificationBadge, ProjectStatusBadge } from '../components/common/StatusBadge.jsx';
import { projectsApi } from '../api/projectsApi.js';

function arrayToLines(arr = []) {
  return arr.join('\n');
}

function linesToArray(text = '') {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function ProjectBriefPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  // Editable brief state
  const [overview, setOverview] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [includedIds, setIncludedIds] = useState([]);
  const [featuresText, setFeaturesText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [techText, setTechText] = useState('');
  const [deadlines, setDeadlines] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [questionsText, setQuestionsText] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  // Checklist add state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const hydrateForm = (proj) => {
    const b = proj.brief || {};
    setOverview(b.overview || '');
    setObjectivesText(arrayToLines(b.objectives));
    setIncludedIds(b.includedRequirementIds || []);
    setFeaturesText(arrayToLines(b.features));
    setDeliverablesText(arrayToLines(b.deliverables));
    setTechText(arrayToLines(b.technicalRequirements));
    setDeadlines(b.deadlines || '');
    setResponsibilities(b.responsibilities || '');
    setQuestionsText(arrayToLines(b.unresolvedQuestions));
    setCustomNotes(b.customNotes || '');
  };

  useEffect(() => {
    projectsApi
      .get(id)
      .then((res) => {
        setProject(res.project);
        hydrateForm(res.project);
      })
      .catch((err) => setError(err.message || 'Failed to load project brief.'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleIncludedReq = (reqId) => {
    setIncludedIds((prev) =>
      prev.includes(reqId) ? prev.filter((item) => item !== reqId) : [...prev, reqId]
    );
  };

  const handleSaveBrief = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice('');

    try {
      const res = await projectsApi.updateBrief(id, {
        overview,
        objectives: linesToArray(objectivesText),
        includedRequirementIds: includedIds,
        features: linesToArray(featuresText),
        deliverables: linesToArray(deliverablesText),
        technicalRequirements: linesToArray(techText),
        deadlines,
        responsibilities,
        unresolvedQuestions: linesToArray(questionsText),
        customNotes,
      });
      setProject(res.project);
      hydrateForm(res.project);
      setSavedNotice('Project brief saved and checklist synced.');
      setTimeout(() => setSavedNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save brief.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChecklist = async (itemId, current) => {
    try {
      const res = await projectsApi.toggleChecklistItem(id, itemId, !current);
      setProject(res.project);
    } catch (err) {
      setError(err.message || 'Failed to update checklist item.');
    }
  };

  const handleAddChecklist = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      const res = await projectsApi.addChecklistItem(id, newTaskTitle.trim());
      setProject(res.project);
      setNewTaskTitle('');
    } catch (err) {
      setError(err.message || 'Failed to add deliverable.');
    } finally {
      setAddingTask(false);
    }
  };

  const copyMarkdownBrief = async () => {
    const selectedReqs = (project?.analysis?.requirements || [])
      .filter((r) => includedIds.includes(r.reqId))
      .map((r) => `- **${r.title}** (${r.classification}): ${r.explanation}`)
      .join('\n');

    const md = [
      `# Project Brief: ${project?.name || ''}`,
      project?.clientName ? `**Client:** ${project.clientName}` : '',
      '',
      '## Project Overview',
      overview,
      '',
      '## Objectives',
      linesToArray(objectivesText).map((o) => `- ${o}`).join('\n'),
      '',
      '## Included Requirements',
      selectedReqs || '- None selected',
      '',
      '## Features',
      linesToArray(featuresText).map((f) => `- ${f}`).join('\n'),
      '',
      '## Deliverables',
      linesToArray(deliverablesText).map((d) => `- ${d}`).join('\n'),
      '',
      '## Technical Requirements',
      linesToArray(techText).map((t) => `- ${t}`).join('\n'),
      '',
      '## Deadlines',
      deadlines,
      '',
      '## Responsibilities',
      responsibilities,
      '',
      '## Unresolved Questions',
      linesToArray(questionsText).map((q) => `- ${q}`).join('\n'),
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <AppShell title="Project Brief">
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading brief...
        </div>
      </AppShell>
    );
  }

  const checklist = project?.checklist || [];
  const completedCount = checklist.filter((i) => i.completed).length;
  const completionPct = checklist.length > 0 ? Math.round((completedCount / checklist.length) * 100) : 0;
  const allReqs = project?.analysis?.requirements || [];

  return (
    <AppShell
      title={`${project?.name || 'Project'} — Brief & Checklist`}
      subtitle="Edit project brief sections, choose included requirements, and track deliverables"
      actions={
        <div className="flex items-center gap-2">
          {project && <ProjectStatusBadge status={project.status} />}
          <button
            type="button"
            onClick={copyMarkdownBrief}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Markdown' : 'Copy Brief'}
          </button>
          <Link
            to={`/projects/${id}/analysis`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSearch className="h-3.5 w-3.5" />
            Analysis
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {savedNotice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editable Brief Form (2/3 width) */}
        <form onSubmit={handleSaveBrief} className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">Editable Project Brief</h2>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Brief
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Project Overview
              </label>
              <textarea
                rows={3}
                value={overview}
                onChange={(e) => setOverview(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Objectives (one per line)
                </label>
                <textarea
                  rows={4}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Selectable Requirements for the Brief */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Select Requirements to Include in Brief
              </label>
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                {allReqs.length === 0 ? (
                  <p className="text-xs text-slate-500">No extracted requirements yet.</p>
                ) : (
                  allReqs.map((req) => {
                    const checked = includedIds.includes(req.reqId);
                    return (
                      <label
                        key={req.reqId}
                        className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-2.5 border border-slate-200/80 hover:border-indigo-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleIncludedReq(req.reqId)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">{req.title}</span>
                            <ClassificationBadge classification={req.classification} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{req.explanation}</p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Deliverables (one per line)
                </label>
                <textarea
                  rows={4}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Technical Requirements (one per line)
                </label>
                <textarea
                  rows={4}
                  value={techText}
                  onChange={(e) => setTechText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Deadlines &amp; Milestones
                </label>
                <textarea
                  rows={3}
                  value={deadlines}
                  onChange={(e) => setDeadlines(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Responsibilities
                </label>
                <textarea
                  rows={3}
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Unresolved Questions (one per line)
              </label>
              <textarea
                rows={3}
                value={questionsText}
                onChange={(e) => setQuestionsText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Additional Notes
              </label>
              <textarea
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Any agreed assumptions, exclusions, or payment terms..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </form>

        {/* Deliverables Checklist (1/3 width) */}
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Deliverables Checklist</h2>
              <span className="text-xs font-semibold text-indigo-600">{completionPct}%</span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {completedCount} of {checklist.length} deliverables completed
            </p>

            <div className="mt-4 space-y-2">
              {checklist.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No confirmed deliverables yet. Add a custom item or confirm requirements first.
                </p>
              ) : (
                checklist.map((item) => (
                  <button
                    key={item.itemId}
                    type="button"
                    onClick={() => handleToggleChecklist(item.itemId, item.completed)}
                    className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left text-xs transition ${
                      item.completed
                        ? 'border-emerald-200 bg-emerald-50/50 text-slate-500 line-through'
                        : 'border-slate-200 bg-slate-50/40 text-slate-800 hover:bg-slate-100/70'
                    }`}
                  >
                    {item.completed ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span className="flex-1 font-medium">{item.title}</span>
                  </button>
                ))
              )}
            </div>

            <form onSubmit={handleAddChecklist} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add custom deliverable..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={addingTask || !newTaskTitle.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
