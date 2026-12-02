import { Briefcase, Sparkles, UserCheck } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { MetricSummaryCard, PageHeader } from "@/components/shared/page-header";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { EmptyState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const companyNav: NavItem[] = [
  { label: "Overview", href: "/company" },
  { label: "Job Openings", href: "/company#jobs" },
  { label: "Candidate Discovery", href: "/company#discovery" },
  { label: "Shortlists", href: "/company#shortlists" },
  { label: "Recruitment", href: "/company#recruitment" },
  { label: "Analytics", href: "/company#analytics" },
  { label: "Colleges", href: "/company#colleges" },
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
        <div className="space-y-6">
          <PageHeader
            breadcrumb="Company > Overview"
            title="Recruitment Overview"
            description="Authorized candidate discovery, explainable matching, and hiring pipeline tracking."
            actions={<Badge variant="neutral">Stage 5 Pending</Badge>}
          />

          <section aria-label="Company summary metrics" className="grid gap-4 sm:grid-cols-3">
            <MetricSummaryCard
              label="Active Job Openings"
              value="—"
              helper="Published to approved colleges"
              icon={<Briefcase className="h-4 w-4" />}
            />
            <MetricSummaryCard
              label="Authorized Candidates"
              value="—"
              helper="Consent & college-policy scoped"
              icon={<UserCheck className="h-4 w-4" />}
            />
            <MetricSummaryCard
              label="Shortlisted & Matches"
              value="—"
              helper="Explainable reason codes"
              icon={<Sparkles className="h-4 w-4" />}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Candidate Pipeline & Shortlists</CardTitle>
                <CardDescription>
                  Structured candidate table with verified skill badges and match explanations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  title="Stage 5 Company Platform Pending"
                  description="Job openings, authorized candidate search, and explainable shortlists will be implemented in Stage 5."
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Interview Schedule</CardTitle>
                <CardDescription>
                  Upcoming technical and HR rounds across participating colleges.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  title="No Interviews Scheduled"
                  description="Campaign schedules and interviewer assignments will appear here in Stage 6."
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRoute>
  );
}
