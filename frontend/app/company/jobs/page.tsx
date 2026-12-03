"use client";

import * as React from "react";
import { V2Banner, V2Button, V2Input, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi, type CompanyJob, type CompanyProfileData } from "@/services/company-api";

export default function CompanyJobsPage() {
  const [profile, setProfile] = React.useState<CompanyProfileData | null>(null);
  const [jobs, setJobs] = React.useState<CompanyJob[]>([]);
  const [colleges, setColleges] = React.useState<Array<{ college_id: string; college_name: string; relationship_status: string }>>([]);
  const [loading, setLoading] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [reqSkills, setReqSkills] = React.useState("Python, PostgreSQL");
  const [prefSkills, setPrefSkills] = React.useState("Docker");
  const [minCgpa, setMinCgpa] = React.useState("7.5");
  const [selectedColleges, setSelectedColleges] = React.useState<string[]>([]);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, jRes, cRes] = await Promise.all([
        companyApi.getProfile(),
        companyApi.listJobs(),
        companyApi.listColleges(),
      ]);
      setProfile(pRes.data);
      setJobs(jRes.data);
      setColleges(cRes.data.filter((c) => c.relationship_status === "approved"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setToast(null);
    try {
      await companyApi.saveJob({
        title,
        description,
        required_skills: reqSkills.split(",").map((s) => s.trim()).filter(Boolean),
        preferred_skills: prefSkills.split(",").map((s) => s.trim()).filter(Boolean),
        min_cgpa: minCgpa ? Number(minCgpa) : undefined,
        college_ids: selectedColleges,
      });
      setTitle("");
      setDescription("");
      setToast("Job saved");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save job");
    }
  };

  const handlePublish = async (jobId: string, versionId: string) => {
    setError(null);
    setToast(null);
    try {
      await companyApi.publishJobVersion(jobId, versionId);
      setToast("Job version published");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to publish job");
    }
  };

  return (
    <WorkbenchShell jobs={jobs.map((j) => ({ id: j.id, title: j.title, status: j.status }))}>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-v2-ink">Jobs &amp; versions</h1>
          <p className="text-xs text-v2-ink-secondary">
            Published job versions are immutable and link directly to approved college placement drives.
          </p>
        </div>

        {profile && profile.verification_status !== "verified" ? (
          <V2Banner
            tone="ochre"
            title={`Company status: ${profile.verification_status}`}
            message="You can save draft jobs now. Publishing jobs and requesting college access unlock once verified."
          />
        ) : null}

        {toast ? <V2Banner tone="viridian" title={toast} message="Job state updated." /> : null}
        {error ? <V2Banner tone="stamp" title="Action failed" message={error} /> : null}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Job Editor */}
          <form
            onSubmit={handleSaveJob}
            className="space-y-4 rounded-[2px] border border-v2-border bg-v2-sheet p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold text-v2-ink">Create draft job</h2>
            <div className="space-y-1">
              <label htmlFor="job-title" className="block text-xs font-medium text-v2-ink">
                Role title
              </label>
              <V2Input
                id="job-title"
                required
                placeholder="Backend Developer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="job-desc" className="block text-xs font-medium text-v2-ink">
                Description
              </label>
              <textarea
                id="job-desc"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe responsibilities, technical stack, and verification expectations."
                className="v2-prose w-full rounded-md border border-v2-border bg-v2-sheet px-3 py-2 text-sm text-v2-ink focus:border-v2-viridian focus:outline-none focus:ring-2 focus:ring-v2-viridian/20"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="req-skills" className="block text-xs font-medium text-v2-ink">
                  Required skills
                </label>
                <V2Input
                  id="req-skills"
                  value={reqSkills}
                  onChange={(e) => setReqSkills(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pref-skills" className="block text-xs font-medium text-v2-ink">
                  Preferred skills
                </label>
                <V2Input
                  id="pref-skills"
                  value={prefSkills}
                  onChange={(e) => setPrefSkills(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="min-cgpa" className="block text-xs font-medium text-v2-ink">
                Minimum verified CGPA
              </label>
              <V2Input
                id="min-cgpa"
                type="number"
                step="0.1"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
              />
            </div>
            {colleges.length > 0 ? (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-v2-ink">Target approved colleges</span>
                <div className="flex flex-wrap gap-2">
                  {colleges.map((c) => {
                    const checked = selectedColleges.includes(c.college_id);
                    return (
                      <label
                        key={c.college_id}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-v2-border bg-v2-chalk px-2.5 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedColleges((prev) =>
                              checked
                                ? prev.filter((x) => x !== c.college_id)
                                : [...prev, c.college_id]
                            )
                          }
                        />
                        {c.college_name}
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <V2Button type="submit">Save job</V2Button>
          </form>

          {/* Version History Ledger */}
          <section className="rounded-[2px] border border-v2-border bg-v2-sheet lg:col-span-7">
            <div className="border-b border-v2-border px-4 py-3">
              <h2 className="text-sm font-semibold text-v2-ink">Job versions</h2>
            </div>
            {loading ? <V2Skeleton rows={3} /> : null}
            {!loading && jobs.length === 0 ? (
              <p className="p-4 text-xs text-v2-fog">No jobs saved yet.</p>
            ) : (
              <ul className="divide-y divide-v2-border">
                {jobs.map((j) => {
                  const latest = j.versions[0];
                  return (
                    <li key={j.id} className="space-y-2 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-v2-ink">{j.title}</span>
                          <V2Tag tone={j.status === "published" ? "viridian" : "neutral"}>
                            {j.status}
                          </V2Tag>
                          {latest ? (
                            <span className="text-xs text-v2-fog">v{latest.version_no}</span>
                          ) : null}
                        </div>
                        {latest && latest.status === "draft" ? (
                          <V2Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handlePublish(j.id, latest.id)}
                          >
                            Publish v{latest.version_no}
                          </V2Button>
                        ) : null}
                      </div>
                      <p className="v2-prose text-xs text-v2-ink-secondary">{j.description}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </WorkbenchShell>
  );
}
