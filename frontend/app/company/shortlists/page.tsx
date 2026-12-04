"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Plus, Trash2 } from "lucide-react";
import {
  companyApi,
  type CompanyJob,
  type ShortlistData,
} from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import {
  Banner,
  EmptyState,
  PageHeader,
  Skeleton,
  Toast,
} from "@/components/v2/overlays-and-controls";

export default function CompanyShortlistsPage() {
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [shortlists, setShortlists] = useState<ShortlistData[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [newListName, setNewListName] = useState("");
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [jRes, sRes] = await Promise.all([
        companyApi.listJobs(),
        companyApi.listShortlists(),
      ]);
      const j = jRes.data || [];
      const s = sRes.data || [];
      setJobs(j);
      setShortlists(s);
      if (j[0]) setSelectedJobId((prev) => prev || j[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId || !newListName.trim()) return;
    await companyApi.createShortlist(selectedJobId, newListName.trim());
    setNewListName("");
    setShortlists((await companyApi.listShortlists()).data || []);
    setToastMsg("Shortlist created.");
  };

  const handleSaveNote = async (shortlistId: string, entryId: string, note: string) => {
    await companyApi.updateShortlistNote(shortlistId, entryId, note);
    setShortlists((await companyApi.listShortlists()).data || []);
    setToastMsg("Private company note saved.");
  };

  const handleRemove = async (shortlistId: string, entryId: string) => {
    await companyApi.removeShortlistEntry(shortlistId, entryId);
    setShortlists((await companyApi.listShortlists()).data || []);
    setToastMsg("Removed from shortlist.");
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Candidate Shortlists & Compare"
        subtitle="Recruiter working lists and private notes scoped to your company. Submission to colleges belongs to Stage 6."
      />

      <Banner
        tone="info"
        title="Private working lists"
        description="Notes added here are visible only to your company team and audited."
      />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Create Shortlist" icon={<Bookmark className="h-4 w-4" />}>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Job Role
              </label>
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                List Name
              </label>
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="e.g. Round 1 Backend Picks"
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Shortlist</span>
            </button>
          </form>
        </Panel>

        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <Skeleton className="h-48" />
          ) : shortlists.length === 0 ? (
            <EmptyState
              title="No shortlists yet"
              description="Create a shortlist on the left or click Shortlist on any candidate card in Talent Discovery."
            />
          ) : (
            shortlists.map((list) => {
              const job = jobs.find((j) => j.id === list.job_id);
              return (
                <Panel
                  key={list.id}
                  title={list.name}
                  headerExtra={
                    <StatusPill
                      label={`${list.entries.length} candidates · ${job?.title || "Role"}`}
                      tone="blue"
                    />
                  }
                >
                  {list.entries.length === 0 ? (
                    <p className="text-xs text-[var(--v2-muted)]">
                      No candidates in this shortlist yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {list.entries.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--v2-text)]">
                              Candidate #{entry.position} ({entry.student_id.slice(0, 8)})
                            </span>
                            <button
                              type="button"
                              aria-label="Remove entry"
                              onClick={() => handleRemove(list.id, entry.id)}
                              className="rounded p-1 text-[var(--v2-red)] hover:bg-[var(--v2-red-soft)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            defaultValue={entry.note || ""}
                            placeholder="Add private company note..."
                            onBlur={(e) =>
                              handleSaveNote(list.id, entry.id, e.target.value)
                            }
                            className="mt-2.5 w-full rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              );
            })
          )}
        </div>
      </div>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
