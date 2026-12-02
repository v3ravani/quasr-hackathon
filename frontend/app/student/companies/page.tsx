"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentCompaniesPage() {
  const [companies, setCompanies] = React.useState<Array<Record<string, unknown>>>([]);
  const [filterText, setFilterText] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setFilterText(q);
    }
  }, []);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.getTargetCompanies();
      setCompanies(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load target companies");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredCompanies = React.useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) => {
      const hay = `${String(c.company_name)} ${String(c.job_title)} ${String(c.location)} ${String(
        c.explanation || ""
      )}`.toLowerCase();
      return hay.includes(q);
    });
  }, [companies, filterText]);

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Target Companies"
          title="Target Companies & Skill Gaps"
          description="Verified T&P-approved employers with dynamic, explainable skill-gap matching against your verified profile."
        />

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Filter by company, role, or skill..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? <LoadingState label="Analyzing skill matches..." /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={loadData} /> : null}

        {!loading && !error ? (
          filteredCompanies.length === 0 ? (
            <EmptyState
              title="No Matching Companies"
              description="Try clearing your filter or check back when more verified companies publish roles."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredCompanies.map((c) => {
                const matchedVerified = (c.matched_verified_skills as string[]) || [];
                const matchedClaimed = (c.matched_claimed_skills as string[]) || [];
                const missingMandatory = (c.missing_mandatory_skills as string[]) || [];
                const missingPreferred = (c.missing_preferred_skills as string[]) || [];

                return (
                  <Card key={String(c.job_id)}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle>{String(c.job_title)}</CardTitle>
                          <CardDescription>
                            {String(c.company_name)} • {String(c.location)}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={
                            c.match_level === "High"
                              ? "success"
                              : c.match_level === "Medium"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {String(c.match_score)}% ({String(c.match_level)})
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      <p className="text-ink-secondary">{String(c.explanation)}</p>

                      {matchedVerified.length > 0 ? (
                        <div>
                          <span className="font-semibold text-emerald-700">Verified Matches: </span>
                          <span>{matchedVerified.join(", ")}</span>
                        </div>
                      ) : null}

                      {matchedClaimed.length > 0 ? (
                        <div>
                          <span className="font-semibold text-accent">Claimed (Needs Proof): </span>
                          <span>{matchedClaimed.join(", ")}</span>
                        </div>
                      ) : null}

                      {missingMandatory.length > 0 ? (
                        <div>
                          <span className="font-semibold text-red-700">Missing Mandatory: </span>
                          <span>{missingMandatory.join(", ")}</span>
                        </div>
                      ) : null}

                      {missingPreferred.length > 0 ? (
                        <div>
                          <span className="font-semibold text-muted">Missing Preferred: </span>
                          <span>{missingPreferred.join(", ")}</span>
                        </div>
                      ) : null}

                      <div className="pt-2">
                        <Link
                          href="/student/learning"
                          className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-ink hover:bg-subtle"
                        >
                          Build Learning Path for {String(c.job_title)}
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )
        ) : null}
      </div>
    </StudentShell>
  );
}
