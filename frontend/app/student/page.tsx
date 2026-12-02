import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { EmptyState } from "@/components/shared/status-states";

const studentNav: NavItem[] = [
  { label: "Overview", href: "/student" },
  { label: "My Profile", href: "/student#profile" },
  { label: "Connected Accounts", href: "/student#accounts" },
  { label: "Skills & Verification", href: "/student#skills" },
  { label: "Learning Path", href: "/student#learning" },
  { label: "Mock Assessments", href: "/student#assessments" },
  { label: "Placement Drives", href: "/student#drives" },
  { label: "Privacy & Consent", href: "/student#privacy" },
];

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["student"]}>
      <DashboardShell
        portalTitle="Student Dashboard"
        portalSubtitle="Student Workspace"
        navItems={studentNav}
      >
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Student Overview</h1>
            <p className="text-sm text-muted">
              Authenticated Student workspace. Student profile, skill verification, and assessment
              modules are scheduled for Stage 3.
            </p>
          </div>
          <EmptyState
            title="Stage 3 Module Pending"
            description="Student Platform workflows (Stage 3) will populate this workspace with verified profile and placement data."
          />
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
