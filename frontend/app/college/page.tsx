"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  FileBarChart2,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CollegeShell } from "@/components/college/college-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { collegeApi, type CollegeProfile, type CollegeStudentRow } from "@/services/college-api";

function heatmapCellClass(val: number): string {
  if (val >= 80) return "bg-emerald-100 text-emerald-900 border-emerald-200";
  if (val >= 60) return "bg-amber-100 text-amber-900 border-amber-200";
  return "bg-red-100 text-red-900 border-red-200";
}

export default function CollegeDashboardPage() {
  const [profile, setProfile] = React.useState<CollegeProfile | null>(null);
  const [students, setStudents] = React.useState<CollegeStudentRow[]>([]);
  const [analytics, setAnalytics] = React.useState<Record<string, unknown> | null>(null);
  const [interventions, setInterventions] = React.useState<Array<Record<string, unknown>>>([]);
  const [drives, setDrives] = React.useState<Array<Record<string, unknown>>>([]);
  const [aiQueue, setAiQueue] = React.useState<Array<Record<string, unknown>>>([]);
  const [stage4Pending, setStage4Pending] = React.useState(false);

  const [academicYear, setAcademicYear] = React.useState("AY 2025-26");
  const [deptFilter, setDeptFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profRes, studRes] = await Promise.all([
        collegeApi.getProfile(),
        collegeApi.listStudents(),
      ]);
      setProfile(profRes.data);
      setStudents(studRes.data);

      const [anRes, intRes, drvRes, aiRes] = await Promise.allSettled([
        collegeApi.getAnalyticsOverview(),
        collegeApi.listInterventions(),
        collegeApi.listDrives(),
        collegeApi.listAiQueue(),
      ]);

      let anyMissing = false;
      if (anRes.status === "fulfilled") setAnalytics(anRes.value.data);
      else anyMissing = true;
      if (intRes.status === "fulfilled") setInterventions(intRes.value.data);
      else anyMissing = true;
      if (drvRes.status === "fulfilled") setDrives(drvRes.value.data);
      else anyMissing = true;
      if (aiRes.status === "fulfilled") setAiQueue(aiRes.value.data);
      else anyMissing = true;
      setStage4Pending(anyMissing);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load college dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const kpis = (analytics?.kpis as Record<string, unknown>) || {};
  const heatmapRows =
    (analytics?.heatmap as Array<{ skill: string; departments: Record<string, number> }>) || [];
  const heatmapDepts = (analytics?.departments as string[]) || [];
  const emergingGaps =
    (analytics?.emerging_gaps as Array<{ skill: string; demand_pct: number; coverage_pct: number }>) ||
    [];
  const forecastSeries =
    (analytics?.forecast_series as Array<{ label: string; historical?: number; forecast?: number }>) ||
    [];
  const forecastSummary = (analytics?.forecast_summary as Record<string, unknown>) || {};

  const sparklineData = (analytics?.enrollment_trend as Array<{ v: number }>) || [
    { v: Math.max(1, students.length) },
    { v: Math.max(1, students.length) },
  ];

  const handleAiDecision = async (id: string, decision: "approved" | "rejected") => {
    try {
      await collegeApi.reviewAiItem(id, { decision });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit AI review decision");
    }
  };

  return (
    <CollegeShell collegeName={profile?.name || "Tech University"}>
      <div className="space-y-5">
        {/* Welcome Header */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Good morning, Placement Team
            </h1>
            <p className="mt-0.5 text-sm text-ink-secondary">
              {profile
                ? `${profile.name} (${profile.code}) — Institutional placement intelligence at a glance.`
                : "Institutional placement intelligence at a glance."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              aria-label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-32"
            >
              <option value="AY 2025-26">AY 2025-26</option>
              <option value="AY 2026-27">AY 2026-27</option>
            </Select>
            <Link
              href="/college/ai-queue"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3.5 text-xs font-semibold text-violet-700 transition-all duration-150 hover:bg-violet-100 active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Insights
            </Link>
            <Link
              href="/college/reports"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white shadow-sm transition-all duration-150 hover:bg-accent-hover active:scale-[0.98]"
            >
              <FileBarChart2 className="h-4 w-4" />
              Generate Institutional Report
            </Link>
          </div>
        </div>

        {stage4Pending && !loading && !error ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
            <span>
              <strong>Stage 4 Frontend Ready:</strong> Live institutional student count is connected;
              analytics, outreach, calendar, and AI queue endpoints will populate automatically once
              Stage 4 backend services are implemented.
            </span>
            <Badge variant="warning">Backend Stage 4 Pending</Badge>
          </div>
        ) : null}

        {loading ? <LoadingState label="Loading institutional workspace..." /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={loadAll} /> : null}

        {!loading && !error ? (
          <>
            {/* Row 1: 4 Institutional KPI Cards with Sparklines */}
            <div
              className="animate-fade-up grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              style={{ animationDelay: "40ms" }}
            >
              <Card className="border-blue-100/90 bg-gradient-to-br from-blue-50/70 to-surface transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-accent">
                        <Users className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">
                        Students Enrolled
                      </span>
                    </div>
                    <p className="text-2xl font-bold tabular-nums text-ink">{students.length}</p>
                    <p className="text-[11px] text-emerald-700">Scoped to college tenant</p>
                  </div>
                  <div className="h-12 w-20">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparklineData}>
                        <Area type="monotone" dataKey="v" stroke="#2563eb" fill="#dbeafe" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-surface">
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                        <Award className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">Placement Rate</span>
                    </div>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {kpis.placement_rate !== undefined ? `${String(kpis.placement_rate)}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Confirmed accepted offers</p>
                  </div>
                  <div className="h-12 w-20">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparklineData}>
                        <Area type="monotone" dataKey="v" stroke="#10b981" fill="#d1fae5" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-violet-100 bg-gradient-to-br from-violet-50/60 to-surface">
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                        <ShieldCheck className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">
                        Verified Skill Coverage
                      </span>
                    </div>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {kpis.verified_skill_coverage !== undefined
                        ? `${String(kpis.verified_skill_coverage)}%`
                        : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Evidence-backed cohort skills</p>
                  </div>
                  <div className="h-12 w-20">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparklineData}>
                        <Area type="monotone" dataKey="v" stroke="#7c3aed" fill="#ede9fe" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-amber-100 bg-gradient-to-br from-amber-50/60 to-surface">
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                        <Briefcase className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">
                        Offers Received
                      </span>
                    </div>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {kpis.offers_received !== undefined ? String(kpis.offers_received) : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Active campus season</p>
                  </div>
                  <div className="h-12 w-20">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparklineData}>
                        <Area type="monotone" dataKey="v" stroke="#d97706" fill="#fef3c7" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Row 2: Batch Skill Coverage Heatmap, Emerging Industry Gaps, Predictive Placement */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                  <div>
                    <CardTitle>Batch Skill Coverage</CardTitle>
                    <CardDescription>Verified cohort proficiency by department</CardDescription>
                  </div>
                  <Select
                    aria-label="Filter department"
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="w-32"
                  >
                    <option value="all">All Depts</option>
                    {heatmapDepts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </CardHeader>
                <CardContent>
                  {heatmapRows.length === 0 ? (
                    <EmptyState
                      title="No Cohort Heatmap Data"
                      description="Skill coverage matrix will render once Stage 4 cohort analytics endpoint is active."
                    />
                  ) : (
                    <div className="space-y-3">
                      <div className="overflow-x-auto">
                        <table className="w-full text-center text-xs">
                          <thead>
                            <tr className="text-muted">
                              <th className="py-1.5 text-left font-medium">Skill</th>
                              {heatmapDepts
                                .filter((d) => deptFilter === "all" || d === deptFilter)
                                .map((d) => (
                                  <th key={d} className="px-1.5 py-1.5 font-medium">
                                    {d}
                                  </th>
                                ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {heatmapRows.map((row) => (
                              <tr key={row.skill}>
                                <td className="py-1.5 pr-2 text-left font-medium text-ink">
                                  {row.skill}
                                </td>
                                {heatmapDepts
                                  .filter((d) => deptFilter === "all" || d === deptFilter)
                                  .map((d) => {
                                    const val = row.departments[d] ?? 0;
                                    return (
                                      <td key={d} className="p-1">
                                        <span
                                          className={`inline-block w-full rounded border px-2 py-1 font-semibold tabular-nums ${heatmapCellClass(
                                            val
                                          )}`}
                                        >
                                          {val}%
                                        </span>
                                      </td>
                                    );
                                  })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex items-center justify-center gap-4 text-[11px] text-muted">
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 80–100%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> 60–79%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> &lt;60%
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-3">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-1.5">
                    <Lightbulb className="h-4 w-4 text-amber-500" />
                    <CardTitle>Emerging Skill Gaps</CardTitle>
                  </div>
                  <Link
                    href="/college/intelligence"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Details
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {emergingGaps.length === 0 ? (
                    <EmptyState
                      title="No Gap Alerts"
                      description="Run the Industry Skill-Gap Profiler to compare JD demand vs cohort coverage."
                    />
                  ) : (
                    emergingGaps.slice(0, 4).map((g) => (
                      <div key={g.skill} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-ink">{g.skill}</span>
                          <span className="text-[11px] text-muted">
                            {g.demand_pct}% Demand • {g.coverage_pct}% Covered
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${g.coverage_pct}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-accent" />
                    <CardTitle>Predictive Placement</CardTitle>
                  </div>
                  <Link
                    href="/college/predictions"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View Report
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {forecastSeries.length === 0 ? (
                    <EmptyState
                      title="Forecast Not Generated"
                      description="Requires >=20 confirmed outcomes or deterministic baseline generation."
                    />
                  ) : (
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={forecastSeries}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="historical" stroke="#2563eb" strokeWidth={2} />
                          <Line
                            type="monotone"
                            dataKey="forecast"
                            stroke="#7c3aed"
                            strokeDasharray="4 4"
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {forecastSummary.support_count !== undefined ? (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>
                        <strong>{String(forecastSummary.support_count)} Students</strong> flagged for
                        officer intervention review.
                      </span>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>

            {/* Row 3: Student Interventions, Placement Drives & Calendar, AI Approval Centre */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Student Interventions</CardTitle>
                  <Link
                    href="/college/analytics"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View All <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {interventions.length === 0 ? (
                    <EmptyState
                      title="No Active Interventions"
                      description="Create cohort skill initiatives from Skill Analytics."
                    />
                  ) : (
                    <div className="space-y-2 text-xs">
                      {interventions.slice(0, 4).map((iv) => (
                        <div
                          key={String(iv.id)}
                          className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
                        >
                          <div>
                            <p className="font-semibold text-ink">{String(iv.title)}</p>
                            <p className="text-[11px] text-muted">{String(iv.skill_name || "Cohort")}</p>
                          </div>
                          <Badge variant={iv.status === "completed" ? "success" : "info"}>
                            {String(iv.status)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Placement Drives & Calendar</CardTitle>
                  <Link
                    href="/college/drives"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View Calendar <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {drives.length === 0 ? (
                    <EmptyState
                      title="No Scheduled Drives"
                      description="Create or schedule a placement drive to populate the institutional calendar."
                    />
                  ) : (
                    <div className="space-y-2 text-xs">
                      {drives.slice(0, 3).map((d) => (
                        <div
                          key={String(d.id)}
                          className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{String(d.title)}</p>
                            <p className="flex items-center gap-1 text-[11px] text-muted">
                              <Calendar className="h-3 w-3" />
                              {String(d.drive_date || "TBD")}
                            </p>
                          </div>
                          <Badge variant="info">{String(d.status)}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-2">
                    <CardTitle>AI Approval Centre</CardTitle>
                    {aiQueue.length > 0 ? <Badge variant="danger">{aiQueue.length}</Badge> : null}
                  </div>
                  <Link
                    href="/college/ai-queue"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View All <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {aiQueue.length === 0 ? (
                    <EmptyState
                      title="Approval Queue Clear"
                      description="AI recommendations requiring officer review appear here."
                    />
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {aiQueue.slice(0, 3).map((item) => (
                        <div
                          key={String(item.id)}
                          className="rounded-lg border border-border bg-background p-2.5"
                        >
                          <p className="font-semibold text-ink">{String(item.title)}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{String(item.explanation)}</p>
                          <div className="mt-2 flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => void handleAiDecision(String(item.id), "approved")}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => void handleAiDecision(String(item.id), "rejected")}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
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
