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

export default function StudentLearningPage() {
  const [paths, setPaths] = React.useState<Array<Record<string, unknown>>>([]);
  const [targetRole, setTargetRole] = React.useState("Backend Developer");
  const [repoUrls, setRepoUrls] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadPaths = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.listLearningPaths();
      setPaths(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load learning paths");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPaths();
  }, [loadPaths]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await studentApi.generateLearningPath(targetRole);
      setMessage(`Generated learning path for ${targetRole}.`);
      await loadPaths();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate learning path");
    }
  };

  const handleComplete = async (actId: string, isProject: boolean) => {
    setMessage(null);
    setError(null);
    try {
      const res = await studentApi.updateLearningActivity(actId, {
        status: "completed",
        repository_url: isProject ? repoUrls[actId] || undefined : undefined,
      });
      setMessage(
        res.data.created_evidence_id
          ? "Project completed and submitted as new skill evidence!"
          : "Activity marked completed."
      );
      await loadPaths();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update activity");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Learning Path"
          title="Personal Learning Path"
          description="Built from your skill gaps and mock drive reports. Completing mini-projects creates new skill evidence."
        />

        {error ? <ErrorState message={error} onRetry={loadPaths} /> : null}
        {message ? <SuccessBanner message={message} /> : null}

        <Card>
          <CardHeader>
            <CardTitle>Generate Roadmap</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Target role (e.g. Backend Developer)"
                required
              />
              <Button type="submit">Generate Learning Path</Button>
            </form>
          </CardContent>
        </Card>

        {loading ? <LoadingState label="Loading learning paths..." /> : null}

        {!loading && paths.length === 0 ? (
          <EmptyState title="No learning paths yet" description="Generate a roadmap above to close your skill gaps." />
        ) : (
          paths.map((p) => {
            const activities = (p.activities as Array<Record<string, unknown>>) || [];
            return (
              <Card key={String(p.id)}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>{String(p.target_role)}</CardTitle>
                    <CardDescription>{activities.length} prioritized tasks</CardDescription>
                  </div>
                  <Badge variant={p.status === "active" ? "info" : "neutral"}>{String(p.status)}</Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  {activities.map((act) => {
                    const isProject = act.activity_type === "project";
                    const done = act.status === "completed";
                    return (
                      <div key={String(act.id)} className="rounded-md border border-border p-3 text-xs">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-ink">{String(act.title)}</span>
                              <Badge variant={done ? "success" : "warning"}>{String(act.status)}</Badge>
                            </div>
                            <p className="mt-0.5 text-ink-secondary">{String(act.description)}</p>
                          </div>
                          {!done ? (
                            <Button size="sm" onClick={() => void handleComplete(String(act.id), isProject)}>
                              Mark Completed
                            </Button>
                          ) : null}
                        </div>
                        {isProject && !done ? (
                          <div className="mt-2">
                            <Input
                              placeholder="Optional project GitHub URL to submit as skill evidence"
                              value={repoUrls[String(act.id)] || ""}
                              onChange={(e) =>
                                setRepoUrls((prev) => ({ ...prev, [String(act.id)]: e.target.value }))
                              }
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </StudentShell>
  );
}
