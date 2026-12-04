"use client";

import * as React from "react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentDrivesPage() {
  const [drives, setDrives] = React.useState<Array<Record<string, unknown>>>([]);
  const [applications, setApplications] = React.useState<Array<Record<string, unknown>>>([]);
  const [recruitmentApps, setRecruitmentApps] = React.useState<Array<Record<string, unknown>>>([]);
  const [appealTexts, setAppealTexts] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [d, a, r] = await Promise.all([
        studentApi.listDrives(),
        studentApi.listApplications(),
        studentApi.listRecruitmentApplications().catch(() => ({ data: [] })),
      ]);
      setDrives(d.data);
      setApplications(a.data);
      setRecruitmentApps(r.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load placement drives");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleApply = async (driveId: string) => {
    setMessage(null);
    setError(null);
    try {
      await studentApi.applyToDrive(driveId);
      setMessage("Application submitted successfully.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to apply");
    }
  };

  const handleAppeal = async (driveId: string) => {
    const reason = appealTexts[driveId] || "";
    if (reason.trim().length < 10) {
      setError("Please provide at least 10 characters explaining your appeal.");
      return;
    }
    setMessage(null);
    setError(null);
    try {
      await studentApi.appealDrive(driveId, reason);
      setMessage("Eligibility appeal submitted for TPO review.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit appeal");
    }
  };

  const handleOfferResponse = async (offerId: string, response: "accepted" | "declined") => {
    setMessage(null);
    setError(null);
    try {
      await studentApi.respondToOffer(offerId, response);
      setMessage(`Offer ${response}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to respond to offer");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > My Drives & Eligibility"
          title="Placement Drives & Eligibility"
          description="Deterministic, versioned eligibility results with exact reason codes and TPO appeal workflow."
        />

        {error ? <ErrorState message={error} onRetry={loadAll} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Evaluating drive eligibility..." /> : null}

        {!loading ? (
          <div className="space-y-4">
            {drives.length === 0 ? (
              <EmptyState title="No published drives" description="Your college has not published placement drives yet." />
            ) : (
              drives.map((d) => {
                const reasonCodes = (d.reason_codes as string[]) || [];
                const ruleResults = (d.rule_results as Array<Record<string, unknown>>) || [];
                const isEligible = d.eligibility_status === "eligible";

                return (
                  <Card key={String(d.id)}>
                    <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <CardTitle>{String(d.title)}</CardTitle>
                        <CardDescription>
                          Rule Version: v{String(d.rule_version)} • {String(d.description)}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={isEligible ? "success" : "danger"}>
                          {String(d.eligibility_status)}
                        </Badge>
                        {d.application_status ? (
                          <Badge variant="info">{String(d.application_status)}</Badge>
                        ) : null}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      {reasonCodes.length > 0 ? (
                        <div className="rounded border border-red-200 bg-red-50 p-2.5 text-red-800">
                          <strong>Failed Reason Codes:</strong> {reasonCodes.join(", ")}
                        </div>
                      ) : null}

                      <div className="grid gap-2 sm:grid-cols-2">
                        {ruleResults.map((rr, idx) => (
                          <div key={idx} className="flex items-center justify-between rounded border border-border bg-background px-3 py-2">
                            <span>{String(rr.rule)}</span>
                            <Badge variant={rr.passed ? "success" : "danger"}>
                              {rr.passed ? "Passed" : "Failed"}
                            </Badge>
                          </div>
                        ))}
                      </div>

                      {!d.application_status ? (
                        isEligible ? (
                          <Button size="sm" onClick={() => void handleApply(String(d.id))}>
                            Apply to Drive
                          </Button>
                        ) : (
                          <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row">
                            <Input
                              placeholder="Explain why your eligibility should be reviewed by TPO..."
                              value={appealTexts[String(d.id)] || ""}
                              onChange={(e) =>
                                setAppealTexts((p) => ({ ...p, [String(d.id)]: e.target.value }))
                              }
                            />
                            <Button size="sm" variant="secondary" onClick={() => void handleAppeal(String(d.id))}>
                              Submit Appeal
                            </Button>
                          </div>
                        )
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })
            )}

            <Card>
              <CardHeader>
                <CardTitle>My Applications ({applications.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {recruitmentApps.length > 0 ? (
                  <div className="mb-4 space-y-2 text-xs">
                    {recruitmentApps.map((ra) => {
                      const offer = ra.offer as Record<string, unknown> | null | undefined;
                      const interviews = (ra.interviews as Array<Record<string, unknown>>) || [];
                      return (
                        <div key={String(ra.id)} className="rounded border border-border p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{String(ra.drive_title || ra.drive_id)}</span>
                            <Badge variant="info">{String(ra.status)}</Badge>
                          </div>
                          {interviews.map((iv) => (
                            <div key={String(iv.id)} className="text-[11px] text-muted">
                              Interview with {String(iv.interviewer_name)} •{" "}
                              {new Date(String(iv.scheduled_at)).toLocaleString()} ({String(iv.decision || iv.status)})
                            </div>
                          ))}
                          {offer ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-emerald-50 p-2 text-emerald-900">
                              <span>
                                Offer: <strong>{String(offer.role_title)}</strong>{" "}
                                {offer.ctc_lpa != null ? `(${String(offer.ctc_lpa)} LPA)` : ""} —{" "}
                                <strong>{String(offer.status)}</strong>
                              </span>
                              {offer.status === "issued" ? (
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => void handleOfferResponse(String(offer.id), "accepted")}
                                  >
                                    Accept Offer
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => void handleOfferResponse(String(offer.id), "declined")}
                                  >
                                    Decline
                                  </Button>
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
                {applications.length === 0 ? (
                  <EmptyState title="No applications submitted" description="Eligible drives you apply to will appear here." />
                ) : (
                  <div className="space-y-2 text-xs">
                    {applications.map((a) => (
                      <div key={String(a.id)} className="flex items-center justify-between rounded border border-border px-3 py-2">
                        <span>Drive ID: {String(a.drive_id)} (Rule v{String(a.eligibility_rule_version)})</span>
                        <Badge variant="info">{String(a.status)}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </StudentShell>
  );
}
