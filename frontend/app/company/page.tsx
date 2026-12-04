"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import {
  companyApi,
  type CompanyJob,
  type CompanyProfileData,
  type DiscoverCandidateRow,
  type ShortlistData,
} from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import {
  Panel,
  StatCard,
  StatusPill,
} from "@/components/v2/data-display";
import { CandidateCard } from "@/components/v2/candidate-card";
import {
  ChevronPipeline,
  DataTable,
  InsightList,
  Timeline,
} from "@/components/v2/pipeline-and-lists";
import {
  Banner,
  Drawer,
  EmptyState,
  PageHeader,
  Skeleton,
  Toast,
} from "@/components/v2/overlays-and-controls";
import { SkillChip, type SkillProofState } from "@/components/v2/skill-chip";

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function mapSegmentState(state: string): SkillProofState {
  if (state === "verified") return "verified";
  if (state === "evidence_linked") return "evidence_linked";
  if (state === "observed") return "observed";
  if (state === "expired") return "expired";
  if (state === "missing") return "missing";
  return "claimed";
}

export default function CompanyOverviewPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CompanyProfileData | null>(null);
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [candidates, setCandidates] = useState<DiscoverCandidateRow[]>([]);
  const [shortlists, setShortlists] = useState<ShortlistData[]>([]);
  const [todayData, setTodayData] = useState<{
    needs_you: Array<{ id: string; title: string; detail: string; href: string; tone: string }>;
    your_day: Array<{ id: string; title: string; event_type: string; start_at: string; location?: string | null }>;
    jobs: Array<{ id: string; title: string; status: string; colleges_count: number; shortlisted_count: number }>;
  } | null>(null);
  const [drawerCandidate, setDrawerCandidate] = useState<DiscoverCandidateRow | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profRes, jobListRes, todayRes, shortlistRes] = await Promise.all([
        companyApi.getProfile(),
        companyApi.listJobs(),
        companyApi.getToday(),
        companyApi.listShortlists(),
      ]);
      const prof = profRes.data;
      const jobList = jobListRes.data || [];
      const today = todayRes.data;
      const shortlistRows = shortlistRes.data || [];
      setProfile(prof);
      setJobs(jobList);
      setTodayData(today);
      setShortlists(shortlistRows);

      const initialJob = jobList.find((j) => j.status === "published") || jobList[0];
      if (initialJob) {
        setSelectedJobId(initialJob.id);
        try {
          const disc = await companyApi.discoverCandidates({ job_id: initialJob.id });
          setCandidates(disc.data || []);
        } catch {
          setCandidates([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load company overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleJobChange = async (jobId: string) => {
    const resolved = jobId === "all" ? jobs[0]?.id || "" : jobId;
    setSelectedJobId(resolved);
    if (!resolved) {
      setCandidates([]);
      return;
    }
    try {
      const disc = await companyApi.discoverCandidates({ job_id: resolved });
      setCandidates(disc.data || []);
    } catch {
      setCandidates([]);
    }
  };

  const handleShortlist = async (studentId: string) => {
    const targetJobId = selectedJobId || jobs[0]?.id;
    if (!targetJobId) {
      setToastMsg("Create a job role first to shortlist candidates.");
      return;
    }
    try {
      let list = shortlists.find((s) => s.job_id === targetJobId);
      if (!list) {
        const created = await companyApi.createShortlist(targetJobId, "Primary Shortlist");
        const c = created.data;
        list = { id: c.id, job_id: c.job_id, name: c.name, entries: [] };
      }
      await companyApi.addShortlistEntry(list.id, studentId);
      const refreshed = await companyApi.listShortlists();
      setShortlists(refreshed.data || []);
      setToastMsg("Candidate added to shortlist.");
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : "Unable to shortlist candidate");
    }
  };

  const firstName = (user?.full_name || "Recruiter").split(" ")[0];
  const activeJobsCount = jobs.filter((j) => j.status === "published").length;
  const discoveredCount = candidates.length;
  const shortlistedIds = useMemo(
    () => new Set(shortlists.flatMap((s) => s.entries.map((e) => e.student_id))),
    [shortlists]
  );
  const shortlistedCount = shortlistedIds.size;
  const offersCount = 0; // Offers belong to Stage 6; real count is 0 until offers are recorded

  const conversionPct =
    discoveredCount > 0
      ? ((offersCount / discoveredCount) * 100).toFixed(1)
      : "0";

  return (
    <CompanyShell
      selectedJobId={selectedJobId || "all"}
      onJobFilterChange={handleJobChange}
    >
      <PageHeader
        greeting={`${getGreetingPrefix()}, ${firstName}`}
        subtitle="Discover verified talent and manage your campus hiring pipeline."
        actions={
          <>
            <Link
              href="/company/jobs"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--v2-primary-hover)]"
            >
              <span>Create Job Role</span>
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/company/discover"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)] hover:border-[var(--v2-line-strong)]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Find Candidates</span>
            </Link>
          </>
        }
      />

      {error ? (
        <div className="mb-5">
          <Banner
            tone="error"
            title="Unable to load overview"
            description={error}
            action={
              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#9E1C20]"
              >
                Retry
              </button>
            }
          />
        </div>
      ) : null}

      {profile && profile.verification_status !== "verified" ? (
        <div className="mb-5">
          <Banner
            tone="warning"
            title={`Company verification: ${profile.verification_status}`}
            description="You can draft job roles and edit your profile. Publishing jobs, requesting college grants, and full candidate discovery unlock once verified."
            action={
              <Link
                href="/company/settings"
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#8A4304]"
              >
                View status
              </Link>
            }
          />
        </div>
      ) : null}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Active Job Roles"
          value={activeJobsCount}
          definition="Published job roles owned by your company."
          hue="blue"
          loading={loading}
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Candidates in Your Access"
          value={discoveredCount}
          definition="Consented students inside your approved college access grants."
          hue="green"
          loading={loading}
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Shortlisted Candidates"
          value={shortlistedCount}
          definition="Unique candidates added to your company shortlists."
          hue="indigo"
          loading={loading}
        />
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label="Offers Recorded"
          value={offersCount}
          definition="Recorded offers linked to your campus drives (Stage 6)."
          hue="orange"
          loading={loading}
        />
      </div>

      {/* Middle Row: Recommended Talent Matches + Recruitment Pipeline */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Recommended Talent Matches"
          icon={<Sparkles className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="View All"
          actionHref="/company/discover"
          className="xl:col-span-2"
          headerExtra={
            jobs.length > 0 ? (
              <select
                aria-label="Select role for talent match ratio"
                value={selectedJobId}
                onChange={(e) => handleJobChange(e.target.value)}
                className="h-8 rounded-lg border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] px-2.5 text-xs font-medium text-[var(--v2-text)]"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            ) : null
          }
        >
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Skeleton className="h-56" />
              <Skeleton className="h-56" />
              <Skeleton className="h-56" />
            </div>
          ) : candidates.length === 0 ? (
            <EmptyState
              title="No consented candidates in active grants yet"
              description="Publish a role and request access from a partner college to discover verified candidates."
              action={
                <Link
                  href="/company/colleges"
                  className="rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Request College Access
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {candidates.slice(0, 3).map((c) => {
                const matched = c.segments.filter(
                  (s) => s.state === "verified" || s.state === "evidence_linked"
                ).length;
                const missing = Math.max(0, c.required_total - matched);
                const ruleTags = [];
                if (c.required_total > 0 && c.required_verified >= c.required_total) {
                  ruleTags.push({
                    label: "All required skills verified",
                    rule: `Verified ${c.required_verified} of ${c.required_total} required skills.`,
                    tone: "green" as const,
                  });
                } else if (missing === 1) {
                  ruleTags.push({
                    label: "Missing 1 required skill",
                    rule: `Verified ${c.required_verified} of ${c.required_total} required skills.`,
                    tone: "indigo" as const,
                  });
                }
                return (
                  <CandidateCard
                    key={c.student_id}
                    name={c.display_name}
                    branchAndBatch={`${c.department_name} · ${c.college_name}`}
                    verifiedRequiredCount={c.required_verified}
                    totalRequiredCount={c.required_total}
                    skills={c.segments.map((seg) => ({
                      name: seg.skill_name,
                      state: mapSegmentState(seg.state),
                      evidenceCount: seg.evidence_count,
                    }))}
                    ruleTags={ruleTags}
                    matchedCount={matched}
                    missingCount={missing}
                    breakdown={c.segments.map((seg) => ({
                      skill: seg.skill_name,
                      state: mapSegmentState(seg.state),
                      evidenceCount: seg.evidence_count,
                    }))}
                    shortlisted={shortlistedIds.has(c.student_id)}
                    onViewProfile={() => setDrawerCandidate(c)}
                    onShortlist={() => handleShortlist(c.student_id)}
                  />
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          title="Recruitment Pipeline"
          icon={<TrendingUp className="h-4 w-4" />}
          actionLabel="View Details"
          actionHref="/company/shortlists"
        >
          <ChevronPipeline
            stages={[
              { label: "Discovered", count: discoveredCount },
              { label: "Shortlisted", count: shortlistedCount },
              { label: "Assessment", count: 0, note: "Populated from Stage 6 assessments" },
              { label: "Interview", count: 0, note: "Populated from Stage 6 interviews" },
              { label: "Selected", count: 0, note: "Populated from Stage 6 selections" },
              { label: "Offers", count: offersCount, note: "Populated from Stage 6 offers" },
            ]}
            conversionText={`${conversionPct}% overall conversion rate (${offersCount} / ${discoveredCount})`}
            formulaNote="Calculated as offers recorded divided by candidates in your access."
          />
        </Panel>
      </div>

      {/* Bottom 3 Panels */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Active Job Roles"
          icon={<Briefcase className="h-4 w-4" />}
          actionLabel="View All"
          actionHref="/company/jobs"
        >
          <DataTable
            columns={[
              {
                key: "title",
                header: "Role Title",
                render: (row: CompanyJob) => (
                  <span className="font-semibold text-[var(--v2-text)]">
                    {row.title}
                  </span>
                ),
              },
              {
                key: "skills",
                header: "Skills",
                render: (row: CompanyJob) => {
                  const latest = row.versions[0];
                  return (
                    <span className="text-[var(--v2-muted)]">
                      {latest?.required_skills?.slice(0, 2).join(", ") || "—"}
                    </span>
                  );
                },
              },
              {
                key: "status",
                header: "Status",
                align: "right",
                render: (row: CompanyJob) => (
                  <StatusPill
                    label={row.status === "published" ? "Active" : row.status}
                    tone={row.status === "published" ? "green" : "neutral"}
                  />
                ),
              },
            ]}
            rows={jobs.slice(0, 5)}
            keyExtractor={(r) => r.id}
            emptyMessage="No job roles created yet."
          />
        </Panel>

        <Panel
          title="Upcoming Campus Drives"
          icon={<Calendar className="h-4 w-4" />}
          actionLabel="View Calendar"
          actionHref="/company/drives"
        >
          <Timeline
            items={(todayData?.your_day || []).slice(0, 4).map((ev) => ({
              id: ev.id,
              title: ev.title,
              subtitle: ev.location || ev.event_type,
              dateLabel: new Date(ev.start_at).toLocaleDateString(),
              statusLabel: ev.event_type,
              statusTone: "blue",
            }))}
          />
        </Panel>

        <Panel
          title="Suggested Insights"
          icon={<Sparkles className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="Activity"
          actionHref="/company/activity"
        >
          <InsightList
            items={(todayData?.needs_you || []).slice(0, 3).map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: item.detail,
              icon: <Sparkles className="h-4 w-4" />,
              iconTone: item.tone === "warning" ? "orange" : "indigo",
              actionLabel: "Review",
              onAction: () => router.push(item.href),
            }))}
          />
        </Panel>
      </div>

      {/* Candidate Evidence Drawer */}
      <Drawer
        open={Boolean(drawerCandidate)}
        onClose={() => setDrawerCandidate(null)}
        title={drawerCandidate?.display_name || "Candidate Dossier"}
        subtitle={
          drawerCandidate
            ? `${drawerCandidate.department_name} · ${drawerCandidate.college_name} · Profile view is access-logged`
            : undefined
        }
      >
        {drawerCandidate ? (
          <div className="space-y-4">
            <Banner
              tone="info"
              title={`Grant ID: ${drawerCandidate.grant_id}`}
              description={`Required skills verified: ${drawerCandidate.required_verified} / ${drawerCandidate.required_total}. Contact details remain masked until Stage 6.`}
            />
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--v2-muted)]">
                Skill Proofs
              </h3>
              <div className="flex flex-wrap gap-2">
                {drawerCandidate.segments.map((seg) => (
                  <SkillChip
                    key={seg.skill_name}
                    name={seg.skill_name}
                    state={mapSegmentState(seg.state)}
                    evidenceCount={seg.evidence_count}
                  />
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--v2-muted)]">
                Match Reasons
              </h3>
              <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--v2-text)]">
                {drawerCandidate.match_reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <div className="flex gap-2 pt-2">
              <Link
                href={`/company/discover/${drawerCandidate.student_id}${selectedJobId ? `?job_id=${selectedJobId}` : ""}`}
                className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Open Full Dossier
              </Link>
              <button
                type="button"
                onClick={() => handleShortlist(drawerCandidate.student_id)}
                className="min-h-[40px] rounded-[10px] border border-[var(--v2-line)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
              >
                Add to Shortlist
              </button>
            </div>
          </div>
        ) : null}
      </Drawer>

      {toastMsg ? (
        <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
      ) : null}
    </CompanyShell>
  );
}
