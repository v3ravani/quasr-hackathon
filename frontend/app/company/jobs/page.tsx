"use client";

import React, { useEffect, useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import { companyApi, type CompanyJob } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { DataTable } from "@/components/v2/pipeline-and-lists";
import {
  Banner,
  PageHeader,
  Skeleton,
  Toast,
} from "@/components/v2/overlays-and-controls";

export default function CompanyJobsPage() {
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("Bengaluru / Remote");
  const [skillsText, setSkillsText] = useState("Python, SQL, FastAPI");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setJobs((await companyApi.listJobs()).data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }
    try {
      await companyApi.saveJob({
        title: title.trim(),
        description: description.trim(),
        employment_type: "full_time",
        location: location.trim(),
        required_skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        min_cgpa: minCgpa ? Number(minCgpa) : null,
      });
      setTitle("");
      setDescription("");
      await load();
      setToastMsg("Job draft version saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save job");
    }
  };

  const handlePublish = async (jobId: string, versionId: string) => {
    setError(null);
    try {
      await companyApi.publishJobVersion(jobId, versionId);
      await load();
      setToastMsg("Job version published and linked to Stage 4 drives.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish job");
    }
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Job & Role Management"
        subtitle="Create immutable job versions, define taxonomy-backed required skills, and publish roles."
      />

      {error ? (
        <div className="mb-4">
          <Banner tone="error" title="Job action failed" description={error} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Create Job Draft" icon={<Plus className="h-4 w-4" />}>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Role Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Backend Engineer"
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Required Skills (comma separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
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
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Role responsibilities and verified skill expectations..."
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Immutable Draft
            </button>
          </form>
        </Panel>

        <Panel
          title="Job Roles & Versions"
          icon={<Briefcase className="h-4 w-4" />}
          className="lg:col-span-2"
        >
          {loading ? (
            <Skeleton className="h-48" />
          ) : (
            <DataTable
              columns={[
                {
                  key: "title",
                  header: "Role Title",
                  render: (j: CompanyJob) => (
                    <div>
                      <p className="font-bold text-[var(--v2-text)]">{j.title}</p>
                      <p className="text-[11px] text-[var(--v2-muted)]">{j.location}</p>
                    </div>
                  ),
                },
                {
                  key: "skills",
                  header: "Required Skills",
                  render: (j: CompanyJob) =>
                    j.versions[0]?.required_skills.join(", ") || "—",
                },
                {
                  key: "status",
                  header: "Status",
                  render: (j: CompanyJob) => (
                    <StatusPill
                      label={j.status === "published" ? "Active" : j.status}
                      tone={j.status === "published" ? "green" : "neutral"}
                    />
                  ),
                },
                {
                  key: "action",
                  header: "Action",
                  align: "right",
                  render: (j: CompanyJob) => {
                    const latest = j.versions[0];
                    if (!latest || latest.status === "published") {
                      return (
                        <span className="text-[11px] text-[var(--v2-muted)]">
                          v{latest?.version_no ?? 1} published
                        </span>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={() => handlePublish(j.id, latest.id)}
                        className="rounded-lg bg-[var(--v2-primary)] px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Publish v{latest.version_no}
                      </button>
                    );
                  },
                },
              ]}
              rows={jobs}
              keyExtractor={(j) => j.id}
              emptyMessage="No job roles yet."
            />
          )}
        </Panel>
      </div>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
