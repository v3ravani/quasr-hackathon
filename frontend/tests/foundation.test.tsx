import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { MetricSummaryCard, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ApiClientError, apiFetch } from "@/services/api-client";

vi.mock("next/navigation", () => ({
  usePathname: () => "/student",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/context/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: "u1",
      email: "student@example.com",
      full_name: "Test Student",
      account_status: "active",
      email_verified: true,
      roles: ["student"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf-1",
      last_login_at: null,
    },
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

describe("Stage 1 UI Foundation", () => {
  it("renders LoadingState, EmptyState, ErrorState, SuccessBanner, Badge, Input, and PageHeader", () => {
    render(
      <div>
        <PageHeader breadcrumb="Dashboard > Overview" title="Overview" description="Summary" />
        <MetricSummaryCard label="Verified Skills" value="12" helper="Evidence-backed" />
        <Badge variant="success">Verified</Badge>
        <Input aria-label="Search input" placeholder="Search" />
        <LoadingState label="Checking status..." />
        <EmptyState title="No items" description="Nothing to show yet." />
        <ErrorState message="Connection failed" />
        <SuccessBanner title="Saved" message="Profile updated" />
      </div>
    );

    expect(screen.getByText("Dashboard > Overview")).toBeInTheDocument();
    expect(screen.getByText("Verified Skills")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByLabelText("Search input")).toBeInTheDocument();
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Checking status...");
    expect(screen.getByText("No items")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Connection failed");
    expect(screen.getByText("Profile updated")).toBeInTheDocument();
  });

  it("renders DashboardShell navigation links and authenticated user", () => {
    render(
      <DashboardShell
        portalTitle="Student Dashboard"
        portalSubtitle="Student Workspace"
        navItems={[{ label: "Overview", href: "/student" }]}
      >
        <div>Workspace Content</div>
      </DashboardShell>
    );

    expect(screen.getByRole("navigation", { name: "Student Dashboard navigation" })).toBeInTheDocument();
    expect(screen.getByText("Workspace Content")).toBeInTheDocument();
    expect(screen.getByText(/Test Student/)).toBeInTheDocument();
  });

  it("throws ApiClientError on failed fetch", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network down"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/health/")).rejects.toBeInstanceOf(ApiClientError);
    vi.unstubAllGlobals();
  });
});
