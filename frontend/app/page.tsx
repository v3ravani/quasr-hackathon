import Link from "next/link";
import { BackendHealthPanel } from "@/components/shared/backend-health-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const portals = [
  {
    title: "Student Dashboard",
    href: "/student",
    description:
      "Unified competency profile, GitHub/coding platform integrations, skill verification, and mock drives.",
  },
  {
    title: "College / T&P Dashboard",
    href: "/college",
    description:
      "Tenant-isolated cohort analytics, placement drives, versioned eligibility rules, and industry intelligence.",
  },
  {
    title: "Company Dashboard",
    href: "/company",
    description:
      "Job openings, authorized candidate discovery, explainable matching, and recruitment workflow tracking.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <span className="text-sm font-semibold text-ink">
            Agentic Placement Intelligence Platform
          </span>
          <nav className="flex items-center gap-4 text-sm text-muted">
            <Link href="/login" className="hover:text-ink">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-ink">
              Register
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Platform Foundation (Stage 1)
          </h1>
          <p className="text-sm text-muted">
            Shared Next.js frontend shell connected to the FastAPI modular monolith backend.
          </p>
        </div>

        <BackendHealthPanel />

        <section aria-label="Dashboard Portals" className="grid gap-4 md:grid-cols-3">
          {portals.map((portal) => (
            <Card key={portal.href} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle>{portal.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-muted">{portal.description}</p>
                <div>
                  <Link
                    href={portal.href}
                    className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-ink hover:bg-surface"
                  >
                    Open Workspace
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
