"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { StudentShell } from "@/components/student/student-shell";
import { studentApi } from "@/services/student-api";
import { Panel, ProgressRing, StatCard } from "@/components/v2/data-display";
import { ChevronPipeline, InsightList, Timeline } from "@/components/v2/pipeline-and-lists";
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
  const router = useRouter();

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
  const readiness = (overview?.readiness as Record<string, unknown>) || {};
  const learning = (overview?.learning as Record<string, unknown>) || {};
  const skillGaps = (overview?.skill_gaps as Array<Record<string, unknown>>) || [];

  const fullName = String(
    studentInfo.full_name || user?.full_name || "Student"
  );

  const rawCompleteness = Number(completeness.percentage || 0);
  const completenessLabel = `${Number.isInteger(rawCompleteness) ? rawCompleteness : rawCompleteness.toFixed(1)}%`;
  const completenessPct = Math.round(rawCompleteness);
  const verifiedSkillsCount = Number(counts.verified_skills || 0);
  const latestScore = attempts[0]?.score_pct ?? readiness.composite_pct;
  const eligibleDrivesCount = Number(counts.published_drives || drives.length || 0);

  return (
    <StudentShell readinessScore={completenessPct}>
      <PageHeader
        greeting={`Welcome back, ${fullName}`}
        subtitle="Track your verified skill proof, close gaps, and prepare for upcoming campus drives."
        actions={
          <>
            <Link
              href="/student/mock-drives"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--v2-primary-hover)]"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Start Mock Drive</span>
            </Link>
            <Link
              href="/student/profile"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
            >
              <span>Update Profile</span>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Profile Completeness"
          value={completenessLabel}
          definition="Weighted completion across academics, skills, projects, and resume."
          hue="blue"
          loading={loading}
        />
        <StatCard
          icon={<Award className="h-5 w-5" />}
          label="Verified Skills"
          value={verifiedSkillsCount}
          definition="Skills backed by verified or evidence-linked proof."
          hue="green"
          loading={loading}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Mock Drive Readiness"
          value={
            latestScore !== undefined && latestScore !== null
              ? `${Math.round(Number(latestScore))}%`
              : "—"
          }
          definition="Latest mock drive assessment score."
          hue="indigo"
          loading={loading}
        />
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Eligible Drives"
          value={eligibleDrivesCount}
          definition="Published campus drives currently visible to you."
          hue="orange"
          loading={loading}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Skills Overview"
          icon={<Award className="h-4 w-4" />}
          actionLabel="Manage Proof"
          actionHref="/student/skills"
          headerExtra={<SkillProofLegend />}
          className="xl:col-span-2"
        >
          {loading ? (
            <Skeleton className="h-40" />
          ) : skills.length === 0 ? (
            <p className="py-6 text-xs text-[var(--v2-muted)]">
              Add skills and attach GitHub or assessment evidence to build verified proof.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((sk) => (
                <SkillChip
                  key={String(sk.id)}
                  name={String(sk.skill_name || "")}
                  state={mapProofState(String(sk.verification_status || "claimed"))}
                  evidenceCount={Number(sk.evidence_count || 0)}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Mock Drive Journey"
          icon={<ClipboardCheck className="h-4 w-4" />}
          actionLabel="Open Mock Drives"
          actionHref="/student/mock-drives"
        >
          <ChevronPipeline
            stages={[
              { label: "Aptitude", count: attempts.length > 0 ? 1 : 0 },
              { label: "Machine Test", count: attempts.length > 0 ? 1 : 0 },
              { label: "Interview", count: 0 },
              { label: "Report", count: attempts.length },
              { label: "Learning Path", count: learning.has_active_path ? 1 : 0 },
              { label: "Retake", count: 0 },
            ]}
            conversionText={`${attempts.length} mock assessment attempt(s) completed`}
            formulaNote="Counts reflect completed Stage 3 mock drive attempts and active learning paths."
          />
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Target Companies"
          icon={<Building2 className="h-4 w-4" />}
          actionLabel="View All"
          actionHref="/student/companies"
        >
          {companies.length === 0 ? (
            <p className="py-4 text-xs text-[var(--v2-muted)]">
              Target company matches appear once jobs and skills are aligned.
            </p>
          ) : (
            <ul className="space-y-3">
              {companies.slice(0, 3).map((co) => {
                const matched = (co.matched_skills as string[]) || [];
                const missing = (co.missing_skills as string[]) || [];
                return (
                  <li
                    key={String(co.company_id)}
                    className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--v2-text)]">
                        {String(co.company_name || "")}
                      </p>
                      <p className="truncate text-[11px] text-[var(--v2-muted)]">
                        {String(co.job_title || "")} · Missing: {missing.length}
                      </p>
                    </div>
                    <ProgressRing
                      numerator={matched.length}
                      denominator={matched.length + missing.length}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title="My Drives"
          icon={<Calendar className="h-4 w-4" />}
          actionLabel="All Drives"
          actionHref="/student/drives"
        >
          <Timeline
            items={drives.slice(0, 4).map((d) => {
              const elig = (d.eligibility as Record<string, unknown>) || {};
              const isEligible = Boolean(elig.eligible);
              return {
                id: String(d.id),
                title: String(d.title || "Campus Drive"),
                subtitle: String(d.company_name || "Campus Drive"),
                dateLabel: d.drive_date
                  ? new Date(String(d.drive_date)).toLocaleDateString()
                  : "Upcoming",
                statusLabel: isEligible ? "Eligible" : "Check Rules",
                statusTone: isEligible ? "green" : "orange",
              };
            })}
          />
        </Panel>

        <Panel
          title="Suggested Next Steps"
          icon={<Sparkles className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="Learning Path"
          actionHref="/student/learning"
        >
          <InsightList
            items={skillGaps.slice(0, 3).map((gap) => ({
              id: String(gap.skill || ""),
              title: `Verify ${String(gap.skill || "Skill")}`,
              subtitle: `Current ${Number(gap.current_pct || 0)}% vs target ${Number(gap.target_pct || 0)}%`,
              icon: <Sparkles className="h-4 w-4" />,
              actionLabel: "Practice",
              onAction: () => router.push("/student/learning"),
            }))}
          />
        </Panel>
      </div>
    </StudentShell>
  );
}
