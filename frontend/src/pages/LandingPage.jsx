import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileText,
  GitCompare,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-lg font-semibold tracking-tight">BriefReady</span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  Log in
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:pt-22">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Project Scoping for Developers &amp; Freelancers
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Turn vague client messages into{' '}
            <span className="text-indigo-600">crystal-clear project scopes</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            Stop guessing what &ldquo;make it modern, fast, and launch in 3 days&rdquo; means.
            BriefReady separates confirmed facts from assumptions, flags deadline &amp; scope risks,
            drafts client clarification messages, and tracks every response safely.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={user ? '/projects/new' : '/auth?mode=signup'}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Scope a Project Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View Workspace
            </Link>
          </div>
        </div>

        {/* Visual Preview Card */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Client&apos;s Raw Message
              </p>
              <p className="mt-3 text-sm leading-7 text-slate-700">
                &ldquo;We need a{' '}
                <span className="rounded bg-amber-100 px-1 py-0.5 text-amber-900">
                  modern web app
                </span>{' '}
                with{' '}
                <span className="rounded bg-emerald-100 px-1 py-0.5 text-emerald-900">
                  user login and Stripe checkout
                </span>
                . Needs to be{' '}
                <span className="rounded bg-amber-100 px-1 py-0.5 text-amber-900">
                  ready in 3 days
                </span>{' '}
                and super scalable.&rdquo;
              </p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unclear
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Missing
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    CONFIRMED: Auth &amp; Stripe Checkout
                  </p>
                  <p className="text-xs text-slate-600">
                    Explicitly stated in client request and added to deliverables checklist.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    UNCLEAR: &ldquo;Modern&rdquo; &amp; &ldquo;3 days&rdquo; timeline
                  </p>
                  <p className="text-xs text-slate-600">
                    Flagged as deadline risk — prioritized question generated for client.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    MISSING: User Roles, Hosting &amp; Budget
                  </p>
                  <p className="text-xs text-slate-600">
                    Never assumed by AI — clearly separated until client confirms.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            Built for real client scoping workflows
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileSearchCardIcon,
                title: 'Source-Linked Highlighting',
                desc: 'See green, yellow, and red highlights mapped back to exact phrases in the client’s original message.',
              },
              {
                icon: ShieldAlert,
                title: 'Risk & Feasibility Checker',
                desc: 'Flags unrealistic deadlines, scope ambiguity, and missing capacity context without fabricating facts.',
              },
              {
                icon: FileText,
                title: 'Editable Brief & Checklist',
                desc: 'Choose which requirements belong in the brief and convert confirmed items into a live deliverables checklist.',
              },
              {
                icon: HelpCircle,
                title: 'Client Question Generator',
                desc: 'Prioritized questions for every unclear or missing detail, plus a ready-to-send client message.',
              },
              {
                icon: GitCompare,
                title: 'Human-Approved Diffs',
                desc: 'Paste follow-up replies later and approve or reject every proposed change before anything updates.',
              },
              {
                icon: CheckCircle2,
                title: 'Full Version History',
                desc: 'Preserve previous requirements, briefs, and client responses across every scoping iteration.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

function FileSearchCardIcon(props) {
  return <Sparkles {...props} />;
}
