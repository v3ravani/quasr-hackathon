"use client";

import * as React from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { collegeApi } from "@/services/college-api";

export default function CollegeIntelligencePage() {
  const [report, setReport] = React.useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await collegeApi.getIndustryReports();
      setReport(res.data);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRunProfiler = async () => {
    setRunning(true);
    setError(null);
    setMessage(null);
    try {
      await collegeApi.runSkillGapAgent({ window_days: 90 });
      setMessage("Industry Skill-Gap Profiler queued. Review recommendations in AI Approval Centre.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to run profiler.");
    } finally {
      setRunning(false);
    }
  };

  const trendSeries =
    (report?.demand_trends as Array<{ label: string; demand_pct: number; coverage_pct: number }>) ||
    [];
  const emergingSkills =
    (report?.emerging_skills as Array<{ skill: string; demand_pct: number; coverage_pct: number }>) ||
    [];

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Industry Intelligence"
          title="Industry Skill-Gap Intelligence"
          description="Authorized job-description skill demand compared against verified institutional cohort coverage."
          actions={
            <Button onClick={() => void handleRunProfiler()} disabled={running}>
              {running ? "Analyzing..." : "Run Skill-Gap Profiler"}
            </Button>
          }
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading industry intelligence..." /> : null}

        {!loading ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="py-4">
                  <p className="text-xs text-muted">Authorized JD Sources</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                    {report?.jd_count !== undefined ? String(report.jd_count) : "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="py-4">
                  <p className="text-xs text-muted">Emerging Skills Detected</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                    {emergingSkills.length || "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="py-4">
                  <p className="text-xs text-muted">Analysis Window</p>
                  <p className="mt-1 text-2xl font-bold text-ink">90 Days</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="py-4">
                  <p className="text-xs text-muted">Last Collected</p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {report?.last_collected_at ? String(report.last_collected_at) : "Pending Stage 4"}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader>
                  <CardTitle>Demand vs Cohort Coverage Trend</CardTitle>
                  <CardDescription>
                    Job-description demand frequency compared with verified student coverage
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                  {trendSeries.length === 0 ? (
                    <EmptyState
                      title="No Industry Trend Data"
                      description="Connects to GET /api/v1/college/intelligence/reports once JDs are ingested."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={trendSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="demand_pct" fill="#2563eb" radius={[4, 4, 0, 0]} />
                        <Line type="monotone" dataKey="coverage_pct" stroke="#e11d48" strokeWidth={2} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Top Emerging Skill Gaps</CardTitle>
                  <CardDescription>High demand, low verified cohort coverage</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {emergingSkills.length === 0 ? (
                    <EmptyState
                      title="No Emerging Gaps"
                      description="Click Run Skill-Gap Profiler to generate evidence-backed recommendations."
                    />
                  ) : (
                    emergingSkills.map((sk) => (
                      <div
                        key={sk.skill}
                        className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">{sk.skill}</p>
                          <p className="text-[11px] text-muted">
                            {sk.demand_pct}% JD Demand • {sk.coverage_pct}% Verified
                          </p>
                        </div>
                        <Badge variant="warning">Gap {sk.demand_pct - sk.coverage_pct}%</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </CollegeShell>
  );
}
