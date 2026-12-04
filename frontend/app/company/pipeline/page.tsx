"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, GitBranch, Send, UserCheck } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { PageHeader, Skeleton, Toast } from "@/components/v2/overlays-and-controls";

interface InterviewSlotRow {
  id: string;
  interviewer_name: string;
  scheduled_at: string;
  meeting_link?: string | null;
  status: string;
  decision?: string | null;
  feedback_summary?: string | null;
}

interface RecruitmentAppRow {
  id: string;
  drive_id: string;
  drive_title: string;
  student_id: string;
  student_name: string;
  student_number?: string | null;
  status: string;
  cgpa?: number | null;
  interviews?: InterviewSlotRow[];
}

export default function CompanyPipelinePage() {
  const [apps, setApps] = useState<RecruitmentAppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Schedule interview modal/inline state
  const [schedulingAppId, setSchedulingAppId] = useState<string | null>(null);
  const [interviewerName, setInterviewerName] = useState("Priya Nair (Engineering Lead)");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 16);
  });
  const [meetingLink, setMeetingLink] = useState("https://meet.google.com/quasr-interview");

  // Propose offer inline state
  const [offeringAppId, setOfferingAppId] = useState<string | null>(null);
  const [offerRole, setOfferRole] = useState("Software Development Engineer");
  const [offerCtc, setOfferCtc] = useState("14.5");
  const [offerJoining, setOfferJoining] = useState("2026-07-01");

  const load = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await companyApi.listRecruitmentApplications();
      setApps((res.data as unknown as RecruitmentAppRow[]) || []);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load recruitment pipeline");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSchedule = async (appId: string) => {
    try {
      await companyApi.scheduleInterview(appId, {
        interviewer_name: interviewerName,
        scheduled_at: new Date(scheduledAt).toISOString(),
        meeting_link: meetingLink || undefined,
      });
      setToastMsg("Interview scheduled and student notified.");
      setSchedulingAppId(null);
      await load();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Unable to schedule interview");
    }
  };

  const handleDecision = async (
    slotId: string,
    decision: "selected" | "rejected" | "next_round"
  ) => {
    try {
      await companyApi.recordInterviewDecision(slotId, {
        decision,
        feedback_summary:
          decision === "selected"
            ? "Strong technical fundamentals and verified skill alignment."
            : decision === "next_round"
              ? "Advancing to final architecture round."
              : "Did not meet current bar.",
      });
      setToastMsg(`Interview decision recorded: ${decision}`);
      await load();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Unable to record decision");
    }
  };

  const handleProposeOffer = async (appId: string) => {
    try {
      await companyApi.createOffer(appId, {
        role_title: offerRole,
        ctc_lpa: Number(offerCtc) || undefined,
        joining_date: offerJoining || undefined,
      });
      setToastMsg("Offer proposed and queued for College TPO approval.");
      setOfferingAppId(null);
      await load();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Unable to propose offer");
    }
  };

  const statusTone = (status: string): "green" | "orange" | "red" | "blue" | "neutral" => {
    if (["selected", "offer_issued", "offer_accepted", "joined"].includes(status)) return "green";
    if (["tpo_pending", "offer_pending", "interview_scheduled"].includes(status)) return "orange";
    if (["rejected", "offer_declined", "tpo_hold"].includes(status)) return "red";
    if (status === "tpo_approved") return "blue";
    return "neutral";
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Interview Pipeline"
        subtitle="Manage TPO-approved applicants, schedule interview rounds, record decisions, and propose offers."
      />

      {errorMsg && (
        <div className="mb-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <Panel title="Active Recruitment Applications" icon={<GitBranch className="h-4 w-4" />}>
        {loading ? (
          <Skeleton className="h-56" />
        ) : apps.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--v2-text-muted)]">
            No applications in your pipeline yet. Publish a campus drive or wait for students to apply and receive TPO approval.
          </div>
        ) : (
          <div className="space-y-4">
            {apps.map((app) => (
              <div
                key={app.id}
                className="rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--v2-text)]">
                        {app.student_name}
                      </span>
                      {app.student_number && (
                        <span className="text-xs text-[var(--v2-text-muted)]">
                          ({app.student_number})
                        </span>
                      )}
                      <StatusPill label={app.status} tone={statusTone(app.status)} />
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--v2-text-muted)]">
                      Drive: <span className="font-medium text-[var(--v2-text)]">{app.drive_title}</span>
                      {app.cgpa != null ? ` • CGPA ${app.cgpa}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {["tpo_approved", "next_round", "shortlisted"].includes(app.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          setSchedulingAppId(schedulingAppId === app.id ? null : app.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Schedule Interview
                      </button>
                    )}

                    {app.status === "selected" && (
                      <button
                        type="button"
                        onClick={() =>
                          setOfferingAppId(offeringAppId === app.id ? null : app.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Propose Offer
                      </button>
                    )}
                  </div>
                </div>

                {schedulingAppId === app.id && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-bg)] p-3 md:grid-cols-4">
                    <input
                      value={interviewerName}
                      onChange={(e) => setInterviewerName(e.target.value)}
                      placeholder="Interviewer name"
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="Meeting link"
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSchedule(app.id)}
                      className="rounded-[8px] bg-[var(--v2-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Slot
                    </button>
                  </div>
                )}

                {offeringAppId === app.id && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-emerald-200 bg-emerald-50/50 p-3 md:grid-cols-4">
                    <input
                      value={offerRole}
                      onChange={(e) => setOfferRole(e.target.value)}
                      placeholder="Role title"
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={offerCtc}
                      onChange={(e) => setOfferCtc(e.target.value)}
                      placeholder="CTC (LPA)"
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={offerJoining}
                      onChange={(e) => setOfferJoining(e.target.value)}
                      className="rounded-[8px] border border-[var(--v2-line)] bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleProposeOffer(app.id)}
                      className="rounded-[8px] bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Submit for TPO Approval
                    </button>
                  </div>
                )}

                {app.interviews && app.interviews.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-[var(--v2-line)] pt-3">
                    {app.interviews.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--v2-bg)] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-3.5 w-3.5 text-[var(--v2-primary)]" />
                          <span className="font-semibold">{slot.interviewer_name}</span>
                          <span className="text-[var(--v2-text-muted)]">
                            {new Date(slot.scheduled_at).toLocaleString()}
                          </span>
                          <StatusPill label={slot.decision || slot.status} tone={slot.decision === "selected" ? "green" : "neutral"} />
                        </div>

                        {!slot.decision && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDecision(slot.id, "selected")}
                              className="inline-flex items-center gap-1 rounded-[8px] bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Select
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(slot.id, "next_round")}
                              className="rounded-[8px] border border-[var(--v2-line)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--v2-text)]"
                            >
                              Next Round
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(slot.id, "rejected")}
                              className="rounded-[8px] border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>

      {toastMsg && <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />}
    </CompanyShell>
  );
}
