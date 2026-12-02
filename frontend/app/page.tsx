import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, ShieldCheck, UserCheck } from "lucide-react";
import { BackendHealthPanel } from "@/components/shared/backend-health-panel";
import { DemoLoginButton } from "@/components/shared/demo-login-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const portals = [
  {
    id: "student" as const,
    title: "Student Dashboard",
    badge: "Student",
    href: "/student",
    icon: <GraduationCap className="h-4 w-4 text-accent" />,
    description:
      "Evidence-backed competency profile, read-only GitHub & coding integrations, skill verification, and mock placement drives.",
  },
  {
    id: "college" as const,
    title: "College / T&P Dashboard",
    badge: "Tenant Isolated",
    href: "/college",
    icon: <Building2 className="h-4 w-4 text-accent" />,
    description:
      "Cohort skill distribution, versioned eligibility rules with reason codes, placement drive coordination, and industry gap intelligence.",
  },
  {
    id: "company" as const,
    title: "Company Dashboard",
    badge: "Recruiter",
    href: "/company",
    icon: <UserCheck className="h-4 w-4 text-accent" />,
    description:
      "Structured job openings, authorized candidate discovery with explainable matches, shortlists, and hiring pipeline tracking.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-semibold text-white">
              P
            </span>
            <span className="text-sm font-semibold tracking-tight text-ink">
              Agentic Placement Intelligence
            </span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-3 text-sm">
            <Link
              href="/login"
              className="rounded-md px-3 py-1.5 font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-accent px-3 py-1.5 font-medium text-white hover:bg-accent-hover"
            >
              Create Account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="info">EdTech Multi-Tenant Platform</Badge>
              <Badge variant="success">
                <ShieldCheck className="h-3 w-3" />
                Evidence-Gated
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Unified Placement Intelligence Workspace
            </h1>
            <p className="max-w-2xl text-sm text-ink-secondary">
              Three role-specific dashboards backed by one FastAPI modular monolith, HTTP-only
              cookie authentication, and tenant-isolated SQLite storage.
            </p>
          </div>
        </div>

        <BackendHealthPanel />

        <section aria-label="Dashboard Portals" className="grid gap-4 md:grid-cols-3">
          {portals.map((portal) => (
            <Card key={portal.href} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft">
                      {portal.icon}
                    </span>
                    <CardTitle>{portal.title}</CardTitle>
                  </div>
                  <Badge variant="neutral">{portal.badge}</Badge>
                </div>
                <CardDescription>Role-protected workspace</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-ink-secondary">{portal.description}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <DemoLoginButton portalId={portal.id} />
                  <Link
                    href={portal.href}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle"
                  >
                    Open Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
