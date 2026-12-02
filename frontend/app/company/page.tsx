import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { EmptyState } from "@/components/shared/status-states";

const companyNav: NavItem[] = [
  { label: "Overview", href: "/company" },
  { label: "Job Openings", href: "/company#jobs" },
  { label: "Candidate Discovery", href: "/company#discovery" },
  { label: "Shortlists", href: "/company#shortlists" },
  { label: "Recruitment", href: "/company#recruitment" },
  { label: "Analytics", href: "/company#analytics" },
  { label: "Team", href: "/company#team" },
];

const COMPANY_ROLES = [
  "company_admin",
  "recruitment_manager",
  "recruiter",
  "hiring_manager",
  "interviewer",
  "company_viewer",
];

export default function CompanyDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={COMPANY_ROLES}>
      <DashboardShell
        portalTitle="Company Dashboard"
        portalSubtitle="Recruiter Workspace"
        navItems={companyNav}
      >
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Recruitment Overview</h1>
            <p className="text-sm text-muted">
              Authenticated Company workspace. Company onboarding, job openings, and candidate
              discovery are scheduled for Stage 5.
            </p>
          </div>
          <EmptyState
            title="Stage 5 Module Pending"
            description="Organization-scoped job management and authorized candidate discovery will be implemented in Stage 5."
          />
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
