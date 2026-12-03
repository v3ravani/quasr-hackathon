"use client";

import * as React from "react";
import Link from "next/link";
import { EvidenceDrawer } from "@/components/v2/evidence-drawer";
import {
  CoverageStrip,
  ProofLegend,
  type SkillProofSegment,
} from "@/components/v2/proof-strip";
import {
  V2Banner,
  V2Button,
  V2EmptyState,
  V2Input,
  V2Select,
  V2Skeleton,
  V2Tag,
} from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import {
  companyApi,
  type CompanyJob,
  type DiscoverCandidateRow,
  type ShortlistData,
} from "@/services/company-api";

export default function CompanyDiscoverPage() {
  const [jobs, setJobs] = React.useState<CompanyJob[]>([]);
  const [selectedJobId, setSelectedJobId] = React.useState<string>("");
  const [colleges, setColleges] = React.useState<Array<{ college_id: string; college_name: string; relationship_status: string }>>([]);
  const [shortlists, setShortlists] = React.useState<ShortlistData[]>([]);
  const [candidates, setCandidates] = React.useState<DiscoverCandidateRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [initialAnimate, setInitialAnimate] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const [minCgpa, setMinCgpa] = React.useState<string>("");
  const [collegeFilter, setCollegeFilter] = React.useState<string>("");
  const [skillFilter, setSkillFilter] = React.useState<string>("");
  const [sortBy, setSortBy] = React.useState<string>("required_verified");

  const [expandedWhy, setExpandedWhy] = React.useState<Record<string, boolean>>({});
  const [drawerCandidate, setDrawerCandidate] = React.useState<DiscoverCandidateRow | null>(null);
  const [drawerSegment, setDrawerSegment] = React.useState<SkillProofSegment | null>(null);

  const loadMeta = React.useCallback(async () => {
    try {
      const [jRes, cRes] = await Promise.all([companyApi.listJobs(), companyApi.listColleges()]);
      setJobs(jRes.data);
      setColleges(cRes.data.filter((c) => c.relationship_status === "approved"));
      const qsJob =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("jobId")
          : null;
      const initialId = qsJob || jRes.data[0]?.id || "";
      setSelectedJobId(initialId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load jobs");
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  const loadCandidates = React.useCallback(async () => {
    if (!selectedJobId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [candRes, slRes] = await Promise.all([
        companyApi.discoverCandidates({
          job_id: selectedJobId,
          min_cgpa: minCgpa ? Number(minCgpa) : undefined,
          college_id: collegeFilter || undefined,
          skill: skillFilter.trim() || undefined,
          sort_by: sortBy,
        }),
        companyApi.listShortlists(selectedJobId),
      ]);
      setCandidates(candRes.data);
      setShortlists(slRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search candidates");
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, minCgpa, collegeFilter, skillFilter, sortBy]);

  React.useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  const handleAddToShortlist = async (studentId: string) => {
    if (!selectedJobId) return;
    let targetId = shortlists[0]?.id;
    if (!targetId) {
      const created = await companyApi.createShortlist(selectedJobId, "Primary shortlist");
      targetId = created.data.id;
    }
    await companyApi.addShortlistEntry(targetId, studentId);
    setToast("Added to shortlist");
    await loadCandidates();
  };

  const activeJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <WorkbenchShell
      jobs={jobs.map((j) => ({ id: j.id, title: j.title, status: j.status }))}
      selectedJobId={selectedJobId}
      onSelectJob={(id) => {
        setInitialAnimate(true);
        setSelectedJobId(id);
      }}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-v2-ink">
              {activeJob ? `Discover for ${activeJob.title}` : "Discover candidates"}
            </h1>
            <p className="text-xs text-v2-ink-secondary">
              Consent-filtered candidates within approved college access grants. No hidden scores.
            </p>
          </div>
          <ProofLegend />
        </div>

        {toast ? (
          <V2Banner tone="viridian" title={toast} message="View and compare candidates in Shortlists." />
        ) : null}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Filter Rail */}
          <aside className="space-y-4 rounded-[2px] border border-v2-border bg-v2-sheet p-4 lg:col-span-3">
            <h2 className="text-xs font-semibold text-v2-ink">Filters</h2>

            <div className="space-y-1">
              <label htmlFor="college-filter" className="block text-xs text-v2-ink-secondary">
                College (in grant)
              </label>
              <V2Select
                id="college-filter"
                value={collegeFilter}
                onChange={(e) => {
                  setInitialAnimate(false);
                  setCollegeFilter(e.target.value);
                }}
              >
                <option value="">All approved colleges</option>
                {colleges.map((c) => (
                  <option key={c.college_id} value={c.college_id}>
                    {c.college_name}
                  </option>
                ))}
              </V2Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="cgpa-filter" className="block text-xs text-v2-ink-secondary">
                Minimum verified CGPA
              </label>
              <V2Input
                id="cgpa-filter"
                type="number"
                step="0.1"
                min="0"
                max="10"
                placeholder="e.g. 7.5"
                value={minCgpa}
                onChange={(e) => {
                  setInitialAnimate(false);
                  setMinCgpa(e.target.value);
                }}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="skill-filter" className="block text-xs text-v2-ink-secondary">
                Verified skill required
              </label>
              <V2Input
                id="skill-filter"
                placeholder="e.g. Python"
                value={skillFilter}
                onChange={(e) => {
                  setInitialAnimate(false);
                  setSkillFilter(e.target.value);
                }}
              />
            </div>
          </aside>

          {/* Main Candidate Ledger */}
          <section className="space-y-3 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-v2-border bg-v2-sheet px-4 py-2.5 text-xs">
              <span className="font-medium text-v2-ink">
                {candidates.length} candidate{candidates.length === 1 ? "" : "s"} in your access
              </span>
              <div className="flex items-center gap-2">
                <label htmlFor="sort-by" className="text-v2-fog">Sort by:</label>
                <V2Select
                  id="sort-by"
                  value={sortBy}
                  onChange={(e) => {
                    setInitialAnimate(false);
                    setSortBy(e.target.value);
                  }}
                  className="min-h-[34px] w-auto py-1 text-xs"
                >
                  <option value="required_verified">Required skills verified</option>
                  <option value="cgpa">Verified CGPA</option>
                  <option value="freshness">Evidence freshness</option>
                  <option value="name">Name</option>
                </V2Select>
              </div>
            </div>

            {loading ? <V2Skeleton rows={4} /> : null}
            {!loading && error ? (
              <V2Banner
                tone="stamp"
                title="Unable to search candidates"
                message={error}
                action={<V2Button variant="secondary" size="sm" onClick={loadCandidates}>Retry</V2Button>}
              />
            ) : null}

            {!loading && !error && candidates.length === 0 ? (
              <V2EmptyState
                title="No discoverable candidates match these filters"
                description="Ensure you have an approved college access grant and students have enabled recruiter visibility consent."
                action={
                  <Link href="/company/colleges">
                    <V2Button variant="secondary" size="sm">Review college grants</V2Button>
                  </Link>
                }
              />
            ) : null}

            {!loading && !error && candidates.length > 0 ? (
              <ul className="divide-y divide-v2-border rounded-[2px] border border-v2-border bg-v2-sheet">
                {candidates.map((cand) => {
                  const whyOpen = Boolean(expandedWhy[cand.student_id]);
                  return (
                    <li key={cand.student_id} className="space-y-2.5 px-4 py-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/company/discover/${cand.student_id}?jobId=${selectedJobId}`}
                              className="text-sm font-semibold text-v2-ink hover:text-v2-viridian"
                            >
                              {cand.display_name}
                            </Link>
                            <V2Tag tone="neutral">{cand.college_name}</V2Tag>
                            <span className="text-xs text-v2-ink-secondary">
                              {cand.department_name}
                            </span>
                            {cand.cgpa !== null && cand.cgpa !== undefined ? (
                              <span className="text-xs font-medium text-v2-ink">
                                CGPA {cand.cgpa}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedWhy((prev) => ({
                                ...prev,
                                [cand.student_id]: !prev[cand.student_id],
                              }))
                            }
                            className="cursor-pointer text-xs font-medium text-v2-ink-secondary hover:text-v2-ink"
                          >
                            {whyOpen ? "Hide reasons" : "Why shown"}
                          </button>
                          <V2Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleAddToShortlist(cand.student_id)}
                          >
                            Add to shortlist
                          </V2Button>
                        </div>
                      </div>

                      <CoverageStrip
                        segments={cand.segments}
                        animateResolve={initialAnimate}
                        onSelectSegment={(seg) => {
                          setDrawerCandidate(cand);
                          setDrawerSegment(seg);
                        }}
                      />

                      {whyOpen ? (
                        <ul className="flex flex-wrap gap-2 pt-1 text-[11px] text-v2-ink-secondary">
                          {cand.match_reasons.map((r, i) => (
                            <li
                              key={i}
                              className="rounded-[2px] border border-v2-border bg-v2-chalk px-2 py-0.5"
                            >
                              {r}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        </div>
      </div>

      <EvidenceDrawer
        open={drawerSegment !== null}
        onClose={() => {
          setDrawerSegment(null);
          setDrawerCandidate(null);
        }}
        candidateLabel={
          drawerCandidate
            ? `${drawerCandidate.display_name} (${drawerCandidate.college_name})`
            : ""
        }
        segment={drawerSegment}
        matchReasons={drawerCandidate?.match_reasons || []}
      />
    </WorkbenchShell>
  );
}
