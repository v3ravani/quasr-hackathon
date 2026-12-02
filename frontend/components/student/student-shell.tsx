"use client";

import * as React from "react";
import { DashboardShell, type NavItem } from "@/components/shared/dashboard-shell";
import { ProtectedRoute } from "@/components/shared/protected-route";

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/student" },
  { label: "My Profile", href: "/student/profile" },
  { label: "Skills & Evidence", href: "/student/skills" },
  { label: "Platform Integrations", href: "/student/integrations" },
  { label: "Resume Builder", href: "/student/resume" },
  { label: "Target Companies", href: "/student/companies" },
  { label: "Mock Drives", href: "/student/mock-drives" },
  { label: "Learning Path", href: "/student/learning" },
  { label: "My Drives & Eligibility", href: "/student/drives" },
  { label: "Privacy & Consent", href: "/student/privacy" },
];

/**
 * Shared Stage 3 Student Dashboard wrapper enforcing `student` role guard
 * and consistent 10-item navigation across all student modules.
 */
export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={["student"]}>
      <DashboardShell
        portalTitle="Student Dashboard"
        portalSubtitle="Student Workspace"
        navItems={STUDENT_NAV_ITEMS}
      >
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
