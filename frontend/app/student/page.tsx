"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  Briefcase,
  Check,
  Clock,
  Code2,
  FileText,
  FolderCode,
  Gauge,
  Star,
  Workflow,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { StudentShell } from "@/components/student/student-shell";
import { studentApi } from "@/services/student-api";
import { Avatar, Panel, StatusPill } from "@/components/v2/data-display";
import { PageHeader, Skeleton } from "@/components/v2/overlays-and-controls";
import { SkillChip, SkillProofLegend, type SkillProofState } from "@/components/v2/skill-chip";

function mapProofState(status: string): SkillProofState {
  if (status === "verified") return "verified";
  if (status === "evidence_linked") return "evidence_linked";
  if (status === "observed") return "observed";
  if (status === "expired") return "expired";
  return "claimed";
}

export default function StudentOverviewPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [skills, setSkills] = useState<Array<Record<string, unknown>>>([]);
  const [companies, setCompanies] = useState<Array<Record<string, unknown>>>([]);
  const [drives, setDrives] = useState<Array<Record<string, unknown>>>([]);
  const [attempts, setAttempts] = useState<Array<Record<string, unknown>>>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, skRes, coRes, drRes, atRes] = await Promise.allSettled([
        studentApi.getOverview(),
        studentApi.listSkills(),
        studentApi.getTargetCompanies(),
        studentApi.listDrives(),
        studentApi.listAssessmentAttempts(),
      ]);
      if (ovRes.status === "fulfilled") setOverview(ovRes.value.data);
      if (skRes.status === "fulfilled") setSkills(skRes.value.data || []);
      if (coRes.status === "fulfilled") setCompanies(coRes.value.data || []);
      if (drRes.status === "fulfilled") setDrives(drRes.value.data || []);
      if (atRes.status === "fulfilled") setAttempts(atRes.value.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const studentInfo = (overview?.student as Record<string, unknown>) || {};
  const completeness = (overview?.completeness as Record<string, unknown>) || {};
  const counts = (overview?.counts as Record<string, unknown>) || {};
  const github = (overview?.github as Record<string, unknown>) || {};
  const readiness = (overview?.readiness as Record<string, unknown>) || {};
  const learning = (overview?.learning as Record<string, unknown>) || {};
  const skillGaps = (overview?.skill_gaps as Array<Record<string, unknown>>) || [];
  const assessmentSummary = (overview?.assessment_summary as Record<string, unknown>) || {};

  const fullName = String(studentInfo.full_name || user?.full_name || "Student");
  const collegeName = String(studentInfo.college_name || "Tech University");
  const studentNumber = String(studentInfo.student_number || "Student");

  const rawCompleteness = Number(completeness.percentage || 0);
  const completenessLabel = `${Number.isInteger(rawCompleteness) ? rawCompleteness : rawCompleteness.toFixed(1)}%`;
  const completenessPct = Math.round(rawCompleteness);

  const projectsCount = Number(counts.projects || 0);
  const certsCount = Number(counts.certificates || 0);
  const internshipsCount = Number(counts.internships || 0);
  const verifiedSkillsCount = Number(counts.verified_skills || 0);
  const claimedSkillsCount = Number(counts.claimed_skills || 0);
  const expiredSkillsCount = Number(counts.expired_skills || 0);

  const readinessPct = Math.round(
    Number(readiness.composite_pct ?? (attempts[0]?.score_pct || completenessPct))
  );
  const learningPct = Math.round(Number(learning.progress_pct || 0));
  const learningActivities = (learning.activities as Array<Record<string, unknown>>) || [];

  const ringCirc = 251.2;
  const readinessOffset = ringCirc - (Math.min(100, readinessPct) / 100) * ringCirc;
  const learningOffset = ringCirc - (Math.min(100, learningPct) / 100) * ringCirc;

  return (
    <StudentShell readinessScore={completenessPct}>
      <PageHeader
        greeting={`Welcome back, ${fullName}`}
        subtitle="Track your progress, build verified skills, and get ready for campus drives."
        actions={
          <Link
            href="/student/resume"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[var(--v2-primary-hover)]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Generate Resume</span>
          </Link>
        }
      />

      {/* Row 1: Profile Summary (9 cols) + GitHub Integration (3 cols) */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="v2-card flex flex-wrap items-center justify-between gap-6 p-5 xl:col-span-9">
          <div className="flex items-center gap-4">
            <Avatar name={fullName} size="lg" className="h-16 w-16 text-lg" />
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg font-bold text-[var(--v2-text)]">{fullName}</h2>
                <BadgeCheck className="h-4 w-4 text-[var(--v2-primary)]" aria-label="Verified student" />
              </div>
              <p className="text-xs text-[var(--v2-muted)]">
                {studentNumber} · {collegeName}
              </p>
              <div className="flex items-center gap-3 pt-1">
                <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[var(--v2-green)]"
                    style={{ width: `${Math.min(100, completenessPct)}%` }}
                  />
                </div>
                <span className="v2-tabular text-xs font-semibold text-[#0E6B46]">
                  Profile {completenessLabel} Complete
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-5 border-t border-[var(--v2-line)] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]">
                <FolderCode className="h-4 w-4" />
              </span>
              <span className="v2-tabular text-base font-bold text-[var(--v2-text)]">
                {projectsCount}
              </span>
              <span className="text-[11px] text-[var(--v2-muted)]">Projects</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--v2-indigo-soft)] text-[var(--v2-indigo)]">
                <Award className="h-4 w-4" />
              </span>
              <span className="v2-tabular text-base font-bold text-[var(--v2-text)]">
                {certsCount}
              </span>
              <span className="text-[11px] text-[var(--v2-muted)]">Certificates</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]">
                <Briefcase className="h-4 w-4" />
              </span>
              <span className="v2-tabular text-base font-bold text-[var(--v2-text)]">
                {internshipsCount}
              </span>
              <span className="text-[11px] text-[var(--v2-muted)]">Internships</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--v2-orange-soft)] text-[var(--v2-orange)]">
                <Gauge className="h-4 w-4" />
              </span>
              <span className="v2-tabular text-base font-bold text-[var(--v2-text)]">
                {completenessLabel}
              </span>
              <span className="text-[11px] text-[var(--v2-muted)]">Profile Score</span>
            </div>
          </div>
        </article>

        <article
          className={`flex flex-col justify-between gap-3 rounded-[16px] border border-[var(--v2-line)] p-5 shadow-[var(--v2-shadow-card)] xl:col-span-3 ${
            github.connected ? "bg-[#ECFDF5]" : "bg-[var(--v2-surface)]"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--v2-text)] text-white">
              <Code2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--v2-text)]">
                {github.connected ? "GitHub Connected" : "Connect GitHub"}
              </p>
              <p className="text-[11px] text-[var(--v2-muted)]">
                {github.connected
                  ? "Read-only OAuth active"
                  : "Sync repositories for skill proof"}
              </p>
            </div>
          </div>
          <Link
            href="/student/integrations"
            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--v2-text)] hover:border-[var(--v2-primary)]"
          >
            Manage Integration →
          </Link>
        </article>
      </section>

      {/* Row 2: Skills Overview + Placement Readiness + Top Company Matches */}
      <section className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Skills Overview"
          className="xl:col-span-4"
          headerExtra={<SkillProofLegend />}
        >
          <div className="grid grid-cols-3 gap-2.5">
            <div className="flex flex-col justify-between gap-2 rounded-[12px] bg-[#ECFDF5] p-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#047857] text-white">
                <Check className="h-4 w-4" />
              </span>
              <div>
                <p className="v2-tabular text-xl font-bold text-[var(--v2-text)]">
                  {verifiedSkillsCount}
                </p>
                <p className="text-xs font-semibold text-[#065F46]">Verified</p>
                <p className="text-[11px] text-[var(--v2-muted)]">Proof-backed</p>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2 rounded-[12px] bg-[#EFF6FF] p-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--v2-primary)] text-white">
                <Star className="h-4 w-4" />
              </span>
              <div>
                <p className="v2-tabular text-xl font-bold text-[var(--v2-text)]">
                  {claimedSkillsCount}
                </p>
                <p className="text-xs font-semibold text-[var(--v2-primary)]">Claimed</p>
                <p className="text-[11px] text-[var(--v2-muted)]">Needs Proof</p>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2 rounded-[12px] bg-[#FEF2F2] p-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--v2-red)] text-white">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="v2-tabular text-xl font-bold text-[var(--v2-text)]">
                  {expiredSkillsCount}
                </p>
                <p className="text-xs font-semibold text-[#991B1B]">Expired</p>
                <p className="text-[11px] text-[var(--v2-muted)]">Renew Needed</p>
              </div>
            </div>
          </div>

          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {skills.slice(0, 6).map((sk) => (
                <SkillChip
                  key={String(sk.id)}
                  name={String(sk.skill_name || sk.name || "")}
                  state={mapProofState(String(sk.verification_status || sk.status || "claimed"))}
                  evidenceCount={Number(sk.evidence_count || 0)}
                />
              ))}
            </div>
          ) : null}
        </Panel>

        <Panel title="Placement Readiness" className="xl:col-span-4">
          {loading ? (
            <Skeleton className="h-36" />
          ) : (
            <div className="flex items-center justify-between gap-4">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="40" stroke="#E2E8F0" strokeWidth="10" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#047857"
                    strokeWidth="10"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={readinessOffset}
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
                <span className="v2-tabular absolute text-xl font-bold text-[var(--v2-text)]">
                  {readinessPct}%
                </span>
              </div>
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--v2-muted)]">Skills Match</span>
                  <span className="v2-tabular font-semibold text-[#047857]">
                    {Math.round(Number(readiness.skills_match_pct ?? 0))}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--v2-muted)]">Profile Complete</span>
                  <span className="v2-tabular font-semibold text-[#047857]">
                    {completenessLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--v2-muted)]">Assessments</span>
                  <span className="v2-tabular font-semibold text-[#047857]">
                    {Math.round(Number(readiness.assessments_pct ?? 0))}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--v2-muted)]">Eligibility</span>
                  <span className="font-semibold text-[#047857]">
                    {String(readiness.eligibility_label || "Verified")}
                  </span>
                </div>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Top Company Matches"
          actionLabel="View All"
          actionHref="/student/companies"
          className="xl:col-span-4"
        >
          {companies.length === 0 ? (
            <p className="py-6 text-xs text-[var(--v2-muted)]">
              No target company roles matched yet. Verify skills to see transparent ratios.
            </p>
          ) : (
            <div className="divide-y divide-[var(--v2-line)]">
              {companies.slice(0, 3).map((co) => {
                const matched = (co.matched_skills as string[]) || [];
                const missing = (co.missing_skills as string[]) || [];
                const total = matched.length + missing.length;
                const pct = total > 0 ? Math.round((matched.length / total) * 100) : 0;
                return (
                  <div
                    key={String(co.company_id)}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <span className="font-semibold text-[var(--v2-text)]">
                      {String(co.company_name || "")} · {String(co.job_title || "")}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="v2-tabular font-medium text-[var(--v2-text)]">
                        {pct}% ({matched.length}/{total})
                      </span>
                      <StatusPill
                        label={pct >= 75 ? "High" : "Medium"}
                        tone={pct >= 75 ? "green" : "orange"}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </section>

      {/* Row 3: Your Skill Gaps + Learning Progress + Upcoming Placement Drives */}
      <section className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Your Skill Gaps"
          actionLabel="View Details"
          actionHref="/student/skills"
          className="xl:col-span-4"
        >
          {skillGaps.length === 0 ? (
            <p className="py-4 text-xs text-[var(--v2-muted)]">
              No skill gaps flagged across target roles.
            </p>
          ) : (
            <div className="space-y-3">
              {skillGaps.slice(0, 3).map((gap) => {
                const pct = Math.round(Number(gap.current_pct || 0));
                const tone = pct < 50 ? "red" : pct < 75 ? "orange" : "green";
                const barColor =
                  pct < 50
                    ? "bg-[var(--v2-red)]"
                    : pct < 75
                      ? "bg-[var(--v2-orange)]"
                      : "bg-[var(--v2-primary)]";
                return (
                  <div key={String(gap.skill)} className="flex items-center justify-between gap-3">
                    <div className="flex-1 space-y-1">
                      <span className="text-xs font-medium text-[var(--v2-text)]">
                        {String(gap.skill || "")}
                      </span>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <StatusPill
                      label={pct < 50 ? "Critical" : pct < 75 ? "Improve" : "Good"}
                      tone={tone}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          title="Learning Progress"
          actionLabel="View Plan"
          actionHref="/student/learning"
          className="xl:col-span-4"
        >
          <div className="flex items-center gap-4">
            <div className="flex shrink-0 flex-col items-center gap-1">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="40" stroke="#E2E8F0" strokeWidth="10" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#047857"
                    strokeWidth="10"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={learningOffset}
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
                <span className="v2-tabular absolute text-lg font-bold text-[var(--v2-text)]">
                  {learningPct}%
                </span>
              </div>
              <span className="text-[11px] text-[var(--v2-muted)]">Overall Progress</span>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              {learningActivities.length === 0 ? (
                <p className="text-[var(--v2-muted)]">
                  Start a learning path to track module completion.
                </p>
              ) : (
                learningActivities.slice(0, 4).map((act) => (
                  <div key={String(act.title)} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[var(--v2-text)]">{String(act.title)}</span>
                    {act.completed ? (
                      <Check className="h-4 w-4 shrink-0 text-[#047857]" />
                    ) : (
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </Panel>

        <Panel
          title="Upcoming Placement Drives"
          actionLabel="View All"
          actionHref="/student/drives"
          className="xl:col-span-4"
        >
          {drives.length === 0 ? (
            <p className="py-4 text-xs text-[var(--v2-muted)]">
              No upcoming placement drives published yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {drives.slice(0, 3).map((d) => {
                const elig = (d.eligibility as Record<string, unknown>) || {};
                const ok = Boolean(elig.eligible);
                return (
                  <div
                    key={String(d.id)}
                    className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--v2-line)] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[var(--v2-text)]">
                        {String(d.title || "Campus Drive")}
                      </p>
                      <p className="v2-tabular truncate text-[11px] text-[var(--v2-muted)]">
                        {d.drive_date ? new Date(String(d.drive_date)).toLocaleDateString() : "Upcoming"}
                      </p>
                    </div>
                    <StatusPill label={ok ? "Eligible" : "Check Rules"} tone={ok ? "green" : "orange"} />
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </section>

      {/* Row 4: Mock Assessment Performance (8 cols) + Keep Learning Banner (4 cols) */}
      <section className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Mock Assessment Performance"
          actionLabel="View Report"
          actionHref="/student/mock-drives"
          className="xl:col-span-8"
        >
          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
            <div className="grid grid-cols-3 gap-2.5 md:col-span-7">
              <div className="rounded-[12px] bg-[var(--v2-indigo-soft)] p-3">
                <p className="text-[11px] font-semibold text-[var(--v2-indigo)]">Aptitude</p>
                <p className="v2-tabular mt-1 text-base font-bold text-[var(--v2-text)]">
                  {String(assessmentSummary.aptitude_label || "—")}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#EFF6FF] p-3">
                <p className="text-[11px] font-semibold text-[var(--v2-primary)]">Coding</p>
                <p className="v2-tabular mt-1 text-base font-bold text-[var(--v2-text)]">
                  {String(assessmentSummary.coding_label || "—")}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#ECFDF5] p-3">
                <p className="text-[11px] font-semibold text-[#065F46]">Interview</p>
                <p className="v2-tabular mt-1 text-base font-bold text-[var(--v2-text)]">
                  {String(assessmentSummary.interview_label || "—")}
                </p>
              </div>
            </div>
            <div className="md:col-span-5">
              <p className="text-xs text-[var(--v2-muted)]">
                {attempts.length > 0
                  ? `${attempts.length} mock assessment attempt(s) recorded.`
                  : "Complete a mock drive assessment to plot your score trend."}
              </p>
            </div>
          </div>
        </Panel>

        <article className="flex items-center justify-between gap-4 rounded-[16px] border border-[#C7DAFC] bg-[#EFF6FF] p-5 shadow-[var(--v2-shadow-card)] xl:col-span-4">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-[var(--v2-text)]">
              Keep Learning, Keep Growing!
            </h2>
            <p className="text-xs text-[var(--v2-muted)]">
              Complete your learning path to boost verified skill coverage.
            </p>
            <Link
              href="/student/learning"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] bg-[var(--v2-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--v2-primary-hover)]"
            >
              Continue Learning →
            </Link>
          </div>
          <Workflow className="h-10 w-10 shrink-0 text-[var(--v2-primary)]" aria-hidden="true" />
        </article>
      </section>
    </StudentShell>
  );
}
