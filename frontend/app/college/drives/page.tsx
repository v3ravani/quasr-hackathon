"use client";

import * as React from "react";
import { Calendar } from "lucide-react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeDrivesPage() {
  const [drives, setDrives] = React.useState<Array<Record<string, unknown>>>([]);
  const [events, setEvents] = React.useState<Array<Record<string, unknown>>>([]);
  const [recruitmentApps, setRecruitmentApps] = React.useState<Array<Record<string, unknown>>>([]);
  const [recruitmentOffers, setRecruitmentOffers] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState("");
  const [driveDate, setDriveDate] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const [dRes, eRes, appRes, offRes] = await Promise.allSettled([
      collegeApi.listDrives(),
      collegeApi.listCalendarEvents(),
      collegeApi.listRecruitmentApplications(),
      collegeApi.listRecruitmentOffers(),
    ]);
    if (dRes.status === "fulfilled") setDrives(dRes.value.data);
    if (eRes.status === "fulfilled") setEvents(eRes.value.data);
    if (appRes.status === "fulfilled") setRecruitmentApps(appRes.value.data);
    if (offRes.status === "fulfilled") setRecruitmentOffers(offRes.value.data);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.createDrive({ title, drive_date: driveDate || undefined });
      setTitle("");
      setDriveDate("");
      setMessage("Placement drive created in draft status.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to create drive.");
    }
  };

  const handleReviewApp = async (appId: string, decision: "approve" | "hold") => {
    setError(null);
    setMessage(null);
    try {
      await collegeApi.reviewRecruitmentApplication(appId, decision);
      setMessage(`Application ${decision === "approve" ? "approved" : "put on hold"}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to review application");
    }
  };

  const handleApproveOffer = async (offerId: string, approve: boolean) => {
    setError(null);
    setMessage(null);
    try {
      await collegeApi.approveRecruitmentOffer(offerId, approve);
      setMessage(approve ? "Offer approved and issued to student." : "Offer rejected by TPO.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process offer");
    }
  };

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Placement Drives"
          title="Placement Drives & Central Calendar"
          description="Coordinate company visits, clash-checked drive schedules, applications, and offers."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading placement drives and calendar..." /> : null}

        {!loading ? (
          <>
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Create Placement Drive</CardTitle>
                <CardDescription>Checks calendar clashes before publishing</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateDrive} className="space-y-3">
                  <Input
                    placeholder="Drive title (e.g. CloudScale 2027 Drive)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                  <Input
                    type="date"
                    value={driveDate}
                    onChange={(e) => setDriveDate(e.target.value)}
                  />
                  <Button type="submit" className="w-full">
                    Create Drive
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>College Placement Drives & Calendar Events</CardTitle>
                <CardDescription>Tenant-scoped drives and confirmed schedule slots</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {drives.length === 0 && events.length === 0 ? (
                  <EmptyState
                    title="No Drives or Calendar Events"
                    description="Connects to GET /api/v1/college/drives and /api/v1/college/calendar."
                  />
                ) : (
                  <div className="space-y-2 text-xs">
                    {drives.map((d) => (
                      <div
                        key={String(d.id)}
                        className="flex items-center justify-between rounded-lg border border-border p-3"
                      >
                        <div>
                          <p className="font-semibold text-ink">{String(d.title)}</p>
                          <p className="flex items-center gap-1 text-muted">
                            <Calendar className="h-3 w-3" /> {String(d.drive_date || "TBD")}
                          </p>
                        </div>
                        <Badge variant="info">{String(d.status)}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>TPO Application Gate ({recruitmentApps.length})</CardTitle>
                <CardDescription>Approve student applications before companies schedule interviews</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {recruitmentApps.length === 0 ? (
                  <EmptyState title="No applications pending" description="Student drive applications will appear here." />
                ) : (
                  recruitmentApps.map((a) => (
                    <div key={String(a.id)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
                      <div>
                        <p className="font-semibold text-ink">{String(a.student_name || a.student_id)}</p>
                        <p className="text-muted">{String(a.drive_title || a.drive_id)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{String(a.status)}</Badge>
                        {a.status === "tpo_pending" ? (
                          <>
                            <Button size="sm" onClick={() => void handleReviewApp(String(a.id), "approve")}>
                              Approve
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => void handleReviewApp(String(a.id), "hold")}>
                              Hold
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>TPO Offer Approval Gate ({recruitmentOffers.length})</CardTitle>
                <CardDescription>Company-proposed offers require TPO approval before reaching students</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {recruitmentOffers.length === 0 ? (
                  <EmptyState title="No offers queued" description="Proposed company offers will appear here for TPO sign-off." />
                ) : (
                  recruitmentOffers.map((o) => (
                    <div key={String(o.id)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
                      <div>
                        <p className="font-semibold text-ink">{String(o.student_name || o.student_id)}</p>
                        <p className="text-muted">
                          {String(o.role_title)} {o.ctc_lpa != null ? `• ${String(o.ctc_lpa)} LPA` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{String(o.status)}</Badge>
                        {o.status === "pending_tpo_approval" ? (
                          <>
                            <Button size="sm" onClick={() => void handleApproveOffer(String(o.id), true)}>
                              Issue Offer
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => void handleApproveOffer(String(o.id), false)}>
                              Reject
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))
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
