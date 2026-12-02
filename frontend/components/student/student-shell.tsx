"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileText,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Trophy,
  User,
} from "lucide-react";
import {
  DashboardShell,
  type NavItem,
  type ShellNotification,
} from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/student", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Profile", href: "/student/profile", icon: <User className="h-4 w-4" /> },
  { label: "Skills & Evidence", href: "/student/skills", icon: <Award className="h-4 w-4" /> },
  {
    label: "Platform Integrations",
    href: "/student/integrations",
    icon: <GitBranch className="h-4 w-4" />,
  },
  { label: "Resume Builder", href: "/student/resume", icon: <FileText className="h-4 w-4" /> },
  { label: "Target Companies", href: "/student/companies", icon: <Building2 className="h-4 w-4" /> },
  { label: "Mock Drives", href: "/student/mock-drives", icon: <ClipboardCheck className="h-4 w-4" /> },
  { label: "Learning Path", href: "/student/learning", icon: <BookOpen className="h-4 w-4" /> },
  {
    label: "My Drives & Eligibility",
    href: "/student/drives",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    label: "Privacy & Consent",
    href: "/student/privacy",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

/**
 * Shared Stage 3 Student Dashboard wrapper enforcing `student` role guard,
 * 10-item icon navigation, global search, and roadmap sidebar footer.
 */
export function StudentShell({
  children,
  notifications = [],
  readinessScore,
}: {
  children: React.ReactNode;
  notifications?: ShellNotification[];
  readinessScore?: number;
}) {
  const router = useRouter();

  const handleSearch = (query: string) => {
    router.push(`/student/companies?q=${encodeURIComponent(query)}`);
  };

  const sidebarFooter = (
    <div className="space-y-3">
      <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/70 p-3.5 text-center">
        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Trophy className="h-4 w-4" />
        </div>
        <p className="text-xs font-semibold text-ink">
          {readinessScore !== undefined && readinessScore >= 70
            ? "Placement Ready!"
            : "Build Readiness!"}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-secondary">
          Keep closing skill gaps to unlock more drives.
        </p>
        <Link
          href="/student/learning"
          className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-accent px-3 text-xs font-medium text-white shadow-sm hover:bg-accent-hover"
        >
          View Roadmap <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <Link
        href="/student/privacy"
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-ink-secondary hover:bg-subtle hover:text-ink"
      >
        <HelpCircle className="h-4 w-4 text-muted" />
        <span>Need Help? Privacy & Support</span>
      </Link>
    </div>
  );

  return (
    <ProtectedRoute allowedRoles={["student"]}>
      <DashboardShell
        portalTitle="Student Dashboard"
        portalSubtitle="Student Workspace"
        navItems={STUDENT_NAV_ITEMS}
        sidebarFooter={sidebarFooter}
        searchPlaceholder="Search companies, skills, or opportunities..."
        onSearchSubmit={handleSearch}
        notifications={notifications}
      >
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
