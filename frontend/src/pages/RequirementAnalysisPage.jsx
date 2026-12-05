import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RefreshCw, FileText, GitCompare, Loader2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { ProjectStatusBadge } from '../components/common/StatusBadge.jsx';
import { AiModeBanner } from '../components/common/AiModeBanner.jsx';
import { SourceHighlighter } from '../components/analysis/SourceHighlighter.jsx';
import { RequirementsList } from '../components/analysis/RequirementsList.jsx';
import { RiskPanel } from '../components/analysis/RiskPanel.jsx';
import { FeasibilityPanel } from '../components/analysis/FeasibilityPanel.jsx';
import { QuestionGenerator } from '../components/analysis/QuestionGenerator.jsx';
import { SuggestionsPanel } from '../components/analysis/SuggestionsPanel.jsx';
import { projectsApi } from '../api/projectsApi.js';

export function RequirementAnalysisPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [selectedReqId, setSelectedReqId] = useState('');
  const [error, setError] = useState('');

  const loadProject = async () => {
    try {
      setError('');
      const res = await projectsApi.get(id);
      setProject(res.project);
      if (!selectedReqId && res.project.analysis?.requirements?.length) {
        setSelectedReqId(res.project.analysis.requirements[0].reqId);
      }
    } catch (err) {
      setError(err.message || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const res = await projectsApi.analyze(id, {});
      setProject(res.project);
    } catch (err) {
      setError(err.message || 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleToggleInclude = async (reqId) => {
    setTogglingId(reqId);
    try {
      const res = await projectsApi.toggleRequirementInBrief(id, reqId);
      setProject(res.project);
    } catch (err) {
      setError(err.message || 'Could not update requirement inclusion.');
    } finally {
      setTogglingId('');
    }
  };

  const handleToggleQuestion = async (questionId) => {
    try {
      const res = await projectsApi.toggleQuestion(id, questionId);
      setProject(res.project);
    } catch (err) {
      setError(err.message || 'Could not toggle question status.');
    }
  };

  const handleUpdateTeamContext = async (teamContext) => {
    try {
      setError('');
      const res = await projectsApi.update(id, { teamContext });
      setProject(res.project);
    } catch (err) {
      setError(err.message || 'Failed to update capacity context.');
    }
  };

  if (loading) {
    return (
      <AppShell title="Requirement Analysis">
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading project analysis...
        </div>
      </AppShell>
    );
  }

  if (!project) {
    return (
      <AppShell title="Project Not Found">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || 'Unable to load project.'}
        </div>
      </AppShell>
    );
  }

  const analysis = project.analysis || {};

  return (
    <AppShell
      title={project.name}
      subtitle={project.clientName ? `Client: ${project.clientName}` : 'Requirement Extraction & Risk Analysis'}
      actions={
        <div className="flex items-center gap-2">
          <ProjectStatusBadge status={project.status} />
          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            {analysis.isAnalyzed ? 'Re-Analyze' : 'Analyze Requirements'}
          </button>
          <Link
            to={`/projects/${id}/brief`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <FileText className="h-3.5 w-3.5" />
            Project Brief
          </Link>
          <Link
            to={`/projects/${id}/compare`}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare Reply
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

        <AiModeBanner
          analysisSource={analysis.analysisSource}
          modelName={analysis.modelName}
        />

        {!analysis.isAnalyzed ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              This project has not been analyzed yet. Click &ldquo;Analyze Requirements&rdquo; to extract requirements, risks, and client questions.
            </p>
            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyze}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {analyzing && <Loader2 className="h-4 w-4 animate-spin" />}
              Analyze Requirements
            </button>
          </div>
        ) : (
          <>
            {/* Side-by-Side Source Highlighting + Requirements */}
            <div className="grid gap-6 lg:grid-cols-2">
              <SourceHighlighter
                originalRequest={project.originalRequest}
                requirements={analysis.requirements || []}
                selectedReqId={selectedReqId}
                onSelectReq={setSelectedReqId}
              />
              <RequirementsList
                requirements={analysis.requirements || []}
                selectedReqId={selectedReqId}
                onSelectReq={setSelectedReqId}
                onToggleInclude={handleToggleInclude}
                togglingId={togglingId}
              />
            </div>

            {/* Risk Detector + Feasibility Checker */}
            <div className="grid gap-6 lg:grid-cols-2">
              <RiskPanel risks={analysis.risks || []} />
              <FeasibilityPanel
                feasibility={analysis.feasibility}
                teamContext={project.teamContext}
                onUpdateTeamContext={handleUpdateTeamContext}
              />
            </div>

            {/* Client Questions + Copy-ready Message */}
            <QuestionGenerator
              questions={analysis.clientQuestions || []}
              draftMessage={analysis.draftClientMessage}
              onToggleQuestion={handleToggleQuestion}
            />

            {/* Improvement Suggestions */}
            <SuggestionsPanel suggestions={analysis.suggestions || []} />
          </>
        )}
      </div>
    </AppShell>
  );
}
