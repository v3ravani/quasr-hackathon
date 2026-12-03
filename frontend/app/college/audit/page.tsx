"use client";

import * as React from "react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { collegeApi } from "@/services/college-api";

export default function CollegeAuditPage() {
  const [logs, setLogs] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await collegeApi.listAuditLogs();
        setLogs(res.data);
      } catch {
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Audit & Activity"
          title="Institutional Audit & Governance Log"
          description="Immutable record of eligibility changes, AI approvals, outreach, and staff actions."
        />

        {loading ? <LoadingState label="Loading audit activity..." /> : null}

        {!loading ? (
          <Card>
            <CardHeader>
              <CardTitle>Audit Events</CardTitle>
              <CardDescription>Scoped to your college tenant</CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <EmptyState
                  title="No Audit Events Loaded"
                  description="Connects to GET /api/v1/audit/logs."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-subtle text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Action</th>
                        <th className="px-3 py-2 font-medium">Entity</th>
                        <th className="px-3 py-2 font-medium">Outcome</th>
                        <th className="px-3 py-2 font-medium">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {logs.map((lg) => (
                        <tr key={String(lg.id)}>
                          <td className="px-3 py-2 font-medium text-ink">{String(lg.action)}</td>
                          <td className="px-3 py-2 text-ink-secondary">{String(lg.entity_type)}</td>
                          <td className="px-3 py-2">
                            <Badge variant={lg.outcome === "success" ? "success" : "danger"}>
                              {String(lg.outcome)}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-muted">{String(lg.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </CollegeShell>
  );
}
