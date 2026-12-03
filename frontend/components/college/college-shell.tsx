"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileBarChart2,
  HelpCircle,
  LayoutDashboard,
  Mail,
  Scale,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  DashboardShell,
  type NavItem,
  type ShellNotification,
} from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";

export const COLLEGE_ROLES = [
  "college_admin",
  "tpo",
  "placement_coordinator",
  "faculty",
  "college_viewer",
];

export const COLLEGE_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/college", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Students & Cohorts", href: "/college/students", icon: <Users className="h-4 w-4" /> },
  { label: "Skill Analytics", href: "/college/analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { label: "Reports", href: "/college/reports", icon: <FileBarChart2 className="h-4 w-4" /> },
  {
    label: "Industry Intelligence",
    href: "/college/intelligence",
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    label: "Placement Forecast",
    href: "/college/predictions",
    icon: <TrendingUp className="h-4 w-4" />,
  },
  {
    label: "Mock Drives",
    href: "/college/mock-drives",
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  { label: "Company Outreach", href: "/college/outreach", icon: <Mail className="h-4 w-4" /> },
  { label: "Placement Drives", href: "/college/drives", icon: <Briefcase className="h-4 w-4" /> },
  { label: "Eligibility Rules", href: "/college/eligibility", icon: <Scale className="h-4 w-4" /> },
  {
    label: "Recruiter Access",
    href: "/college/recruiters",
    icon: <UserCheck className="h-4 w-4" />,
  },
  { label: "AI Approval Centre", href: "/college/ai-queue", icon: <Bot className="h-4 w-4" /> },
  { label: "Audit & Activity", href: "/college/audit", icon: <Activity className="h-4 w-4" /> },
];

/**
 * Shared Stage 4 College Dashboard shell enforcing institutional RBAC,
 * 13-item icon navigation, global search, and AI Insights sidebar card.
 */
export function CollegeShell({
  children,
  collegeName = "Tech University",
  notifications = [],
}: {
  children: React.ReactNode;
  collegeName?: string;
  notifications?: ShellNotification[];
}) {
  const router = useRouter();

  const handleSearch = (query: string) => {
    router.push(`/college/students?q=${encodeURIComponent(query)}`);
  };

  const sidebarFooter = (
    <div className="space-y-3">
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-3.5 text-white shadow-sm">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-sky-300">
            <Building2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{collegeName}</p>
            <p className="text-[10px] text-slate-300">T&P Control Centre</p>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-200">
          AI-powered placement intelligence with mandatory human approval.
        </p>
        <Link
          href="/college/ai-queue"
          className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
        >
          Explore Insights <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <Link
        href="/college/audit"
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
      >
        <HelpCircle className="h-4 w-4 text-muted" />
        <span>Audit & Governance Log</span>
      </Link>
    </div>
  );

  return (
    <ProtectedRoute allowedRoles={COLLEGE_ROLES}>
      <DashboardShell
        portalTitle="College / T&P Dashboard"
        portalSubtitle={`${collegeName} • T&P`}
        navItems={COLLEGE_NAV_ITEMS}
        sidebarFooter={sidebarFooter}
        searchPlaceholder="Search students, skills, or insights..."
        onSearchSubmit={handleSearch}
        notifications={notifications}
      >
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
