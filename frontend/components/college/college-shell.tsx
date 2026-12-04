"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  Mail,
  Scale,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import type { NavItem, ShellNotification } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { AppShell } from "@/components/v2/app-shell";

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
  { label: "Industry Intelligence", href: "/college/intelligence", icon: <Sparkles className="h-4 w-4" /> },
  { label: "Placement Forecast", href: "/college/predictions", icon: <TrendingUp className="h-4 w-4" /> },
  { label: "Mock Drives", href: "/college/mock-drives", icon: <ClipboardCheck className="h-4 w-4" /> },
  { label: "Company Outreach", href: "/college/outreach", icon: <Mail className="h-4 w-4" /> },
  { label: "Placement Drives", href: "/college/drives", icon: <Briefcase className="h-4 w-4" /> },
  { label: "Eligibility Rules", href: "/college/eligibility", icon: <Scale className="h-4 w-4" /> },
  { label: "Recruiter Access", href: "/college/recruiters", icon: <UserCheck className="h-4 w-4" /> },
  { label: "AI Approval Centre", href: "/college/ai-queue", icon: <Bot className="h-4 w-4" /> },
  { label: "Audit & Activity", href: "/college/audit", icon: <Activity className="h-4 w-4" /> },
];

/**
 * Shared Stage 4 College Dashboard shell using Design System v2 AppShell
 * with institutional RBAC and human-approval governance.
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
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <ProtectedRoute allowedRoles={COLLEGE_ROLES}>
      <AppShell
        role="college"
        orgName={collegeName}
        orgSubtitle="T&P Control Centre"
        userName={user?.full_name || "Placement Officer"}
        userRoleLabel={user?.roles?.[0] || "tpo"}
        promoTitle="AI Governance Active"
        promoDescription="All eligibility, risk, and training recommendations require officer approval."
        promoHref="/college/ai-queue"
        searchPlaceholder="Search students, skills, or insights..."
        aiInsightsHref="/college/ai-queue"
        notifications={notifications.map((n) => ({
          id: n.id,
          title: n.title,
          subtitle: n.detail,
          unread: true,
        }))}
        onSignOut={handleSignOut}
      >
        {children}
      </AppShell>
    </ProtectedRoute>
  );
}
