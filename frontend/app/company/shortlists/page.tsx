"use client";

import * as React from "react";
import { ProofGlyph } from "@/components/v2/proof-strip";
import { V2Banner, V2Button, V2EmptyState, V2Input, V2Skeleton } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import {
  companyApi,
  type CompanyJob,
  type DiscoverCandidateRow,
  type ShortlistData,
} from "@/services/company-api";

export default function CompanyShortlistsPage() {
  const [jobs, setJobs] = React.useState<CompanyJob[]>([]);
  const [selectedJobId, setSelectedJobId] = React.useState("");
  const [shortlists, setShortlists] = React.useState<ShortlistData[]>([]);
  const [candidatesMap, setCandidatesMap] = React.useState<Record<string, DiscoverCandidateRow>>({});
  const [loading, setLoading] = React.useState(true);
  const [newName, setNewName] = React.useState("");
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});
  const [toast, setToast] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async (jobId?: string) => {
    setLoading(true);
    try {
      const jRes = await companyApi.listJobs();
      setJobs(jRes.data);
      const targetJob = jobId || jRes.data[0]?.id || "";
      setSelectedJobId(targetJob);
      if (targetJob) {
        const [slRes, candRes] = await Promise.all([
          companyApi.listShortlists(targetJob),
          companyApi.discoverCandidates({ job_id: targetJob }),
        ]);
        setShortlists(slRes.data);
        const map: Record<string, DiscoverCandidateRow> = {};
        for (const c of candRes.data) map[c.student_id] = c;
        setCandidatesMap(map);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const qsJob =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("jobId") || undefined
        : undefined;
    void loadAll(qsJob);
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId || !newName.trim()) return;
    await companyApi.createShortlist(selectedJobId, newName.trim());
    setNewName("");
    setToast("Shortlist created");
    await loadAll(selectedJobId);
  };

  const handleSaveNote = async (slId: string, entryId: string) => {
    await companyApi.updateShortlistNote(slId, entryId, noteDrafts[entryId] || "");
    setToast("Note saved");
    await loadAll(selectedJobId);
  };

  const handleRemove = async (slId: string, entryId: string) => {
    await companyApi.removeShortlistEntry(slId, entryId);
    setToast("Removed from shortlist");
    await loadAll(selectedJobId);
  };

  const primaryShortlist = shortlists[0];
  const compareRows = (primaryShortlist?.entries || [])
    .slice(0, 4)
    .map((e) => ({ entry: e, cand: candidatesMap[e.student_id] }))
    .filter((x) => x.cand);
  const skillHeaders = compareRows[0]?.cand?.segments || [];

  return (
    <WorkbenchShell
      jobs={jobs.map((j) => ({ id: j.id, title: j.title, status: j.status }))}
      selectedJobId={selectedJobId}
      onSelectJob={(id) => void loadAll(id)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-v2-ink">
              Shortlists &amp; compare matrix
            </h1>
            <p className="text-xs text-v2-ink-secondary">
              Company-private working lists. Notes are visible only to your company team.
            </p>
          </div>
          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <V2Input
              placeholder="New shortlist name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-48"
            />
            <V2Button type="submit" size="sm">Create shortlist</V2Button>
          </form>
        </div>

        {toast ? <V2Banner tone="viridian" title={toast} message="Changes saved." /> : null}
        {loading ? <V2Skeleton rows={3} /> : null}

        {!loading && (!primaryShortlist || primaryShortlist.entries.length === 0) ? (
          <V2EmptyState
            title="No candidates shortlisted for this job yet"
            description="Open Discover to inspect Coverage Strips and add candidates to a shortlist."
          />
        ) : null}

        {/* Compare Matrix (2-4 candidates aligned vertically by skill) */}
        {!loading && compareRows.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-v2-ink">
              Compare matrix ({compareRows.length} candidate{compareRows.length === 1 ? "" : "s"})
            </h2>
            <div className="overflow-x-auto rounded-[2px] border border-v2-border bg-v2-sheet">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-v2-border bg-v2-chalk text-v2-ink-secondary">
                    <th className="sticky left-0 bg-v2-chalk px-4 py-2.5 font-semibold">Candidate</th>
                    <th className="px-3 py-2.5 font-semibold">CGPA</th>
                    {skillHeaders.map((s) => (
                      <th key={s.skill_name} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                        {s.skill_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-v2-border">
                  {compareRows.map(({ entry, cand }) => (
                    <tr key={entry.id}>
                      <td className="sticky left-0 bg-v2-sheet px-4 py-3 font-semibold text-v2-ink">
                        {cand.display_name}
                        <span className="block text-[11px] font-normal text-v2-fog">
                          {cand.college_name}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-medium text-v2-ink">
                        {cand.cgpa ?? "—"}
                      </td>
                      {cand.segments.map((seg) => (
                        <td key={seg.skill_name} className="px-3 py-3">
                          <div className="inline-flex items-center gap-1.5">
                            <ProofGlyph state={seg.state} />
                            <span className="text-[11px] text-v2-ink-secondary">{seg.state}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {/* Private Notes Ledger */}
        {!loading && primaryShortlist && primaryShortlist.entries.length > 0 ? (
          <section className="rounded-[2px] border border-v2-border bg-v2-sheet">
            <div className="border-b border-v2-border px-4 py-3">
              <h2 className="text-sm font-semibold text-v2-ink">{primaryShortlist.name} — Private notes</h2>
            </div>
            <ul className="divide-y divide-v2-border">
              {primaryShortlist.entries.map((e) => {
                const cand = candidatesMap[e.student_id];
                return (
                  <li key={e.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-v2-ink">
                        {cand ? cand.display_name : e.student_id}
                      </p>
                      <p className="v2-prose text-xs text-v2-ink-secondary">
                        {e.note || "No private note yet."}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <V2Input
                        placeholder="Add private note"
                        value={noteDrafts[e.id] ?? e.note ?? ""}
                        onChange={(ev) =>
                          setNoteDrafts((prev) => ({ ...prev, [e.id]: ev.target.value }))
                        }
                        className="w-56"
                      />
                      <V2Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleSaveNote(primaryShortlist.id, e.id)}
                      >
                        Save note
                      </V2Button>
                      <V2Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRemove(primaryShortlist.id, e.id)}
                      >
                        Remove
                      </V2Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
