import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  GitCompare,
  Loader2,
  Check,
  X,
  Wand2,
  CheckCheck,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { AiModeBanner } from '../components/common/AiModeBanner.jsx';
import { projectsApi } from '../api/projectsApi.js';

const SAMPLE_FOLLOWUP = `Hi! Here are the clarifications:
1. User roles: we need Admin (full control) and Member (book & view own classes).
2. Target launch deadline is 3 weeks from next Monday — we will skip the 4-day rush.
3. Hosting on Vercel + MongoDB Atlas free tier is great.
4. We will provide our Figma brand colors and logo by Friday.
5. Please also add automated email reminders 2 hours before each booked class.
6. You can skip CSV export for now and move it to Phase 2.`;

export function ResponseComparisonPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [responseText, setResponseText] = useState('');
  const [forceDemo, setForceDemo] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [decisions, setDecisions] = useState({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const initDecisionsFromPending = (pending) => {
    if (!pending?.proposedChanges) return;
    const initial = {};
    const pc = pending.proposedChanges;
    for (const c of pc.newlyConfirmed || []) initial[c.changeId] = 'approved';
    for (const c of pc.modified || []) initial[c.changeId] = 'approved';
    for (const c of pc.added || []) initial[c.changeId] = 'approved';
    for (const c of pc.removed || []) initial[c.changeId] = 'approved';
    setDecisions(initial);
  };

  useEffect(() => {
    projectsApi
      .get(id)
      .then((res) => {
        setProject(res.project);
        if (res.project.pendingComparison) {
          initDecisionsFromPending(res.project.pendingComparison);
        }
      })
      .catch((err) => setError(err.message || 'Failed to load project.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCompare = async (e) => {
    e.preventDefault();
    setComparing(true);
    setError('');
    setNotice('');
    try {
      const res = await projectsApi.compareResponse(id, {
        clientResponseText: responseText,
        forceDemo,
      });
      setProject(res.project);
      initDecisionsFromPending(res.project.pendingComparison);
      setResponseText('');
    } catch (err) {
      setError(err.message || 'Failed to compare client response.');
    } finally {
      setComparing(false);
    }
  };

  const setAllDecisions = (val) => {
    const next = {};
    for (const key of Object.keys(decisions)) {
      next[key] = val;
    }
    setDecisions(next);
  };

  const handleResolve = async () => {
    setResolving(true);
    setError('');
    try {
      const res = await projectsApi.resolveComparison(id, decisions);
      setProject(res.project);
      setDecisions({});
      setNotice(
        `Applied ${res.outcome.approvedCount} approved change(s) and rejected ${res.outcome.rejectedCount} change(s). Previous state preserved in Project History.`
      );
    } catch (err) {
      setError(err.message || 'Failed to apply comparison decisions.');
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Client Response Comparison">
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading comparison workspace...
        </div>
      </AppShell>
    );
  }

  const pending = project?.pendingComparison;
  const pc = pending?.proposedChanges || {};

  return (
    <AppShell
      title={`${project?.name || 'Project'} — Response Comparison`}
      subtitle="Compare later client replies safely — review and approve every change before updating"
      actions={
        <div className="flex items-center gap-2">
          <Link
            to={`/projects/${id}/history`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            View History
          </Link>
          <Link
            to={`/projects/${id}/brief`}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Brief &amp; Checklist <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        {/* Paste Client Response Form */}
        <form
          onSubmit={handleCompare}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Paste Client&apos;s Follow-Up Response
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                BriefReady will compare this against existing requirements and propose diffs without overwriting anything automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResponseText(SAMPLE_FOLLOWUP)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Wand2 className="h-3.5 w-3.5 text-indigo-600" />
              Load Sample Client Reply
            </button>
          </div>

          <textarea
            rows={6}
            required
            minLength={5}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Paste the client's reply email or chat message here..."
            className="mt-4 w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={forceDemo}
                onChange={(e) => setForceDemo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Force Demo Mode comparison
            </label>

            <button
              type="submit"
              disabled={comparing || !project?.analysis?.isAnalyzed}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {comparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompare className="h-4 w-4" />}
              Compare with Previous Analysis
            </button>
          </div>
        </form>

        {/* Pending Proposed Changes Review */}
        {pending && (
          <div className="space-y-5 rounded-xl border-2 border-indigo-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Proposed Changes — Human Approval Required
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-600">{pending.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAllDecisions('approved')}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Approve All
                </button>
                <button
                  type="button"
                  onClick={() => setAllDecisions('rejected')}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject All
                </button>
                <button
                  type="button"
                  disabled={resolving}
                  onClick={handleResolve}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {resolving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm &amp; Apply Approved Changes
                </button>
              </div>
            </div>

            <AiModeBanner analysisSource={pending.analysisSource} modelName={pending.modelName} />

            <DiffSection
              title="Newly Confirmed Requirements"
              tone="emerald"
              items={pc.newlyConfirmed || []}
              decisions={decisions}
              onToggle={(idKey, val) => setDecisions((d) => ({ ...d, [idKey]: val }))}
              renderBody={(item) => (
                <>
                  <p className="text-xs text-slate-600">
                    Previously <span className="font-semibold">{item.previousClassification}</span> &rarr;{' '}
                    <span className="font-semibold text-emerald-700">CONFIRMED</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-700">{item.explanation}</p>
                </>
              )}
            />

            <DiffSection
              title="Modified Requirements"
              tone="amber"
              items={pc.modified || []}
              decisions={decisions}
              onToggle={(idKey, val) => setDecisions((d) => ({ ...d, [idKey]: val }))}
              renderBody={(item) => (
                <>
                  <p className="text-xs text-slate-500 line-through">{item.previousExplanation}</p>
                  <p className="mt-1 text-xs font-medium text-slate-800">{item.newExplanation}</p>
                </>
              )}
            />

            <DiffSection
              title="Added Requirements"
              tone="indigo"
              items={pc.added || []}
              decisions={decisions}
              onToggle={(idKey, val) => setDecisions((d) => ({ ...d, [idKey]: val }))}
              renderBody={(item) => (
                <p className="text-xs text-slate-700">
                  [{item.classification}] {item.explanation}
                </p>
              )}
            />

            <DiffSection
              title="Removed / Deferred Requirements"
              tone="rose"
              items={pc.removed || []}
              decisions={decisions}
              onToggle={(idKey, val) => setDecisions((d) => ({ ...d, [idKey]: val }))}
              renderBody={(item) => <p className="text-xs text-rose-800">{item.reason}</p>}
            />

            {/* Unresolved Questions */}
            {(pc.stillUnresolved || []).length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                  Questions That Remain Unresolved ({pc.stillUnresolved.length})
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-amber-950">
                  {pc.stillUnresolved.map((q, idx) => (
                    <li key={idx} className="rounded-lg bg-white/80 px-3 py-2 border border-amber-200/70">
                      <p className="font-medium">{q.question}</p>
                      {q.reason && <p className="mt-0.5 text-amber-800/90">{q.reason}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function DiffSection({ title, tone, items, decisions, onToggle, renderBody }) {
  if (!items.length) return null;

  const borders = {
    emerald: 'border-emerald-200 bg-emerald-50/40',
    amber: 'border-amber-200 bg-amber-50/40',
    indigo: 'border-indigo-200 bg-indigo-50/40',
    rose: 'border-rose-200 bg-rose-50/40',
  };

  return (
    <div className={`rounded-xl border p-4 ${borders[tone]}`}>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
        {title} ({items.length})
      </h3>
      <div className="mt-3 space-y-2.5">
        {items.map((item) => {
          const decision = decisions[item.changeId] || 'approved';
          return (
            <div
              key={item.changeId}
              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <div className="mt-1">{renderBody(item)}</div>
                {item.sourceQuote && (
                  <p className="mt-1.5 text-[11px] italic text-slate-500">
                    Client quote: &ldquo;{item.sourceQuote}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggle(item.changeId, 'approved')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    decision === 'approved'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(item.changeId, 'rejected')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    decision === 'rejected'
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
