import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Loader2, Wand2, FlaskConical } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { projectsApi } from '../api/projectsApi.js';

const SAMPLE_REQUEST = `Hi! We need a modern, clean web app for our boutique fitness studio called PulseClub.
Members should be able to sign up, log in, view weekly class schedules, and book classes online.
We also want Stripe payment integration for monthly subscriptions and an admin dashboard where instructors can see bookings and export CSV reports.
Make it super fast, user-friendly, and mobile responsive — ideally similar to Mindbody etc.
Can we launch this in 4 days before our grand opening?`;

export function NewProjectPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [originalRequest, setOriginalRequest] = useState('');
  const [availableTime, setAvailableTime] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [skills, setSkills] = useState('');
  const [tools, setTools] = useState('');
  const [constraints, setConstraints] = useState('');
  const [forceDemo, setForceDemo] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadSample = () => {
    setName('PulseClub Class Booking Platform');
    setClientName('PulseClub Studio');
    setOriginalRequest(SAMPLE_REQUEST);
    setAvailableTime('2 weeks part-time (20 hrs/week)');
    setTeamSize('1 full-stack developer');
    setSkills('React, Node.js, Express, MongoDB');
    setTools('Stripe, Vercel, MongoDB Atlas');
    setConstraints('Free-tier hosting preferred for MVP');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const created = await projectsApi.create({
        name,
        clientName,
        originalRequest,
        teamContext: {
          availableTime,
          teamSize,
          skills,
          tools,
          constraints,
        },
      });

      const projectId = created.project._id;
      await projectsApi.analyze(projectId, { forceDemo });
      navigate(`/projects/${projectId}/analysis`);
    } catch (err) {
      setError(err.message || 'Failed to create and analyze project.');
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="New Project Scope"
      subtitle="Paste an informal client message to extract confirmed, unclear, and missing requirements"
      actions={
        <button
          type="button"
          onClick={loadSample}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Wand2 className="h-3.5 w-3.5 text-indigo-600" />
          Load Sample Client Request
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">1. Project Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Project Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., PulseClub Booking Portal"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Client Name (optional)
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g., Acme Corp / Sarah M."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Original Client Request <span className="text-rose-500">*</span>
            </label>
            <p className="mb-2 text-xs text-slate-500">
              Paste emails, WhatsApp/Slack messages, or raw discovery notes verbatim. BriefReady
              will highlight confirmed vs. vague phrases right inside this text.
            </p>
            <textarea
              required
              minLength={10}
              rows={8}
              value={originalRequest}
              onChange={(e) => setOriginalRequest(e.target.value)}
              placeholder="Paste the client's informal project request here..."
              className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                2. Delivery &amp; Feasibility Context (Optional)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Used by the Risk &amp; Feasibility Checker. Leave blank if unknown — BriefReady will
                never invent missing capacity details.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Available Time / Schedule
              </label>
              <input
                type="text"
                value={availableTime}
                onChange={(e) => setAvailableTime(e.target.value)}
                placeholder="e.g., 3 weeks, 25 hrs/week"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Team Size</label>
              <input
                type="text"
                value={teamSize}
                onChange={(e) => setTeamSize(e.target.value)}
                placeholder="e.g., 1 full-stack developer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Team Skills / Stack
              </label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g., React, Node.js, MongoDB"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Available Tools / Infrastructure
              </label>
              <input
                type="text"
                value={tools}
                onChange={(e) => setTools(e.target.value)}
                placeholder="e.g., Vercel, MongoDB Atlas, Stripe"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-slate-700">Constraints</label>
            <input
              type="text"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g., Free-tier tools only, GDPR compliance needed"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 sm:flex-row sm:items-center">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={forceDemo}
              onChange={(e) => setForceDemo(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <FlaskConical className="h-4 w-4 text-amber-600" />
            <span>Run in Demo Mode (deterministic analyzer, no external LLM call)</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Requirements...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze Requirements
              </>
            )}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
