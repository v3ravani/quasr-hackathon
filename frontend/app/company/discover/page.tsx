"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGrid, List, Search } from "lucide-react";
import {
  companyApi,
  type CompanyJob,
  type DiscoverCandidateRow,
  type ShortlistData,
} from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel } from "@/components/v2/data-display";
import { CandidateCard } from "@/components/v2/candidate-card";
import {
  Banner,
  Drawer,
  EmptyState,
  Filters,
  PageHeader,
  Skeleton,
  Toast,
} from "@/components/v2/overlays-and-controls";
import { SkillChip, SkillProofLegend, type SkillProofState } from "@/components/v2/skill-chip";

function mapState(s: string): SkillProofState {
  if (s === "verified") return "verified";
  if (s === "evidence_linked") return "evidence_linked";
  if (s === "observed") return "observed";
  if (s === "expired") return "expired";
  if (s === "missing") return "missing";
  return "claimed";
}

export default function CompanyDiscoverPage() {
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [jobId, setJobId] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [sortBy, setSortBy] = useState("required_verified");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<DiscoverCandidateRow[]>([]);
  const [shortlists, setShortlists] = useState<ShortlistData[]>([]);
  const [drawerCandidate, setDrawerCandidate] = useState<DiscoverCandidateRow | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const runSearch = useCallback(
    async (targetJobId: string) => {
      if (!targetJobId) {
        setCandidates([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await companyApi.discoverCandidates({
          job_id: targetJobId,
          min_cgpa: minCgpa ? Number(minCgpa) : undefined,
          skill: skillFilter.trim() || undefined,
          sort_by: sortBy,
        });
        setCandidates(res.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to discover candidates");
        setCandidates([]);
      } finally {
        setLoading(false);
      }
    },
    [minCgpa, skillFilter, sortBy]
  );

  useEffect(() => {
    Promise.all([companyApi.listJobs(), companyApi.listShortlists()])
      .then(([jobRes, listRes]) => {
        const jobRows = jobRes.data || [];
        const listRows = listRes.data || [];
        setJobs(jobRows);
        setShortlists(listRows);
        const first = jobRows.find((j) => j.status === "published") || jobRows[0];
        if (first) {
          setJobId(first.id);
          runSearch(first.id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load jobs");
        setLoading(false);
      });
  }, [runSearch]);

  const shortlistedIds = new Set(
    shortlists.flatMap((s) => s.entries.map((e) => e.student_id))
  );

  const handleShortlist = async (studentId: string) => {
    if (!jobId) return;
    try {
      let list = shortlists.find((s) => s.job_id === jobId);
      if (!list) {
        const created = await companyApi.createShortlist(jobId, "Primary Shortlist");
        const c = created.data;
        list = { id: c.id, job_id: c.job_id, name: c.name, entries: [] };
      }
      await companyApi.addShortlistEntry(list.id, studentId);
      setShortlists((await companyApi.listShortlists()).data || []);
      setToastMsg("Added candidate to shortlist.");
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : "Failed to shortlist");
    }
  };

  return (
    <CompanyShell
      selectedJobId={jobId || "all"}
      onJobFilterChange={(id) => {
        const resolved = id === "all" ? jobs[0]?.id || "" : id;
        setJobId(resolved);
        runSearch(resolved);
      }}
    >
      <PageHeader
        greeting="Talent Discovery"
        subtitle="Consent-filtered, grant-scoped candidates ranked strictly by verified required skill ratio."
        actions={
          <div className="flex items-center gap-2">
            <SkillProofLegend />
            <div className="inline-flex rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-2 ${viewMode === "grid" ? "bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]" : "text-[var(--v2-muted)]"}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-2 ${viewMode === "list" ? "bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]" : "text-[var(--v2-muted)]"}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        }
      />

      {error ? (
        <div className="mb-4">
          <Banner tone="error" title="Discovery error" description={error} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <Filters
            onReset={() => {
              setMinCgpa("");
              setSkillFilter("");
              setSortBy("required_verified");
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Job Role
              </label>
              <select
                value={jobId}
                onChange={(e) => {
                  setJobId(e.target.value);
                  runSearch(e.target.value);
                }}
                className="w-full rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-3 py-2 text-xs text-[var(--v2-text)]"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Minimum CGPA
              </label>
              <input
                type="number"
                step="0.1"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                placeholder="e.g. 7.5"
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs text-[var(--v2-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Required Skill
              </label>
              <input
                type="text"
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                placeholder="e.g. Python, SQL"
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs text-[var(--v2-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Explicit Sort Criteria
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs text-[var(--v2-text)]"
              >
                <option value="required_verified">Verified skill ratio</option>
                <option value="cgpa">CGPA (highest first)</option>
                <option value="recent_proof">Most recent proof</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => runSearch(jobId)}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--v2-primary-hover)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Apply Filters</span>
            </button>
          </Filters>
        </div>

        <div className="lg:col-span-3">
          <Panel title={`Candidates (${candidates.length})`}>
            {loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Skeleton className="h-56" />
                <Skeleton className="h-56" />
              </div>
            ) : candidates.length === 0 ? (
              <EmptyState
                title="No matching consented candidates"
                description="Ensure your job is published and you have an approved, unexpired access grant from a college."
                action={
                  <Link
                    href="/company/colleges"
                    className="rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Colleges & Access
                  </Link>
                }
              />
            ) : (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 gap-4 md:grid-cols-2"
                    : "space-y-4"
                }
              >
                {candidates.map((c) => {
                  const matched = c.segments.filter(
                    (s) => s.state === "verified" || s.state === "evidence_linked"
                  ).length;
                  const missing = Math.max(0, c.required_total - matched);
                  return (
                    <CandidateCard
                      key={c.student_id}
                      name={c.display_name}
                      branchAndBatch={`${c.department_name} · ${c.college_name}`}
                      verifiedRequiredCount={c.required_verified}
                      totalRequiredCount={c.required_total}
                      skills={c.segments.map((s) => ({
                        name: s.skill_name,
                        state: mapState(s.state),
                        evidenceCount: s.evidence_count,
                      }))}
                      ruleTags={c.match_reasons.slice(0, 2).map((r) => ({
                        label: r,
                        rule: "Computed directly from approved grant and verified evidence records.",
                        tone: "blue",
                      }))}
                      matchedCount={matched}
                      missingCount={missing}
                      breakdown={c.segments.map((s) => ({
                        skill: s.skill_name,
                        state: mapState(s.state),
                        evidenceCount: s.evidence_count,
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
        </div>
      </div>

      <Drawer
        open={Boolean(drawerCandidate)}
        onClose={() => setDrawerCandidate(null)}
        title={drawerCandidate?.display_name || "Candidate Profile"}
        subtitle={
          drawerCandidate
            ? `${drawerCandidate.college_name} · Access logged · Contact masked`
            : undefined
        }
      >
        {drawerCandidate ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {drawerCandidate.segments.map((seg) => (
                <SkillChip
                  key={seg.skill_name}
                  name={seg.skill_name}
                  state={mapState(seg.state)}
                  evidenceCount={seg.evidence_count}
                />
              ))}
            </div>
            <p className="text-xs text-[var(--v2-muted)]">
              Grant ID: {drawerCandidate.grant_id} · CGPA:{" "}
              {drawerCandidate.cgpa ?? "Masked"} · Active backlogs:{" "}
              {drawerCandidate.active_backlogs ?? "Masked"}
            </p>
            <div className="flex gap-2">
              <Link
                href={`/company/discover/${drawerCandidate.student_id}${jobId ? `?job_id=${jobId}` : ""}`}
                className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Open Full Dossier
              </Link>
              <button
                type="button"
                onClick={() => handleShortlist(drawerCandidate.student_id)}
                className="min-h-[40px] rounded-[10px] border border-[var(--v2-line)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
              >
                Shortlist
              </button>
            </div>
          </div>
        ) : null}
      </Drawer>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
