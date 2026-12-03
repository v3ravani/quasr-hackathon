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
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState("");
  const [driveDate, setDriveDate] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const [dRes, eRes] = await Promise.allSettled([
      collegeApi.listDrives(),
      collegeApi.listCalendarEvents(),
    ]);
    if (dRes.status === "fulfilled") setDrives(dRes.value.data);
    if (eRes.status === "fulfilled") setEvents(eRes.value.data);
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
        ) : null}
      </div>
    </CollegeShell>
  );
}
