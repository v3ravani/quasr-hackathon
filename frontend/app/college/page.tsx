import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { EmptyState } from "@/components/shared/status-states";

const collegeNav: NavItem[] = [
  { label: "Overview", href: "/college" },
  { label: "Students", href: "/college#students" },
  { label: "Departments & Batches", href: "/college#structure" },
  { label: "Cohort Analytics", href: "/college#analytics" },
  { label: "Placement Drives", href: "/college#drives" },
  { label: "Industry Intelligence", href: "/college#intelligence" },
  { label: "Reports", href: "/college#reports" },
];

const COLLEGE_ROLES = [
  "college_admin",
  "tpo",
  "placement_coordinator",
  "faculty",
  "college_viewer",
];

export default function CollegeDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={COLLEGE_ROLES}>
      <DashboardShell
        portalTitle="College / T&P Dashboard"
        portalSubtitle="College Tenant"
        navItems={collegeNav}
      >
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Institution Overview</h1>
            <p className="text-sm text-muted">
              Authenticated College tenant workspace. College management, cohort analytics, and
              placement drives are scheduled for Stage 4.
            </p>
          </div>
          <EmptyState
            title="Stage 4 Module Pending"
            description="Tenant-isolated college management, cohort analytics, and placement workflows will be enabled in Stage 4."
          />
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
