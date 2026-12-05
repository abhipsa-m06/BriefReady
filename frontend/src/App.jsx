import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { NewProjectPage } from './pages/NewProjectPage.jsx';
import { RequirementAnalysisPage } from './pages/RequirementAnalysisPage.jsx';
import { ProjectBriefPage } from './pages/ProjectBriefPage.jsx';
import { ResponseComparisonPage } from './pages/ResponseComparisonPage.jsx';
import { ProjectHistoryPage } from './pages/ProjectHistoryPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading BriefReady...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute>
                <NewProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/analysis"
            element={
              <ProtectedRoute>
                <RequirementAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/brief"
            element={
              <ProtectedRoute>
                <ProjectBriefPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/compare"
            element={
              <ProtectedRoute>
                <ResponseComparisonPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/history"
            element={
              <ProtectedRoute>
                <ProjectHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <ProjectHistoryPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
