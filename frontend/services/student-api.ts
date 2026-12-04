import { apiFetch, getApiBaseUrl } from "@/services/api-client";

export const studentApi = {
  getOverview: () => apiFetch<Record<string, unknown>>("/student/overview"),
  getProfile: () => apiFetch<Record<string, unknown>>("/student/profile"),
  updateProfile: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/profile", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listAcademics: () => apiFetch<Array<Record<string, unknown>>>("/student/academics"),
  addAcademic: (body: Record<string, unknown>) =>
    apiFetch<{ id: string }>("/student/academics", { method: "POST", body: JSON.stringify(body) }),
  deleteAcademic: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/academics/${id}`, { method: "DELETE" }),

  listSkills: () => apiFetch<Array<Record<string, unknown>>>("/student/skills"),
  addSkill: (body: { skill_name: string; category: string; proficiency?: string }) =>
    apiFetch<Record<string, unknown>>("/student/skills", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteSkill: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/skills/${id}`, { method: "DELETE" }),
  listSkillEvidence: (id: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/student/skills/${id}/evidence`),
  addSkillEvidence: (
    id: string,
    body: { evidence_type: string; source_reference: string; evidence_description: string }
  ) =>
    apiFetch<Record<string, unknown>>(`/student/skills/${id}/evidence`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  requestSkillReview: (id: string) =>
    apiFetch<Record<string, unknown>>(`/student/skills/${id}/review-request`, { method: "POST" }),
  getSkillHistory: (id: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/student/skills/${id}/history`),

  listProjects: () => apiFetch<Array<Record<string, unknown>>>("/student/projects"),
  addProject: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/projects", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteProject: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/projects/${id}`, { method: "DELETE" }),

  listCertificates: () => apiFetch<Array<Record<string, unknown>>>("/student/certificates"),
  addCertificate: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/certificates", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteCertificate: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/certificates/${id}`, { method: "DELETE" }),

  listExperiences: () => apiFetch<Array<Record<string, unknown>>>("/student/experiences"),
  addExperience: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/experiences", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteExperience: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/experiences/${id}`, { method: "DELETE" }),

  listAchievements: () => apiFetch<Array<Record<string, unknown>>>("/student/achievements"),
  addAchievement: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/achievements", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteAchievement: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/achievements/${id}`, { method: "DELETE" }),

  listLinks: () => apiFetch<Array<Record<string, unknown>>>("/student/links"),
  addLink: (body: { platform_name: string; url: string }) =>
    apiFetch<Record<string, unknown>>("/student/links", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteLink: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/student/links/${id}`, { method: "DELETE" }),

  listSupportedPlatforms: () =>
    apiFetch<Array<Record<string, unknown>>>("/integrations/supported-platforms"),
  listConnectedAccounts: () => apiFetch<Array<Record<string, unknown>>>("/integrations/accounts"),
  connectPlatform: (platform: string, body: { username: string; profile_url?: string }) =>
    apiFetch<Record<string, unknown>>(`/integrations/${platform}/connect`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  syncAccount: (accountId: string) =>
    apiFetch<Record<string, unknown>>(`/integrations/accounts/${accountId}/sync`, {
      method: "POST",
    }),
  getSyncHistory: (accountId: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/integrations/accounts/${accountId}/status`),
  getImportedRecords: (accountId: string) =>
    apiFetch<Array<Record<string, unknown>>>(`/integrations/accounts/${accountId}/records`),
  disconnectAccount: (accountId: string) =>
    apiFetch<Record<string, unknown>>(`/integrations/accounts/${accountId}`, {
      method: "DELETE",
    }),

  getResumePreview: () => apiFetch<Record<string, unknown>>("/student/profile/resume"),
  updateResumeConfig: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/profile/resume/config", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  listResumeVersions: () =>
    apiFetch<Array<Record<string, unknown>>>("/student/profile/resume/versions"),
  getResumePdfUrl: () => `${getApiBaseUrl()}/student/profile/resume/pdf`,

  getTargetCompanies: () => apiFetch<Array<Record<string, unknown>>>("/student/target-companies"),

  startMockDrive: (target_role: string) =>
    apiFetch<Record<string, unknown>>("/student/mock-drives/start", {
      method: "POST",
      body: JSON.stringify({ target_role }),
    }),
  submitAptitude: (attempt_id: string, answers: Record<string, number>) =>
    apiFetch<Record<string, unknown>>("/student/mock-drives/aptitude/submit", {
      method: "POST",
      body: JSON.stringify({ attempt_id, answers }),
    }),
  submitCoding: (attempt_id: string, submissions: Record<string, { language: string; code: string }>) =>
    apiFetch<Record<string, unknown>>("/student/mock-drives/coding/submit", {
      method: "POST",
      body: JSON.stringify({ attempt_id, submissions }),
    }),
  submitInterview: (attempt_id: string, answers: Record<string, string>) =>
    apiFetch<Record<string, unknown>>("/student/mock-drives/interview/submit", {
      method: "POST",
      body: JSON.stringify({ attempt_id, answers }),
    }),
  listAssessmentAttempts: () =>
    apiFetch<Array<Record<string, unknown>>>("/student/assessment-attempts"),

  listLearningPaths: () => apiFetch<Array<Record<string, unknown>>>("/student/learning-paths"),
  generateLearningPath: (target_role: string) =>
    apiFetch<Record<string, unknown>>("/student/learning-paths/generate", {
      method: "POST",
      body: JSON.stringify({ target_role }),
    }),
  updateLearningActivity: (id: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/student/learning-activities/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listDrives: () => apiFetch<Array<Record<string, unknown>>>("/student/drives"),
  applyToDrive: (driveId: string) =>
    apiFetch<Record<string, unknown>>(`/student/drives/${driveId}/apply`, { method: "POST" }),
  appealDrive: (driveId: string, appeal_reason: string) =>
    apiFetch<Record<string, unknown>>(`/student/drives/${driveId}/appeal`, {
      method: "POST",
      body: JSON.stringify({ appeal_reason }),
    }),
  listApplications: () => apiFetch<Array<Record<string, unknown>>>("/student/applications"),

  listConsents: () => apiFetch<Array<Record<string, unknown>>>("/student/consents"),
  grantConsent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/student/consents", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  revokeConsent: (id: string) =>
    apiFetch<Record<string, unknown>>(`/student/consents/${id}`, { method: "DELETE" }),
  exportData: () => apiFetch<Record<string, unknown>>("/student/export"),
  requestDeletion: (reason: string) =>
    apiFetch<Record<string, unknown>>("/student/deletion-request", {
      method: "POST",
      body: JSON.stringify({ reason, confirm_export_checked: true }),
    }),

  // Stage 6 Recruitment Pipeline
  applyToRecruitmentDrive: (driveId: string) =>
    apiFetch<Record<string, unknown>>(`/recruitment/drives/${driveId}/apply`, { method: "POST" }),
  listRecruitmentApplications: () =>
    apiFetch<Array<Record<string, unknown>>>("/recruitment/student/applications"),
  respondToOffer: (offerId: string, response: "accepted" | "declined" | "joined") =>
    apiFetch<Record<string, unknown>>(`/recruitment/offers/${offerId}/respond`, {
      method: "POST",
      body: JSON.stringify({ response }),
    }),

  // Stage 7 AI Agents
  runSkillGapAi: () =>
    apiFetch<Record<string, unknown>>("/ai/student/skill-gap", { method: "POST" }),
  runAssessmentFeedbackAi: () =>
    apiFetch<Record<string, unknown>>("/ai/student/assessment-feedback", { method: "POST" }),
  listAiRuns: () => apiFetch<Array<Record<string, unknown>>>("/ai/runs"),
};
