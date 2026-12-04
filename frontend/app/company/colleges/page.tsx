"use client";

import React, { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { DataTable } from "@/components/v2/pipeline-and-lists";
import {
  Banner,
  PageHeader,
  Skeleton,
  Toast,
} from "@/components/v2/overlays-and-controls";

interface CollegeRelRow {
  college_id: string;
  college_name: string;
  college_code: string;
  relationship_status: string;
  grant_id?: string | null;
  expires_at?: string | null;
  decision_reason?: string | null;
}

export default function CompanyCollegesPage() {
  const [rows, setRows] = useState<CollegeRelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setRows((await companyApi.listColleges()).data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load colleges");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRequest = async (collegeId: string) => {
    setError(null);
    try {
      await companyApi.requestCollegeAccess(
        collegeId,
        "Requesting scoped discovery access for active campus roles."
      );
      await load();
      setToastMsg("Access request sent to college T&P approval queue.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Colleges & Access Grants"
        subtitle="Manage partner college relationships and request scoped candidate discovery access."
      />

      {error ? (
        <div className="mb-4">
          <Banner tone="error" title="Access request error" description={error} />
        </div>
      ) : null}

      <Panel title="Partner Colleges" icon={<Building2 className="h-4 w-4" />}>
        {loading ? (
          <Skeleton className="h-48" />
        ) : (
          <DataTable
            columns={[
              {
                key: "college",
                header: "College",
                render: (r: CollegeRelRow) => (
                  <div>
                    <p className="font-bold text-[var(--v2-text)]">{r.college_name}</p>
                    <p className="text-[11px] text-[var(--v2-muted)]">{r.college_code}</p>
                  </div>
                ),
              },
              {
                key: "status",
                header: "Grant Status",
                render: (r: CollegeRelRow) => (
                  <StatusPill
                    label={r.relationship_status.replace("_", " ")}
                    tone={
                      r.relationship_status === "approved"
                        ? "green"
                        : r.relationship_status === "requested"
                          ? "blue"
                          : "neutral"
                    }
                  />
                ),
              },
              {
                key: "expiry",
                header: "Grant Expiry",
                render: (r: CollegeRelRow) =>
                  r.expires_at ? new Date(r.expires_at).toLocaleDateString() : "—",
              },
              {
                key: "action",
                header: "Action",
                align: "right",
                render: (r: CollegeRelRow) =>
                  r.relationship_status === "not_requested" ||
                  r.relationship_status === "expired" ? (
                    <button
                      type="button"
                      onClick={() => handleRequest(r.college_id)}
                      className="rounded-lg bg-[var(--v2-primary)] px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Request Access
                    </button>
                  ) : (
                    <span className="text-[11px] text-[var(--v2-muted)]">
                      {r.decision_reason || "Active / Pending"}
                    </span>
                  ),
              },
            ]}
            rows={rows}
            keyExtractor={(r) => r.college_id}
            emptyMessage="No colleges available."
          />
        )}
      </Panel>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
