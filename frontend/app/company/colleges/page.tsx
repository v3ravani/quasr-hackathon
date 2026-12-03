"use client";

import * as React from "react";
import { V2Banner, V2Button, V2Input, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi } from "@/services/company-api";

export default function CompanyCollegesPage() {
  const [colleges, setColleges] = React.useState<
    Array<{
      college_id: string;
      college_name: string;
      college_code: string;
      relationship_status: string;
      expires_at?: string | null;
      decision_reason?: string | null;
    }>
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [note, setNote] = React.useState("");
  const [toast, setToast] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await companyApi.listColleges();
      setColleges(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load colleges");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRequest = async (collegeId: string) => {
    setError(null);
    setToast(null);
    try {
      await companyApi.requestCollegeAccess(collegeId, note);
      setToast("Access request sent to college");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to request access");
    }
  };

  return (
    <WorkbenchShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-v2-ink">Partner colleges</h1>
            <p className="text-xs text-v2-ink-secondary">
              Access requests enter the college officer&apos;s Stage 4 approval queue.
            </p>
          </div>
          <V2Input
            placeholder="Optional note for access requests"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-64"
          />
        </div>

        {toast ? <V2Banner tone="viridian" title={toast} message="Awaiting college officer approval." /> : null}
        {error ? <V2Banner tone="stamp" title="Request blocked" message={error} /> : null}
        {loading ? <V2Skeleton rows={4} /> : null}

        {!loading ? (
          <ul className="divide-y divide-v2-border rounded-[2px] border border-v2-border bg-v2-sheet">
            {colleges.map((c) => (
              <li key={c.college_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-v2-ink">{c.college_name}</span>
                    <span className="text-xs text-v2-fog">{c.college_code}</span>
                    <V2Tag
                      tone={
                        c.relationship_status === "approved"
                          ? "viridian"
                          : c.relationship_status === "requested"
                          ? "ochre"
                          : c.relationship_status === "revoked" || c.relationship_status === "expired"
                          ? "stamp"
                          : "neutral"
                      }
                    >
                      {c.relationship_status.replace("_", " ")}
                    </V2Tag>
                  </div>
                  {c.decision_reason ? (
                    <p className="text-xs text-v2-ink-secondary">{c.decision_reason}</p>
                  ) : null}
                </div>
                {c.relationship_status === "not_requested" || c.relationship_status === "expired" ? (
                  <V2Button variant="secondary" size="sm" onClick={() => void handleRequest(c.college_id)}>
                    Request access
                  </V2Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
