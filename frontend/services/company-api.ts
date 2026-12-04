import { apiFetch } from "@/services/api-client";
import type { SkillProofSegment } from "@/components/v2/proof-strip";

export interface CompanyProfileData {
  id: string;
  name: string;
  industry?: string | null;
  website?: string | null;
  description?: string | null;
  headquarters?: string | null;
  size_band?: string | null;
  hiring_regions?: string[];
  verification_status: string;
  verification_reason?: string | null;
}

export interface CompanyJobVersion {
  id: string;
  version_no: number;
  status: string;
  required_skills: string[];
  preferred_skills: string[];
  min_cgpa?: number | null;
  college_ids: string[];
  published_at?: string | null;
}

export interface CompanyJob {
  id: string;
  title: string;
  description: string;
  employment_type: string;
  location: string;
  status: string;
  versions: CompanyJobVersion[];
}

export interface DiscoverCandidateRow {
  student_id: string;
  display_name: string;
  college_id: string;
  college_name: string;
  department_name: string;
  student_number?: string | null;
  cgpa?: number | null;
  active_backlogs?: number | null;
  grant_id: string;
  required_verified: number;
  required_total: number;
  latest_verified_at: string;
  segments: SkillProofSegment[];
  match_reasons: string[];
}

export interface ShortlistData {
  id: string;
  job_id: string;
  name: string;
  entries: Array<{
    id: string;
    student_id: string;
    note?: string | null;
    position: number;
  }>;
}

