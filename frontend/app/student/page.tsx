"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  FolderGit2,
  GitBranch,
  GraduationCap,
} from "lucide-react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { studentApi } from "@/services/student-api";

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
  const pct = Number(completeness.percentage ?? 0);

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Dashboard"
          title={`Welcome back${student.full_name ? `, ${String(student.full_name)}` : ""}`}
          description="Track your verified competency profile, close skill gaps, and prepare for campus drives."
          actions={
            <Link
              href="/student/resume"
              className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              <FileText className="h-4 w-4" />
              Generate Resume
            </Link>
          }
        />

        {loading ? <LoadingState label="Loading your placement dashboard..." /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={loadAll} /> : null}

        {!loading && !error && overview ? (
          <>
            {/* Profile Summary + GitHub Status Row */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardContent className="flex flex-col gap-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                        {String(student.full_name || "S").slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-ink">
                          {String(student.full_name || "Student")}
                        </h2>
                        <p className="text-xs text-muted">
                          {String(student.college_name || "College")}
                          {student.department_name ? ` • ${String(student.department_name)}` : ""}
                          {student.student_number ? ` • ID ${String(student.student_number)}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-secondary">Profile Completeness</span>
                        <span className="font-semibold tabular-nums text-ink">{pct}%</span>
                      </div>
                      <div className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-subtle">
                        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-md border border-border bg-background px-3 py-2">
                      <FolderGit2 className="mx-auto mb-1 h-4 w-4 text-accent" />
                      <p className="text-lg font-semibold tabular-nums">{counts.projects ?? 0}</p>
                      <p className="text-[11px] text-muted">Projects</p>
                    </div>
                    <div className="rounded-md border border-border bg-background px-3 py-2">
                      <Award className="mx-auto mb-1 h-4 w-4 text-accent" />
                      <p className="text-lg font-semibold tabular-nums">{counts.certificates ?? 0}</p>
                      <p className="text-[11px] text-muted">Certificates</p>
                    </div>
                    <div className="rounded-md border border-border bg-background px-3 py-2">
                      <Briefcase className="mx-auto mb-1 h-4 w-4 text-accent" />
                      <p className="text-lg font-semibold tabular-nums">{counts.internships ?? 0}</p>
                      <p className="text-[11px] text-muted">Internships</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardContent className="flex h-full flex-col justify-between gap-3 py-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-subtle">
                        <GitBranch className="h-4 w-4 text-ink" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {github.connected ? "GitHub Connected" : "GitHub Not Connected"}
                        </p>
                        <p className="text-xs text-muted">
                          {github.connected
                            ? `@${String(github.username)} (${String(github.status)})`
                            : "Read-only repository sync"}
                        </p>
                      </div>
                    </div>
                    <Badge variant={github.connected ? "success" : "neutral"}>
                      {github.connected ? "Active" : "Unlinked"}
                    </Badge>
                  </div>
                  <Link
                    href="/student/integrations"
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-border bg-background px-3 text-xs font-medium text-ink hover:bg-subtle"
                  >
                    Manage Integrations <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            </div>

            {/* Middle Row: Skills Overview, Readiness Factors, Top Company Matches */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Skills Overview</CardTitle>
                  <CardDescription>Evidence-gated skill verification status</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-center">
                    <p className="text-xl font-semibold tabular-nums text-emerald-800">
                      {counts.verified_skills ?? 0}
                    </p>
                    <p className="text-xs font-medium text-emerald-700">Verified</p>
                  </div>
                  <div className="rounded-md border border-blue-200 bg-accent-soft p-3 text-center">
                    <p className="text-xl font-semibold tabular-nums text-accent">
                      {counts.claimed_skills ?? 0}
                    </p>
                    <p className="text-xs font-medium text-accent">Claimed</p>
                  </div>
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-center">
                    <p className="text-xl font-semibold tabular-nums text-red-700">
                      {counts.expired_skills ?? 0}
                    </p>
                    <p className="text-xs font-medium text-red-600">Expired</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Placement Readiness</CardTitle>
                  <CardDescription>Transparent factor breakdown (not an opaque score)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Profile Completeness</span>
                    <span className="font-semibold tabular-nums text-ink">{pct}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Verified Skills</span>
                    <span className="font-semibold tabular-nums text-ink">
                      {counts.verified_skills ?? 0} verified
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Mock Assessments Completed</span>
                    <span className="font-semibold tabular-nums text-ink">{attempts.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Published College Drives</span>
                    <span className="font-semibold tabular-nums text-ink">
                      {counts.published_drives ?? 0}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Top Company Matches</CardTitle>
                    <CardDescription>Verified employers</CardDescription>
                  </div>
                  <Link href="/student/companies" className="text-xs font-medium text-accent hover:underline">
                    View All
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2">
                  {companies.length === 0 ? (
                    <EmptyState title="No Approved Companies" description="No verified company openings available." />
                  ) : (
                    companies.slice(0, 3).map((c) => (
                      <div
                        key={String(c.job_id)}
                        className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-ink">{String(c.company_name)}</p>
                          <p className="text-muted">{String(c.job_title)}</p>
                        </div>
                        <Badge
                          variant={
                            c.match_level === "High"
                              ? "success"
                              : c.match_level === "Medium"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {String(c.match_score)}% ({String(c.match_level)})
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Bottom Row: Learning Progress, Upcoming Drives, Mock Assessment CTA */}
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Learning Progress</CardTitle>
                    <CardDescription>
                      {learning.has_active_path
                        ? `Target: ${String(learning.target_role)}`
                        : "Generate a personalized roadmap"}
                    </CardDescription>
                  </div>
                  <Link href="/student/learning" className="text-xs font-medium text-accent hover:underline">
                    View Plan
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {learning.has_active_path ? (
                    <div className="flex items-center gap-2 text-xs text-ink-secondary">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>
                        {Number(learning.completed_activities ?? 0)} of{" "}
                        {Number(learning.total_activities ?? 0)} activities completed
                      </span>
                    </div>
                  ) : (
                    <EmptyState
                      title="No Active Path"
                      description="Select a target role in Learning Path to generate gap-closing tasks."
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Upcoming Placement Drives</CardTitle>
                    <CardDescription>Published college drives</CardDescription>
                  </div>
                  <Link href="/student/drives" className="text-xs font-medium text-accent hover:underline">
                    View All
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2">
                  {drives.length === 0 ? (
                    <EmptyState title="No Published Drives" description="Your college has no open drives yet." />
                  ) : (
                    drives.slice(0, 2).map((d) => (
                      <div
                        key={String(d.id)}
                        className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-ink">{String(d.title)}</span>
                        <Badge
                          variant={
                            d.eligibility_status === "eligible"
                              ? "success"
                              : d.eligibility_status === "pending_review"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {String(d.eligibility_status)}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Mock Placement Drives</CardTitle>
                    <CardDescription>3-round practice & personal report</CardDescription>
                  </div>
                  <Link href="/student/mock-drives" className="text-xs font-medium text-accent hover:underline">
                    Start / History
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-ink-secondary">
                    <GraduationCap className="h-4 w-4 text-accent" />
                    <span>{attempts.length} evaluated round attempt(s) recorded.</span>
                  </div>
                  <Link
                    href="/student/mock-drives"
                    className="inline-flex h-8 w-full items-center justify-center rounded-md bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    Take 3-Round Mock Drive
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
