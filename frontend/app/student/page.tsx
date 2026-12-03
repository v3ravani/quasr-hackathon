"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  FileText,
  FolderGit2,
  GitBranch,
  Gauge,
  MessageSquare,
  Puzzle,
  Rocket,
  Star,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StudentShell } from "@/components/student/student-shell";
import type { ShellNotification } from "@/components/shared/dashboard-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { studentApi } from "@/services/student-api";

function formatShortDate(iso: unknown): string {
  if (!iso || typeof iso !== "string") return "Recently";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function StudentOverviewPage() {
  const [overview, setOverview] = React.useState<Record<string, unknown> | null>(null);
  const [companies, setCompanies] = React.useState<Array<Record<string, unknown>>>([]);
  const [drives, setDrives] = React.useState<Array<Record<string, unknown>>>([]);
  const [attempts, setAttempts] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, comp, drv, att] = await Promise.all([
        studentApi.getOverview(),
        studentApi.getTargetCompanies(),
        studentApi.listDrives(),
        studentApi.listAssessmentAttempts(),
      ]);
      setOverview(ov.data);
      setCompanies(comp.data);
      setDrives(drv.data);
      setAttempts(att.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load student overview");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const student = (overview?.student as Record<string, unknown>) || {};
  const counts = (overview?.counts as Record<string, number>) || {};
  const completeness = (overview?.completeness as Record<string, unknown>) || {};
  const github = (overview?.github as Record<string, unknown>) || {};
  const learning = (overview?.learning as Record<string, unknown>) || {};
  const readiness = (overview?.readiness as Record<string, unknown>) || {};
  const skillGaps = (overview?.skill_gaps as Array<Record<string, unknown>>) || [];
  const assessmentSummary = (overview?.assessment_summary as Record<string, unknown>) || {};
  const notifications = (overview?.notifications as ShellNotification[]) || [];

  const pct = Number(completeness.percentage ?? 0);
  const overallReadiness = Number(readiness.overall_score ?? pct);
  const skillsMatchPct = Number(readiness.skills_match_pct ?? 0);
  const assessmentsPct = Number(readiness.assessments_pct ?? 0);
  const eligibilityLabel = String(readiness.eligibility_label ?? "Pending");

  const learningActivities =
    (learning.activities as Array<Record<string, unknown>>) || [];
  const learningPct = Number(learning.progress_pct ?? 0);

  const aptRound = assessmentSummary.aptitude as Record<string, number> | undefined;
  const codeRound = assessmentSummary.coding as Record<string, number> | undefined;
  const intRound = assessmentSummary.interview as Record<string, number> | undefined;
  const trendData =
    (assessmentSummary.trend as Array<{ label: string; pct: number; round_type: string }>) || [];

  const initials = String(student.full_name || "S")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <StudentShell notifications={notifications} readinessScore={overallReadiness}>
      <div className="space-y-5">
        {/* Welcome Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Welcome back{student.full_name ? `, ${String(student.full_name)}` : ""}
            </h1>
            <p className="mt-0.5 text-sm text-ink-secondary">
              Track your verified competency profile, close skill gaps, and prepare for campus drives.
            </p>
          </div>
          <Link
            href="/student/resume"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent-hover"
          >
            <FileText className="h-4 w-4" />
            Generate Resume
          </Link>
        </div>

        {loading ? <LoadingState label="Loading your placement dashboard..." /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={loadAll} /> : null}

        {!loading && !error && overview ? (
          <>
            {/* Row 1: Hero Profile Summary + GitHub Integration Card */}
            <div
              className="animate-fade-up grid gap-5 lg:grid-cols-12"
              style={{ animationDelay: "40ms" }}
            >
              <Card className="relative overflow-hidden lg:col-span-8">
                <div
                  aria-hidden="true"
                  className="h-1 w-full bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500"
                />
                <CardContent className="flex flex-col gap-5 py-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex items-center gap-4">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-lg font-bold text-white shadow-sm">
                      {initials}
                    </span>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate text-lg font-semibold text-ink">
                          {String(student.full_name || "Student")}
                        </h2>
                        <BadgeCheck className="h-4 w-4 shrink-0 text-accent" />
                      </div>
                      <p className="text-xs text-ink-secondary">
                        {student.department_name ? `${String(student.department_name)} • ` : ""}
                        {String(student.college_name || "College Tenant")}
                        {student.student_number ? ` • ${String(student.student_number)}` : ""}
                      </p>
                      <div className="pt-1">
                        <div className="mb-1 flex items-center justify-between gap-4 text-xs">
                          <span className="font-semibold text-ink">Profile {pct}% Complete</span>
                        </div>
                        <div className="h-2 w-56 max-w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-border bg-background px-3 py-2.5 text-center">
                      <FolderGit2 className="mx-auto mb-1 h-4 w-4 text-accent" />
                      <p className="text-lg font-bold tabular-nums text-ink">
                        {counts.projects ?? 0}
                      </p>
                      <p className="text-[11px] text-muted">Projects</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background px-3 py-2.5 text-center">
                      <Award className="mx-auto mb-1 h-4 w-4 text-violet-600" />
                      <p className="text-lg font-bold tabular-nums text-ink">
                        {counts.certificates ?? 0}
                      </p>
                      <p className="text-[11px] text-muted">Certificates</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background px-3 py-2.5 text-center">
                      <Briefcase className="mx-auto mb-1 h-4 w-4 text-sky-600" />
                      <p className="text-lg font-bold tabular-nums text-ink">
                        {counts.internships ?? 0}
                      </p>
                      <p className="text-[11px] text-muted">Internships</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background px-3 py-2.5 text-center">
                      <Gauge className="mx-auto mb-1 h-4 w-4 text-amber-500" />
                      <p className="text-lg font-bold tabular-nums text-ink">{pct}%</p>
                      <p className="text-[11px] text-muted">Profile Score</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card
                className={
                  github.connected
                    ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/40 lg:col-span-4"
                    : "lg:col-span-4"
                }
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 py-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white">
                        <GitBranch className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-ink">
                            {github.connected ? "GitHub Connected" : "GitHub Not Connected"}
                          </p>
                          {github.connected ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : null}
                        </div>
                        <p className="text-xs text-ink-secondary">
                          {github.connected
                            ? `@${String(github.username)} • Synced ${formatShortDate(github.last_synced_at)}`
                            : "Connect read-only OAuth to import repositories"}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/student/integrations"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-subtle"
                  >
                    Manage <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            </div>

            {/* Row 2: Skills Overview, Placement Readiness, Top Company Matches */}
            <div
              className="animate-fade-up grid gap-5 lg:grid-cols-12"
              style={{ animationDelay: "90ms" }}
            >
              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Skills Overview</CardTitle>
                  <Link href="/student/skills" className="text-xs font-medium text-accent hover:underline">
                    Manage
                  </Link>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-2.5">
                  <Link
                    href="/student/skills"
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <span className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {counts.verified_skills ?? 0}
                    </p>
                    <p className="text-xs font-semibold text-emerald-900">Verified</p>
                    <p className="text-[11px] text-emerald-700">Evidence backed</p>
                  </Link>
                  <Link
                    href="/student/skills"
                    className="rounded-xl border border-blue-200/80 bg-blue-50/80 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <span className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
                      <Star className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {counts.claimed_skills ?? 0}
                    </p>
                    <p className="text-xs font-semibold text-blue-900">Claimed</p>
                    <p className="text-[11px] text-accent">Needs Proof</p>
                  </Link>
                  <Link
                    href="/student/skills"
                    className="rounded-xl border border-rose-200/80 bg-rose-50/80 p-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <span className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white">
                      <Clock className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {counts.expired_skills ?? 0}
                    </p>
                    <p className="text-xs font-semibold text-red-900">Expired</p>
                    <p className="text-[11px] text-red-700">Renew Needed</p>
                  </Link>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="pb-3">
                  <CardTitle>Placement Readiness</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-5">
                  <ProgressRing value={overallReadiness} size={102} strokeWidth={10} />
                  <div className="flex-1 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-ink-secondary">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Skills Match
                      </span>
                      <span className="font-semibold tabular-nums text-emerald-700">
                        {skillsMatchPct}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-ink-secondary">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Profile Complete
                      </span>
                      <span className="font-semibold tabular-nums text-emerald-700">{pct}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-ink-secondary">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Assessments
                      </span>
                      <span className="font-semibold tabular-nums text-ink">{assessmentsPct}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-ink-secondary">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Eligibility
                      </span>
                      <span className="font-semibold text-emerald-700">{eligibilityLabel}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Top Company Matches</CardTitle>
                  <Link
                    href="/student/companies"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View All <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {companies.length === 0 ? (
                    <EmptyState
                      title="No Approved Companies"
                      description="No verified company openings available."
                    />
                  ) : (
                    companies.slice(0, 3).map((c) => (
                      <div
                        key={String(c.job_id)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-soft font-bold text-accent">
                            {String(c.company_name || "C").slice(0, 1)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {String(c.company_name)}
                            </p>
                            <p className="truncate text-[11px] text-muted">{String(c.job_title)}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-semibold tabular-nums text-ink">
                            {String(c.match_score)}%
                          </span>
                          <Badge
                            variant={
                              c.match_level === "High"
                                ? "success"
                                : c.match_level === "Medium"
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {String(c.match_level)}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Row 3: Your Skill Gaps, Learning Progress, Upcoming Placement Drives */}
            <div
              className="animate-fade-up grid gap-5 lg:grid-cols-12"
              style={{ animationDelay: "140ms" }}
            >
              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Your Skill Gaps</CardTitle>
                  <Link
                    href="/student/companies"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View Details <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {skillGaps.length === 0 ? (
                    <EmptyState
                      title="No Critical Gaps"
                      description="Your verified skills cover current verified roles."
                    />
                  ) : (
                    skillGaps.slice(0, 3).map((gap) => {
                      const cov = Number(gap.coverage_pct ?? 15);
                      const isCritical = gap.priority === "Critical";
                      return (
                        <div key={String(gap.skill_name)} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-ink">{String(gap.skill_name)}</span>
                            <Badge variant={isCritical ? "danger" : "warning"}>
                              {String(gap.priority)}
                            </Badge>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                isCritical ? "bg-red-500" : "bg-amber-500"
                              }`}
                              style={{ width: `${cov}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Learning Progress</CardTitle>
                  <Link
                    href="/student/learning"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View Plan <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {learning.has_active_path ? (
                    <div className="flex items-center gap-4">
                      <ProgressRing
                        value={learningPct}
                        size={92}
                        strokeWidth={9}
                        label="Overall Progress"
                      />
                      <div className="min-w-0 flex-1 space-y-2 text-xs">
                        {learningActivities.slice(0, 4).map((act) => {
                          const done = act.status === "completed";
                          return (
                            <div
                              key={String(act.id)}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate text-ink-secondary">
                                {String(act.title)}
                              </span>
                              {done ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      title="No Active Roadmap"
                      description="Generate a personalized learning path to track milestones."
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Upcoming Placement Drives</CardTitle>
                  <Link
                    href="/student/drives"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View All <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {drives.length === 0 ? (
                    <EmptyState
                      title="No Published Drives"
                      description="Your college has no open drives yet."
                    />
                  ) : (
                    drives.slice(0, 2).map((d) => (
                      <div
                        key={String(d.id)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 font-bold text-accent">
                            {String(d.company_name || d.title || "D").slice(0, 1)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{String(d.title)}</p>
                            <p className="flex items-center gap-1 text-[11px] text-muted">
                              <Calendar className="h-3 w-3" />
                              {d.drive_date ? formatShortDate(d.drive_date) : "Scheduled"}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={
                            d.eligibility_status === "eligible"
                              ? "success"
                              : d.eligibility_status === "pending_review"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {d.eligibility_status === "eligible"
                            ? "Eligible"
                            : d.eligibility_status === "pending_review"
                            ? "Pending"
                            : "Not Eligible"}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Row 4: Mock Assessment Performance + Keep Learning CTA */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle>Mock Assessment Performance</CardTitle>
                  <Link
                    href="/student/mock-drives"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    View Report <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-12">
                  <div className="grid gap-3 sm:grid-cols-3 md:col-span-7">
                    <div className="rounded-xl border border-border bg-background p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-violet-100 text-violet-600">
                          <Puzzle className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-medium text-ink-secondary">Aptitude</span>
                      </div>
                      <p className="text-base font-bold tabular-nums text-ink">
                        {aptRound ? `${aptRound.score} / ${aptRound.max_marks}` : "0 / 30"}
                      </p>
                      <p className="text-[11px] text-muted">
                        ({aptRound ? `${aptRound.pct}%` : "Not attempted"})
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{ width: `${aptRound ? aptRound.pct : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-background p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-100 text-accent">
                          <Code2 className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-medium text-ink-secondary">Coding</span>
                      </div>
                      <p className="text-base font-bold tabular-nums text-ink">
                        {codeRound ? `${codeRound.score} / ${codeRound.max_marks}` : "0 / 20"}
                      </p>
                      <p className="text-[11px] text-muted">
                        ({codeRound ? `${codeRound.pct}%` : "Not attempted"})
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${codeRound ? codeRound.pct : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-background p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
                          <MessageSquare className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-medium text-ink-secondary">Interview</span>
                      </div>
                      <p className="text-base font-bold tabular-nums text-ink">
                        {intRound ? `${intRound.score} / ${intRound.max_marks}` : "0 / 25"}
                      </p>
                      <p className="text-[11px] text-muted">
                        ({intRound ? `${intRound.pct}%` : "Not attempted"})
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${intRound ? intRound.pct : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="h-36 md:col-span-5">
                    {trendData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748b" }} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="pct"
                            stroke="#2563eb"
                            strokeWidth={2}
                            fill="#dbeafe"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background p-3 text-center">
                        <p className="text-xs font-medium text-ink">No trend data yet</p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          Complete a mock round ({attempts.length} recorded) to plot progress.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-indigo-100 bg-gradient-to-br from-blue-50 via-indigo-50/70 to-sky-50 lg:col-span-4">
                <CardContent className="flex h-full flex-col justify-between gap-4 py-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        Keep Learning,
                        <br />
                        Keep Growing!
                      </h3>
                      <p className="mt-1.5 text-xs text-ink-secondary">
                        {skillGaps.length > 0
                          ? `Focus next on ${String(skillGaps[0].skill_name)} to boost your placement readiness.`
                          : "Complete your learning roadmap to stay ahead for upcoming campus drives."}
                      </p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/80 text-accent shadow-sm">
                      <Rocket className="h-5 w-5" />
                    </span>
                  </div>
                  <Link
                    href="/student/learning"
                    className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white shadow-sm transition-colors hover:bg-accent-hover"
                  >
                    Continue Learning <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </StudentShell>
  );
}
