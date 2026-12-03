"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { collegeApi } from "@/services/college-api";

const REPORT_TYPES = [
  { key: "skill_coverage", title: "Skill Coverage & Weaknesses", desc: "Verified vs claimed cohort skills across departments." },
  { key: "mock_scores", title: "Mock Drive Performance", desc: "Round-wise aptitude, coding, and interview scores." },
  { key: "placement_outcomes", title: "Placement & Offer Outcomes", desc: "Confirmed accepted offers separated from pending offers." },
  { key: "naac_nirf", title: "NAAC / NIRF Institutional Summary", desc: "Accreditation-ready cohort placement and progression export." },
];

export default function CollegeReportsPage() {
  const [snapshots, setSnapshots] = React.useState<Array<Record<string, unknown>>>([]);
  const [fairness, setFairness] = React.useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [repRes, fairRes] = await Promise.allSettled([
        collegeApi.listReports(),
        collegeApi.getFairnessReport(),
      ]);
      if (repRes.status === "fulfilled") setSnapshots(repRes.value.data);
      if (fairRes.status === "fulfilled") setFairness(fairRes.value.data);
      setLoading(false);
    };
    void load();
  }, []);

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Institutional Reports"
          title="Institutional Reports & Exports"
          description="Audited PDF and CSV exports including NAAC/NIRF summaries and four-fifths fairness checks."
        />

        {loading ? <LoadingState label="Loading institutional reports..." /> : null}

        {!loading ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {REPORT_TYPES.map((rep) => (
                <Card key={rep.key}>
                  <CardHeader>
                    <CardTitle>{rep.title}</CardTitle>
                    <CardDescription>{rep.desc}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    <a
                      href={collegeApi.getReportExportUrl(rep.key, "pdf")}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
                    >
                      <Download className="h-3.5 w-3.5" /> Export PDF
                    </a>
                    <a
                      href={collegeApi.getReportExportUrl(rep.key, "csv")}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-ink hover:bg-subtle"
                    >
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Fairness & Four-Fifths Impact Ratio</CardTitle>
                  <CardDescription>Cross-department and batch parity monitoring</CardDescription>
                </CardHeader>
                <CardContent>
                  {fairness ? (
                    <Badge variant="success">Fairness Metrics Loaded</Badge>
                  ) : (
                    <EmptyState
                      title="Fairness Snapshot Pending"
                      description="Populates from GET /api/v1/college/analytics/fairness."
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Saved Report Snapshots</CardTitle>
                  <CardDescription>Immutable historical report records</CardDescription>
                </CardHeader>
                <CardContent>
                  {snapshots.length === 0 ? (
                    <EmptyState
                      title="No Saved Snapshots"
                      description="Generated reports will appear here with timestamps."
                    />
                  ) : (
                    <div className="space-y-2 text-xs">
                      {snapshots.map((sn) => (
                        <div
                          key={String(sn.id)}
                          className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                        >
                          <span className="font-medium text-ink">{String(sn.report_type)}</span>
                          <span className="text-muted">{String(sn.generated_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </CollegeShell>
  );
}
