import { apiFetch, getApiBaseUrl } from "@/services/api-client";

export interface CollegeProfile {
  id: string;
  name: string;
  code: string;
  email: string;
  status: string;
}

export interface CollegeStudentRow {
  id: string;
  user_id: string;
  college_id: string;
  department_id: string | null;
  batch_id: string | null;
  student_number: string;
  location: string | null;
}

export interface CollegeStaffRow {
  id: string;
  user_id: string;
  role: string;
  college_id: string;
  department_id: string | null;
  batch_id: string | null;
  status: string;
}

export const collegeApi = {
  // Stage 2 existing endpoints
  getProfile: () => apiFetch<CollegeProfile>("/college/profile"),
  listStudents: () => apiFetch<CollegeStudentRow[]>("/college/students"),
  getStudent: (id: string) => apiFetch<CollegeStudentRow>(`/college/students/${id}`),
  updateStudent: (id: string, body: Record<string, unknown>) =>
    apiFetch<CollegeStudentRow>(`/college/students/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  listStaff: () => apiFetch<CollegeStaffRow[]>("/college/staff"),
  inviteStaff: (body: { email: string; role: string; department_id?: string; batch_id?: string }) =>
    apiFetch<Record<string, unknown>>("/college/staff/invite", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Stage 4 planned endpoints (will connect live once Stage 4 backend is implemented)
  getAnalyticsOverview: (params?: string) =>
    apiFetch<Record<string, unknown>>(`/college/analytics/overview${params ? `?${params}` : ""}`),
  getSkillDistribution: (params?: string) =>
    apiFetch<Record<string, unknown>>(`/college/analytics/skills${params ? `?${params}` : ""}`),
  getSkillGaps: (params?: string) =>
    apiFetch<Record<string, unknown>>(`/college/analytics/skill-gaps${params ? `?${params}` : ""}`),
  getFairnessReport: () => apiFetch<Record<string, unknown>>("/college/analytics/fairness"),
  listReports: () => apiFetch<Array<Record<string, unknown>>>("/college/analytics/reports"),
  getReportExportUrl: (type: string, format: "pdf" | "csv") =>
    `${getApiBaseUrl()}/college/analytics/reports/${type}/export?format=${format}`,

  listInterventions: () => apiFetch<Array<Record<string, unknown>>>("/college/interventions"),
  createIntervention: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/interventions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getInterventionImpact: (id: string) =>
    apiFetch<Record<string, unknown>>(`/college/interventions/${id}/impact`),

  getIndustryReports: () => apiFetch<Record<string, unknown>>("/college/intelligence/reports"),
  runSkillGapAgent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/intelligence/skill-gap", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  runPlacementPrediction: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/intelligence/placement-prediction", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listQuestionBank: () => apiFetch<Array<Record<string, unknown>>>("/college/mock-drives/questions"),
  generateInterviewQuestions: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/mock-drives/questions/generate", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  approveQuestion: (id: string, body: { approved: boolean; notes?: string }) =>
    apiFetch<Record<string, unknown>>(`/college/mock-drives/questions/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listEmailTemplates: () => apiFetch<Array<Record<string, unknown>>>("/college/email-templates"),
  createEmailTemplate: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/email-templates", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listOutreachCampaigns: () => apiFetch<Array<Record<string, unknown>>>("/college/company-invitations"),
  sendOutreachCampaign: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/company-invitations", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCalendarEvents: () => apiFetch<Array<Record<string, unknown>>>("/college/calendar"),
  createCalendarEvent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/calendar", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  approveCalendarEvent: (id: string) =>
    apiFetch<Record<string, unknown>>(`/college/calendar/${id}/approve`, { method: "POST" }),

  listDrives: () => apiFetch<Array<Record<string, unknown>>>("/college/drives"),
  createDrive: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/drives", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listDriveRules: (driveId: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/college/drives/${driveId}/rules`),
  previewDriveRules: (driveId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/college/drives/${driveId}/rules/preview`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  publishDriveRules: (driveId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/college/drives/${driveId}/rules`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listDriveAppeals: (driveId: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/college/drives/${driveId}/appeals`),
  reviewDriveAppeal: (driveId: string, appealId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/college/drives/${driveId}/appeals/${appealId}/review`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listRecruiterAccess: () => apiFetch<Array<Record<string, unknown>>>("/college/recruiter-access"),
  grantRecruiterAccess: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/college/recruiter-access", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  revokeRecruiterAccess: (id: string) =>
    apiFetch<Record<string, unknown>>(`/college/recruiter-access/${id}`, { method: "DELETE" }),

  listAiQueue: () => apiFetch<Array<Record<string, unknown>>>("/college/ai-queue"),
  reviewAiItem: (id: string, body: { decision: "approved" | "rejected" | "edited"; notes?: string }) =>
    apiFetch<Record<string, unknown>>(`/college/ai-queue/${id}/review`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listAuditLogs: () => apiFetch<Array<Record<string, unknown>>>("/audit/logs"),

  // Stage 6 Recruitment Pipeline
  listRecruitmentApplications: () =>
    apiFetch<Array<Record<string, unknown>>>("/recruitment/college/applications"),
  reviewRecruitmentApplication: (appId: string, decision: "approve" | "hold", notes?: string) =>
    apiFetch<Record<string, unknown>>(`/recruitment/applications/${appId}/tpo-review`, {
      method: "POST",
      body: JSON.stringify({ decision, notes }),
    }),
  createDriveRound: (
    driveId: string,
    payload: { round_no: number; title: string; round_type?: string; location?: string }
  ) =>
    apiFetch<Record<string, unknown>>(`/recruitment/drives/${driveId}/rounds`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listRecruitmentOffers: () =>
    apiFetch<Array<Record<string, unknown>>>("/recruitment/college/offers"),
  approveRecruitmentOffer: (offerId: string, approve: boolean) =>
    apiFetch<Record<string, unknown>>(`/recruitment/offers/${offerId}/approve`, {
      method: "POST",
      body: JSON.stringify({ approve }),
    }),

  // Stage 7 AI Agents
  runIndustryGapAi: () =>
    apiFetch<Record<string, unknown>>("/ai/college/industry-gap", { method: "POST" }),
  runPredictiveAnalyticsAi: () =>
    apiFetch<Record<string, unknown>>("/ai/college/predictive-analytics", { method: "POST" }),
  listAiRuns: () => apiFetch<Array<Record<string, unknown>>>("/ai/runs"),
};
