"use client";

import * as React from "react";
import { V2EmptyState, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi } from "@/services/company-api";

export default function CompanyActivityPage() {
  const [items, setItems] = React.useState<
    Array<{ id: string; action: string; entity_type: string; entity_id?: string | null; timestamp: string }>
  >([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    companyApi
      .listActivity()
      .then((res) => setItems(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorkbenchShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-v2-ink">Company activity</h1>
          <p className="text-xs text-v2-ink-secondary">
            Read-only audit timeline for jobs, college access requests, candidate views, and shortlists.
          </p>
        </div>

        {loading ? <V2Skeleton rows={4} /> : null}
        {!loading && items.length === 0 ? (
          <V2EmptyState
            title="No recorded activity yet"
            description="Actions such as saving jobs, requesting college access, and viewing candidate dossiers appear here."
          />
        ) : null}

        {!loading && items.length > 0 ? (
          <ul className="divide-y divide-v2-border rounded-[2px] border border-v2-border bg-v2-sheet">
            {items.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <V2Tag tone="neutral">{a.entity_type}</V2Tag>
                  <span className="font-medium text-v2-ink">{a.action}</span>
                </div>
                <span className="text-v2-fog">{new Date(a.timestamp).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