export const companyApi = {
  getProfile: () => apiFetch<CompanyProfileData>("/company/profile"),
  updateProfile: (payload: Partial<CompanyProfileData>) =>
    apiFetch<CompanyProfileData>("/company/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getToday: () =>
    apiFetch<{
      needs_you: Array<{ id: string; title: string; detail: string; href: string; tone: string }>;
      your_day: Array<{ id: string; title: string; event_type: string; start_at: string; location?: string | null }>;
      jobs: Array<{ id: string; title: string; status: string; colleges_count: number; shortlisted_count: number }>;
    }>("/company/today"),

  listJobs: () => apiFetch<CompanyJob[]>("/company/jobs"),
  saveJob: (payload: Record<string, unknown>) =>
    apiFetch<{ job_id: string; version_id: string; version_no: number; status: string }>("/company/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  publishJobVersion: (jobId: string, versionId: string) =>
    apiFetch<{ job_id: string; version_id: string; linked_drives: string[] }>(
      `/company/jobs/${jobId}/versions/${versionId}/publish`,
      { method: "POST" }
    ),

  listColleges: () =>
    apiFetch<
      Array<{
        college_id: string;
        college_name: string;
        college_code: string;
        relationship_status: string;
        grant_id?: string | null;
        expires_at?: string | null;
        decision_reason?: string | null;
      }>
    >("/company/colleges"),
  requestCollegeAccess: (collegeId: string, note?: string) =>
    apiFetch<{ approval_request_id: string }>(`/company/colleges/${collegeId}/request-access`, {
      method: "POST",
      body: JSON.stringify({ note }),
    }),

  discoverCandidates: (params: {
    job_id: string;
    min_cgpa?: number;
    college_id?: string;
    skill?: string;
    sort_by?: string;
  }) => {
    const qs = new URLSearchParams({ job_id: params.job_id });
    if (params.min_cgpa !== undefined) qs.set("min_cgpa", String(params.min_cgpa));
    if (params.college_id) qs.set("college_id", params.college_id);
    if (params.skill) qs.set("skill", params.skill);
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    return apiFetch<DiscoverCandidateRow[]>(`/company/discover?${qs.toString()}`);
  },
  getCandidateDossier: (studentId: string, jobId?: string) =>
    apiFetch<Record<string, unknown>>(
      `/company/discover/${studentId}${jobId ? `?job_id=${encodeURIComponent(jobId)}` : ""}`
    ),

  listShortlists: (jobId?: string) =>
    apiFetch<ShortlistData[]>(
      `/company/shortlists${jobId ? `?job_id=${encodeURIComponent(jobId)}` : ""}`
    ),
  createShortlist: (jobId: string, name: string) =>
    apiFetch<{ id: string; name: string; job_id: string }>("/company/shortlists", {
      method: "POST",
      body: JSON.stringify({ job_id: jobId, name }),
    }),
  addShortlistEntry: (shortlistId: string, studentId: string, note?: string) =>
    apiFetch<{ id: string }>(`/company/shortlists/${shortlistId}/entries`, {
      method: "POST",
      body: JSON.stringify({ student_id: studentId, note }),
    }),
  updateShortlistNote: (shortlistId: string, entryId: string, note: string) =>
    apiFetch<{ id: string; note: string }>(
      `/company/shortlists/${shortlistId}/entries/${entryId}`,
      { method: "PATCH", body: JSON.stringify({ note }) }
    ),
  removeShortlistEntry: (shortlistId: string, entryId: string) =>
    apiFetch<{ id: string }>(`/company/shortlists/${shortlistId}/entries/${entryId}`, {
      method: "DELETE",
    }),

  listMembers: () =>
    apiFetch<Array<{ id: string; user_id: string; email: string; full_name: string; role: string; status: string }>>(
      "/company/members"
    ),
  inviteMember: (email: string, role: string) =>
    apiFetch<{ invitation_id: string; token: string }>("/company/invitations", {
      method: "POST",
      body: JSON.stringify({ email, role }),
    }),
  removeMember: (memberId: string) =>
    apiFetch<{ id: string }>(`/company/members/${memberId}`, { method: "DELETE" }),

  listActivity: () =>
    apiFetch<Array<{ id: string; action: string; entity_type: string; entity_id?: string | null; timestamp: string }>>(
      "/company/activity"
    ),
  listNotifications: () =>
    apiFetch<Array<{ id: string; title: string; detail: string; link_href?: string | null; is_read: boolean }>>(
      "/company/notifications"
    ),
  markAllNotificationsRead: () =>
    apiFetch<{ updated: number }>("/company/notifications/read-all", { method: "POST" }),

  // Stage 6 Recruitment Pipeline
  listRecruitmentApplications: () =>
    apiFetch<Array<Record<string, unknown>>>("/recruitment/company/applications"),
  submitShortlistToDrive: (shortlistId: string, driveId: string) =>
    apiFetch<Record<string, unknown>>(`/recruitment/company/shortlists/${shortlistId}/submit`, {
      method: "POST",
      body: JSON.stringify({ drive_id: driveId }),
    }),
  scheduleInterview: (
    appId: string,
    payload: { interviewer_name: string; scheduled_at: string; meeting_link?: string; round_id?: string }
  ) =>
    apiFetch<Record<string, unknown>>(`/recruitment/applications/${appId}/interviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  recordInterviewDecision: (
    slotId: string,
    payload: { decision: "selected" | "rejected" | "next_round"; feedback_summary?: string }
  ) =>
    apiFetch<Record<string, unknown>>(`/recruitment/interviews/${slotId}/decision`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createOffer: (
    appId: string,
    payload: { role_title: string; ctc_lpa?: number; joining_date?: string }
  ) =>
    apiFetch<Record<string, unknown>>(`/recruitment/applications/${appId}/offers`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listOffers: () => apiFetch<Array<Record<string, unknown>>>("/recruitment/company/offers"),

  // Stage 7 AI Agents
  analyzeJobDescription: (job_description: string) =>
    apiFetch<Record<string, unknown>>("/ai/company/jd-analyze", {
      method: "POST",
      body: JSON.stringify({ job_description }),
    }),
  explainCandidates: (job_id: string) =>
    apiFetch<Record<string, unknown>>("/ai/company/candidate-explanation", {
      method: "POST",
      body: JSON.stringify({ job_id }),
    }),
  listAiRuns: () => apiFetch<Array<Record<string, unknown>>>("/ai/runs"),
  evaluateAiSuite: () => apiFetch<Record<string, unknown>>("/ai/evaluate", { method: "POST" }),
};
