export type DashboardRole = "company" | "college" | "student";

export interface NavItemConfig {
  key: string;
  label: string;
  href: string;
  icon:
    | "overview"
    | "discover"
    | "shortlists"
    | "jobs"
    | "campaigns"
    | "drives"
    | "assessments"
    | "pipeline"
    | "offers"
    | "analytics"
    | "insights"
    | "colleges"
    | "profile"
    | "settings"
    | "students"
    | "skills"
    | "mock_drives"
    | "eligibility"
    | "predictions"
    | "approvals"
    | "outreach"
    | "reports"
    | "audit"
    | "learning"
    | "privacy";
  stage: number;
  enabled: boolean;
}

export const COMPANY_NAV_ITEMS: NavItemConfig[] = [
  { key: "overview", label: "Overview", href: "/company", icon: "overview", stage: 5, enabled: true },
  { key: "discover", label: "Talent Discovery", href: "/company/discover", icon: "discover", stage: 5, enabled: true },
  { key: "shortlists", label: "Candidate Shortlists", href: "/company/shortlists", icon: "shortlists", stage: 5, enabled: true },
  { key: "jobs", label: "Job & Role Management", href: "/company/jobs", icon: "jobs", stage: 5, enabled: true },
  { key: "campaigns", label: "Recruitment Campaigns", href: "/company/campaigns", icon: "campaigns", stage: 6, enabled: false },
  { key: "drives", label: "Campus Drives", href: "/company/drives", icon: "drives", stage: 5, enabled: true },
  { key: "assessments", label: "Assessments & Interviews", href: "/company/assessments", icon: "assessments", stage: 6, enabled: false },
  { key: "pipeline", label: "Interview Pipeline", href: "/company/pipeline", icon: "pipeline", stage: 6, enabled: false },
  { key: "offers", label: "Offers & Selections", href: "/company/offers", icon: "offers", stage: 6, enabled: false },
  { key: "colleges", label: "Colleges & Access", href: "/company/colleges", icon: "colleges", stage: 5, enabled: true },
  { key: "analytics", label: "Analytics & Reports", href: "/company/activity", icon: "analytics", stage: 5, enabled: true },
  { key: "insights", label: "AI Insights", href: "/company/insights", icon: "insights", stage: 7, enabled: false },
  { key: "profile", label: "Company Profile & Verification", href: "/company/settings", icon: "profile", stage: 5, enabled: true },
  { key: "settings", label: "Settings", href: "/company/team", icon: "settings", stage: 5, enabled: true },
];

export const COLLEGE_NAV_ITEMS: NavItemConfig[] = [
  { key: "overview", label: "Overview", href: "/college", icon: "overview", stage: 4, enabled: true },
  { key: "students", label: "Students", href: "/college/students", icon: "students", stage: 4, enabled: true },
  { key: "skills", label: "Cohort Skills", href: "/college/analytics", icon: "skills", stage: 4, enabled: true },
  { key: "mock_drives", label: "Mock Drive Setup", href: "/college/mock-drives", icon: "mock_drives", stage: 4, enabled: true },
  { key: "eligibility", label: "Eligibility Rules", href: "/college/eligibility", icon: "eligibility", stage: 4, enabled: true },
  { key: "drives", label: "Drives & Calendar", href: "/college/drives", icon: "drives", stage: 4, enabled: true },
  { key: "intelligence", label: "Industry Skill Gaps", href: "/college/intelligence", icon: "insights", stage: 4, enabled: true },
  { key: "predictions", label: "Placement Predictions", href: "/college/predictions", icon: "predictions", stage: 4, enabled: true },
  { key: "approvals", label: "Approvals", href: "/college/ai-queue", icon: "approvals", stage: 4, enabled: true },
  { key: "outreach", label: "Bulk Mailing", href: "/college/outreach", icon: "outreach", stage: 4, enabled: true },
  { key: "recruiters", label: "Recruiter Access", href: "/college/recruiters", icon: "colleges", stage: 4, enabled: true },
  { key: "reports", label: "Reports", href: "/college/reports", icon: "reports", stage: 4, enabled: true },
  { key: "audit", label: "Audit", href: "/college/audit", icon: "audit", stage: 4, enabled: true },
];

export const STUDENT_NAV_ITEMS: NavItemConfig[] = [
  { key: "overview", label: "Overview", href: "/student", icon: "overview", stage: 3, enabled: true },
  { key: "profile", label: "My Profile", href: "/student/profile", icon: "profile", stage: 3, enabled: true },
  { key: "skills", label: "Skill Proof", href: "/student/skills", icon: "skills", stage: 3, enabled: true },
  { key: "companies", label: "Target Companies", href: "/student/companies", icon: "colleges", stage: 3, enabled: true },
  { key: "mock_drives", label: "Mock Drive", href: "/student/mock-drives", icon: "mock_drives", stage: 3, enabled: true },
  { key: "learning", label: "Learning Path", href: "/student/learning", icon: "learning", stage: 3, enabled: true },
  { key: "drives", label: "My Drives", href: "/student/drives", icon: "drives", stage: 3, enabled: true },
  { key: "privacy", label: "Privacy & Consent", href: "/student/privacy", icon: "privacy", stage: 3, enabled: true },
  { key: "integrations", label: "Settings & Links", href: "/student/integrations", icon: "settings", stage: 3, enabled: true },
];

export function getEnabledNavItems(role: DashboardRole): NavItemConfig[] {
  const list =
    role === "company"
      ? COMPANY_NAV_ITEMS
      : role === "college"
        ? COLLEGE_NAV_ITEMS
        : STUDENT_NAV_ITEMS;
  return list.filter((item) => item.enabled);
}
