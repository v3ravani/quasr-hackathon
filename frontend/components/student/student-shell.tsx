"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileText,
  GitBranch,
  LayoutDashboard,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import type { NavItem, ShellNotification } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { AppShell } from "@/components/v2/app-shell";

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/student", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Profile", href: "/student/profile", icon: <User className="h-4 w-4" /> },
  { label: "Skills & Evidence", href: "/student/skills", icon: <Award className="h-4 w-4" /> },
  { label: "Platform Integrations", href: "/student/integrations", icon: <GitBranch className="h-4 w-4" /> },
  { label: "Resume Builder", href: "/student/resume", icon: <FileText className="h-4 w-4" /> },
  { label: "Target Companies", href: "/student/companies", icon: <Building2 className="h-4 w-4" /> },
  { label: "Mock Drives", href: "/student/mock-drives", icon: <ClipboardCheck className="h-4 w-4" /> },
  { label: "Learning Path", href: "/student/learning", icon: <BookOpen className="h-4 w-4" /> },
  { label: "My Drives & Eligibility", href: "/student/drives", icon: <Briefcase className="h-4 w-4" /> },
  { label: "Privacy & Consent", href: "/student/privacy", icon: <ShieldCheck className="h-4 w-4" /> },
];

/**
 * Shared Stage 3 Student Dashboard wrapper using Design System v2 AppShell.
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
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <ProtectedRoute allowedRoles={["student"]}>
      <AppShell
        role="student"
        orgName="Student Workspace"
        orgSubtitle="Evidence Portfolio"
        userName={user?.full_name || "Student"}
        userRoleLabel="Student"
        promoTitle={
          readinessScore !== undefined && readinessScore >= 70
            ? "Placement Ready!"
            : "Build Readiness"
        }
        promoDescription="Verify skills with evidence and complete mock drives to unlock eligible campus drives."
        promoHref="/student/learning"
        searchPlaceholder="Search companies, skills, or drives..."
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
