"use client";

import * as React from "react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeEligibilityPage() {
  const [drives, setDrives] = React.useState<Array<Record<string, unknown>>>([]);
  const [selectedDriveId, setSelectedDriveId] = React.useState("");
  const [rules, setRules] = React.useState<Array<Record<string, unknown>>>([]);
  const [appeals, setAppeals] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [minCgpa, setMinCgpa] = React.useState("7.0");
  const [maxBacklogs, setMaxBacklogs] = React.useState("0");
  const [reqSkills, setReqSkills] = React.useState("python, sql");

  const loadDrives = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await collegeApi.listDrives();
      setDrives(res.data);
      if (res.data.length > 0 && !selectedDriveId) {
        setSelectedDriveId(String(res.data[0].id));
      }
    } catch {
      setDrives([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDriveId]);

  React.useEffect(() => {
    void loadDrives();
  }, [loadDrives]);

  React.useEffect(() => {
    if (!selectedDriveId) return;
    const loadDetails = async () => {
      const [rRes, aRes] = await Promise.allSettled([
        collegeApi.listDriveRules(selectedDriveId),
        collegeApi.listDriveAppeals(selectedDriveId),
      ]);
      if (rRes.status === "fulfilled") setRules(rRes.value.data);
      if (aRes.status === "fulfilled") setAppeals(aRes.value.data);
    };
    void loadDetails();
  }, [selectedDriveId]);

  const handlePublishRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriveId) return;
    setError(null);
    setMessage(null);
    try {
      await collegeApi.publishDriveRules(selectedDriveId, {
        min_cgpa: Number(minCgpa),
        max_active_backlogs: Number(maxBacklogs),
        required_verified_skills: reqSkills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
      });
      setMessage("Published new immutable eligibility rule version.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to publish rule.");
    }
  };

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Eligibility Rules"
          title="Versioned Eligibility Rules & Appeals"
          description="Deterministic, immutable eligibility versions and TPO appeal resolution (never LLM-decided)."
        />

        {error ? <ErrorState message={error} onRetry={loadDrives} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading eligibility rules..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Rule Version Builder</CardTitle>
                <CardDescription>Publishing creates a new immutable rule version</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePublishRule} className="space-y-3">
                  <Select value={selectedDriveId} onChange={(e) => setSelectedDriveId(e.target.value)}>
                    <option value="">Select Placement Drive</option>
                    {drives.map((d) => (
                      <option key={String(d.id)} value={String(d.id)}>
                        {String(d.title)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Minimum CGPA"
                    value={minCgpa}
                    onChange={(e) => setMinCgpa(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Max Active Backlogs"
                    value={maxBacklogs}
                    onChange={(e) => setMaxBacklogs(e.target.value)}
                  />
                  <Input
                    placeholder="Required verified skills (comma-separated)"
                    value={reqSkills}
                    onChange={(e) => setReqSkills(e.target.value)}
                  />
                  <Button type="submit" disabled={!selectedDriveId} className="w-full">
                    Publish Immutable Rule Version
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Rule History & Student Appeals</CardTitle>
                <CardDescription>Historical versions and pending appeal decisions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {rules.length === 0 && appeals.length === 0 ? (
                  <EmptyState
                    title="No Rules or Appeals Selected"
                    description="Select a placement drive to inspect rule versions and appeals."
                  />
                ) : (
                  <div className="space-y-2 text-xs">
                    {rules.map((r) => (
                      <div
                        key={String(r.id)}
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                      >
                        <span className="font-semibold">Version v{String(r.rule_version)}</span>
                        <Badge variant="success">Published</Badge>
                      </div>
                    ))}
                    {appeals.map((ap) => (
                      <div
                        key={String(ap.id)}
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                      >
                        <span>{String(ap.appeal_reason)}</span>
                        <Badge variant="warning">{String(ap.status)}</Badge>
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
