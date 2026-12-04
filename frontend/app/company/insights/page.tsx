"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Sparkles, TerminalSquare } from "lucide-react";
import { companyApi, type CompanyJob } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { PageHeader, Skeleton, Toast } from "@/components/v2/overlays-and-controls";

export default function CompanyInsightsPage() {
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [jdText, setJdText] = useState(
    "We are hiring a Software Engineer with strong Python, SQL, FastAPI, Docker, and React experience to build verified campus recruitment pipelines."
  );
  const [jdResult, setJdResult] = useState<Record<string, unknown> | null>(null);
  const [explainResult, setExplainResult] = useState<Record<string, unknown> | null>(null);
  const [evalResult, setEvalResult] = useState<Record<string, unknown> | null>(null);
  const [runs, setRuns] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [jobsRes, runsRes] = await Promise.all([
        companyApi.listJobs(),
        companyApi.listAiRuns(),
      ]);
      const jobList = jobsRes.data || [];
      setJobs(jobList);
      if (jobList.length > 0 && !selectedJobId) {
        setSelectedJobId(jobList[0].id);
      }
      setRuns(runsRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnalyzeJd = async () => {
    setBusyAction("jd");
    try {
      const res = await companyApi.analyzeJobDescription(jdText);
      setJdResult(res.data);
      setToastMsg("JD analyzed with prompt-injection sanitization.");
      const runsRes = await companyApi.listAiRuns();
      setRuns(runsRes.data || []);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExplainCandidates = async () => {
    if (!selectedJobId) return;
    setBusyAction("explain");
    try {
      const res = await companyApi.explainCandidates(selectedJobId);
      setExplainResult(res.data);
      setToastMsg("Generated transparent skill-match explanations.");
      const runsRes = await companyApi.listAiRuns();
      setRuns(runsRes.data || []);
    } finally {
      setBusyAction(null);
    }
  };

  const handleEvaluateSuite = async () => {
    setBusyAction("eval");
    try {
      const res = await companyApi.evaluateAiSuite();
      setEvalResult(res.data);
      setToastMsg("AI safety & evaluation suite completed.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="AI Recruitment Insights"
        subtitle="Advisory, evidence-backed AI agents with strict prompt-injection sanitization and human-in-the-loop governance."
        actions={
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleEvaluateSuite}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>{busyAction === "eval" ? "Running Eval..." : "Run Safety Eval Suite"}</span>
          </button>
        }
      />

      {evalResult && (
        <div className="mb-6 rounded-[14px] border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-emerald-900">
              AI Evaluation Suite Results
            </span>
            <StatusPill
              label={`${String(evalResult.passed_cases ?? 0)} / ${String(evalResult.total_cases ?? 0)} Passed`}
              tone="green"
            />
          </div>
          <p className="mt-1 text-xs text-emerald-800">
            Prompt-injection guard, structured schema validation, and deterministic fallback verified.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="JD Skill Extractor Agent"
          icon={<Sparkles className="h-4 w-4 text-violet-600" />}
          headerExtra={<StatusPill label="Suggested / Advisory" tone="indigo" />}
        >
          <textarea
            rows={4}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            className="w-full rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-bg)] p-3 text-xs text-[var(--v2-text)]"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={busyAction !== null || jdText.trim().length < 5}
              onClick={handleAnalyzeJd}
              className="rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busyAction === "jd" ? "Analyzing..." : "Extract Skills"}
            </button>
          </div>

          {jdResult && (
            <div className="mt-4 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-bg)] p-3 text-xs">
              <p className="font-semibold text-[var(--v2-text)]">
                {String(jdResult.summary || "Extracted skills")}
              </p>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[11px] text-[var(--v2-text-muted)]">
                {JSON.stringify(jdResult.structured_output ?? jdResult, null, 2)}
              </pre>
            </div>
          )}
        </Panel>

        <Panel
          title="Candidate Match Explanation Agent"
          icon={<Sparkles className="h-4 w-4 text-[var(--v2-primary)]" />}
          headerExtra={<StatusPill label="Suggested / Advisory" tone="indigo" />}
        >
          {loading ? (
            <Skeleton className="h-32" />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="flex-1 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-bg)] px-3 py-2 text-xs"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedJobId || busyAction !== null}
                  onClick={handleExplainCandidates}
                  className="rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {busyAction === "explain" ? "Explaining..." : "Explain Matches"}
                </button>
              </div>

              {explainResult && (
                <div className="mt-4 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-bg)] p-3 text-xs">
                  <p className="font-semibold text-[var(--v2-text)]">
                    {String(explainResult.summary || "Match explanation")}
                  </p>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[11px] text-[var(--v2-text-muted)]">
                    {JSON.stringify(explainResult.structured_output ?? explainResult, null, 2)}
                  </pre>
                </div>
              )}
            </>
          )}
        </Panel>
      </div>

      <Panel
        title="Recorded AI Agent Runs"
        icon={<TerminalSquare className="h-4 w-4" />}
        className="mt-6"
      >
        {loading ? (
          <Skeleton className="h-40" />
        ) : runs.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--v2-text-muted)]">
            No AI agent runs recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {runs.slice(0, 10).map((run) => (
              <div
                key={String(run.id)}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[var(--v2-text)]">
                    {String(run.agent_name || run.agent_type || "agent")}
                  </span>
                  <span className="ml-2 text-[var(--v2-text-muted)]">
                    {String(run.status || "completed")}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--v2-text-muted)]">
                  {run.created_at ? new Date(String(run.created_at)).toLocaleString() : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {toastMsg && <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />}
    </CompanyShell>
  );
}
