"use client";

import * as React from "react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentMockDrivesPage() {
  const [targetRole, setTargetRole] = React.useState("Backend Developer");
  const [session, setSession] = React.useState<Record<string, unknown> | null>(null);
  const [attempts, setAttempts] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reportMsg, setReportMsg] = React.useState<string | null>(null);

  const [aptAnswers, setAptAnswers] = React.useState<Record<string, number>>({});
  const [codeAnswers, setCodeAnswers] = React.useState<Record<string, string>>({});
  const [intAnswers, setIntAnswers] = React.useState<Record<string, string>>({});

  const loadAttempts = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.listAssessmentAttempts();
      setAttempts(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attempts");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAttempts();
  }, [loadAttempts]);

  const handleStart = async () => {
    setError(null);
    setReportMsg(null);
    try {
      const res = await studentApi.startMockDrive(targetRole);
      setSession(res.data);
      setAptAnswers({});
      setCodeAnswers({});
      setIntAnswers({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start mock drive");
    }
  };

  const handleSubmitAptitude = async () => {
    const apt = session?.aptitude as Record<string, unknown> | undefined;
    if (!apt) return;
    setError(null);
    try {
      const res = await studentApi.submitAptitude(String(apt.attempt_id), aptAnswers);
      setReportMsg(
        `Aptitude scored deterministically: ${String(res.data.score)}/${String(res.data.total_questions)}.`
      );
      await loadAttempts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit aptitude");
    }
  };

  const handleSubmitCoding = async () => {
    const coding = session?.coding as Record<string, unknown> | undefined;
    if (!coding) return;
    setError(null);
    const qs = (coding.questions as Array<Record<string, unknown>>) || [];
    const payload: Record<string, { language: string; code: string }> = {};
    for (const q of qs) {
      payload[String(q.id)] = {
        language: "python",
        code: codeAnswers[String(q.id)] ?? String(q.starter_python || ""),
      };
    }
    try {
      const res = await studentApi.submitCoding(String(coding.attempt_id), payload);
      setReportMsg(
        res.data.sandbox_configured
          ? `Machine test evaluated: ${String(res.data.score)}/20.`
          : "Machine test saved safely. Isolated sandbox (JUDGE0_API_URL) is not configured on this host."
      );
      await loadAttempts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit coding test");
    }
  };

  const handleSubmitInterview = async () => {
    const interview = session?.interview as Record<string, unknown> | undefined;
    if (!interview) return;
    setError(null);
    try {
      const res = await studentApi.submitInterview(String(interview.attempt_id), intAnswers);
      setReportMsg(`Interview practice evaluated: ${String(res.data.score)}/25.`);
      await loadAttempts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit interview");
    }
  };

  const apt = session?.aptitude as Record<string, unknown> | undefined;
  const coding = session?.coding as Record<string, unknown> | undefined;
  const interview = session?.interview as Record<string, unknown> | undefined;

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Mock Drives"
          title="Mock Placement Drive & Personal Report"
          description="3 rounds: Aptitude (30 randomized MCQs), Machine Test (2 x 10 marks), and Role Interview."
        />

        {error ? <ErrorState message={error} onRetry={loadAttempts} /> : null}
        {reportMsg ? <SuccessBanner title="Round Submitted" message={reportMsg} /> : null}

        <Card>
          <CardHeader>
            <CardTitle>Start New Mock Drive</CardTitle>
            <CardDescription>Select your target role to generate a 3-round mock session</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target role (e.g. Backend Developer)"
            />
            <Button onClick={handleStart}>Start 3-Round Mock Drive</Button>
          </CardContent>
        </Card>

        {session ? (
          <div className="space-y-6">
            {/* Round 1: Aptitude */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Round 1: Aptitude ({String(apt?.total_marks ?? 30)} Questions)</CardTitle>
                  <CardDescription>Deterministic MCQ scoring</CardDescription>
                </div>
                <Button size="sm" onClick={handleSubmitAptitude}>Submit Aptitude</Button>
              </CardHeader>
              <CardContent className="max-h-96 space-y-4 overflow-y-auto">
                {((apt?.questions as Array<Record<string, unknown>>) || []).map((q, idx) => (
                  <div key={String(q.id)} className="rounded border border-border p-3 text-xs">
                    <p className="font-medium text-ink">
                      {idx + 1}. [{String(q.topic)}] {String(q.prompt)}
                    </p>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {((q.options as string[]) || []).map((opt, oIdx) => (
                        <label key={oIdx} className="flex items-center gap-2 text-ink-secondary">
                          <input
                            type="radio"
                            name={`q-${String(q.id)}`}
                            checked={aptAnswers[String(q.id)] === oIdx}
                            onChange={() => setAptAnswers((p) => ({ ...p, [String(q.id)]: oIdx }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Round 2: Machine Test */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Round 2: Machine Test (2 Coding Questions, 10 Marks Each)</CardTitle>
                  <CardDescription>Executed only in an isolated external runner, never inside FastAPI</CardDescription>
                </div>
                <Button size="sm" onClick={handleSubmitCoding}>Submit Coding</Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {((coding?.questions as Array<Record<string, unknown>>) || []).map((q, idx) => (
                  <div key={String(q.id)} className="space-y-2 rounded border border-border p-3 text-xs">
                    <p className="font-semibold text-ink">
                      Problem {idx + 1}: {String(q.title)} ({String(q.marks)} marks)
                    </p>
                    <p className="text-ink-secondary">{String(q.prompt)}</p>
                    <textarea
                      rows={5}
                      className="w-full rounded-md border border-border bg-background p-2 font-mono text-xs text-ink"
                      value={codeAnswers[String(q.id)] ?? String(q.starter_python || "")}
                      onChange={(e) => setCodeAnswers((p) => ({ ...p, [String(q.id)]: e.target.value }))}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Round 3: Interview */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Round 3: Structured Role Interview</CardTitle>
                  <CardDescription>Practice evaluation rubric (explainable, non-decisional)</CardDescription>
                </div>
                <Button size="sm" onClick={handleSubmitInterview}>Submit Interview</Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {((interview?.questions as Array<Record<string, unknown>>) || []).map((q, idx) => (
                  <div key={String(q.id)} className="space-y-2 rounded border border-border p-3 text-xs">
                    <p className="font-medium text-ink">
                      Q{idx + 1} [{String(q.topic)}]: {String(q.prompt)}
                    </p>
                    <textarea
                      rows={3}
                      placeholder="Write a structured response explaining architecture, trade-offs, and evidence..."
                      className="w-full rounded-md border border-border bg-surface p-2 text-xs text-ink"
                      value={intAnswers[String(q.id)] ?? ""}
                      onChange={(e) => setIntAnswers((p) => ({ ...p, [String(q.id)]: e.target.value }))}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : null}

        {/* Personal Reports & Attempt History */}
        <Card>
          <CardHeader>
            <CardTitle>Assessment History & Personal Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <LoadingState label="Loading history..." /> : null}
            {!loading && attempts.length === 0 ? (
              <EmptyState title="No attempts yet" description="Start a mock placement drive above to generate your personal report." />
            ) : (
              <div className="space-y-2 text-xs">
                {attempts.map((a) => {
                  const rep = (a.report_json as Record<string, unknown>) || {};
                  const weak = (rep.weak_topics as string[]) || [];
                  return (
                    <div key={String(a.id)} className="flex flex-col gap-1 rounded border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-ink">
                          Attempt ({String(rep.target_role || "General")}) — Score: {String(a.score)}
                        </p>
                        {weak.length > 0 ? (
                          <p className="text-muted">Weak topics: {weak.join(", ")}</p>
                        ) : null}
                      </div>
                      <Badge variant={a.status === "evaluated" ? "success" : "warning"}>
                        {String(a.status)}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </StudentShell>
  );
}
