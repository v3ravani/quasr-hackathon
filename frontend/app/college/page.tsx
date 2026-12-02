import { BarChart3, Briefcase, CheckCircle2, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { MetricSummaryCard, PageHeader } from "@/components/shared/page-header";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { EmptyState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const collegeNav: NavItem[] = [
  { label: "Overview", href: "/college" },
  { label: "Students", href: "/college#students" },
  { label: "Departments & Batches", href: "/college#structure" },
  { label: "Staff & Roles", href: "/college#staff" },
  { label: "Cohort Analytics", href: "/college#analytics" },
  { label: "Placement Management", href: "/college#drives" },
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
        <div className="space-y-6">
          <PageHeader
            breadcrumb="Dashboard > Overview"
            title="Institution Overview"
            description="Tenant-isolated cohort readiness, verified skill coverage, and placement operations."
            actions={<Badge variant="neutral">Stage 4 Pending</Badge>}
          />

          <section aria-label="College summary metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricSummaryCard
              label="Managed Students"
              value="—"
              helper="Scoped to college tenant"
              icon={<Users className="h-4 w-4" />}
            />
            <MetricSummaryCard
              label="Verified Skill Coverage"
              value="—"
              helper="Cohort verified vs claimed"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <MetricSummaryCard
              label="Active Placement Drives"
              value="—"
              helper="Versioned eligibility rules"
              icon={<Briefcase className="h-4 w-4" />}
            />
            <MetricSummaryCard
              label="Industry Gap Alerts"
              value="—"
              helper="Pending TPO review"
              icon={<BarChart3 className="h-4 w-4" />}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Cohort Skill Distribution</CardTitle>
                <CardDescription>
                  Department and batch breakdown separating claimed vs verified skills.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  title="Stage 4 Analytics Pending"
                  description="Department, batch, and verified skill coverage analytics will be populated in Stage 4 from real student records."
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Placement Drives & Eligibility Reviews</CardTitle>
                <CardDescription>
                  Active recruitment schedules, reason-coded eligibility, and appeal queue.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  title="No Placement Drives Configured"
                  description="TPO drive scheduling, clash detection, and versioned eligibility rules will be enabled in Stage 4."
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
