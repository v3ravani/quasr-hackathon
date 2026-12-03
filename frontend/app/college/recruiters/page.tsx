"use client";

import * as React from "react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeRecruitersPage() {
  const [grants, setGrants] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [companyId, setCompanyId] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await collegeApi.listRecruiterAccess();
      setGrants(res.data);
    } catch {
      setGrants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.grantRecruiterAccess({ company_id: companyId });
      setCompanyId("");
      setMessage("Recruiter candidate-discovery access granted.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to grant access.");
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await collegeApi.revokeRecruiterAccess(id);
      setMessage("Recruiter access revoked.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke recruiter access");
    }
  };

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Recruiter Access"
          title="Recruiter Access & Candidate Discovery"
          description="Dual-lock governance: TPO approval + student visibility & DPDP consent enforcement."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading recruiter access grants..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Grant Candidate Discovery Access</CardTitle>
                <CardDescription>Verified companies only; revocable anytime</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleGrant} className="space-y-3">
                  <Input
                    placeholder="Verified Company ID"
                    value={companyId}
                    onChange={(e) => setCompanyId(e.target.value)}
                    required
                  />
                  <Button type="submit" className="w-full">
                    Grant Scoped Access
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Active Recruiter Access Grants</CardTitle>
                <CardDescription>Every search and disclosure event is audit-logged</CardDescription>
              </CardHeader>
              <CardContent>
                {grants.length === 0 ? (
                  <EmptyState
                    title="No Recruiter Access Grants"
                    description="Connects to GET /api/v1/college/recruiter-access."
                  />
                ) : (
                  <div className="space-y-2 text-xs">
                    {grants.map((g) => (
                      <div
                        key={String(g.id)}
                        className="flex items-center justify-between rounded-lg border border-border p-3"
                      >
                        <div>
                          <p className="font-semibold text-ink">{String(g.company_name || g.company_id)}</p>
                          <p className="text-muted">Status: {String(g.status)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={g.status === "active" ? "success" : "neutral"}>
                            {String(g.status)}
                          </Badge>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void handleRevoke(String(g.id))}
                          >
                            Revoke
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </CollegeShell>
  );
}
