import { NavLink, Link, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FileSearch,
  FileText,
  GitCompare,
  History,
  LogOut,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { id: projectId } = useParams();

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-15 items-center justify-between border-b border-slate-100 px-4">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-slate-900">BriefReady</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>
            <div className="space-y-1">
              <NavLink to="/dashboard" onClick={onClose} className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/projects/new" onClick={onClose} className={navLinkClass}>
                <PlusCircle className="h-4 w-4" />
                New Project
              </NavLink>
              <NavLink to="/history" onClick={onClose} className={navLinkClass}>
                <History className="h-4 w-4" />
                Project History
              </NavLink>
            </div>
          </div>

          {projectId && (
            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Project
              </p>
              <div className="space-y-1">
                <NavLink
                  to={`/projects/${projectId}/analysis`}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <FileSearch className="h-4 w-4" />
                  Requirement Analysis
                </NavLink>
                <NavLink
                  to={`/projects/${projectId}/brief`}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <FileText className="h-4 w-4" />
                  Project Brief &amp; Checklist
                </NavLink>
                <NavLink
                  to={`/projects/${projectId}/compare`}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <GitCompare className="h-4 w-4" />
                  Response Comparison
                </NavLink>
                <NavLink
                  to={`/projects/${projectId}/history`}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <History className="h-4 w-4" />
                  Audit &amp; History
                </NavLink>
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="truncate text-xs capitalize text-slate-500">{user?.role || 'freelancer'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
