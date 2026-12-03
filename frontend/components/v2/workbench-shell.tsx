"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut } from "lucide-react";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { V2Button, V2Select } from "@/components/v2/primitives";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

export const COMPANY_ROLES = [
  "company_admin",
  "recruitment_manager",
  "recruiter",
  "hiring_manager",
  "interviewer",
  "company_viewer",
];

export interface WorkbenchJobOption {
  id: string;
  title: string;
  status: string;
}

export interface CompanyNotificationItem {
  id: string;
  title: string;
  detail: string;
  is_read: boolean;
}

/**
 * Job-first Company Workbench Shell implementing Design System v2 ("Proof weight").
 */
export function WorkbenchShell({
  jobs = [],
  selectedJobId,
  onSelectJob,
  notifications = [],
  onMarkNotificationsRead,
  children,
}: {
  jobs?: WorkbenchJobOption[];
  selectedJobId?: string;
  onSelectJob?: (jobId: string) => void;
  notifications?: CompanyNotificationItem[];
  onMarkNotificationsRead?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [companyMenuOpen, setCompanyMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const jobTabs = [
    { label: "Overview", href: "/company" },
    {
      label: "Discover",
      href: selectedJobId ? `/company/discover?jobId=${encodeURIComponent(selectedJobId)}` : "/company/discover",
      match: "/company/discover",
    },
    {
      label: "Shortlists",
      href: selectedJobId ? `/company/shortlists?jobId=${encodeURIComponent(selectedJobId)}` : "/company/shortlists",
      match: "/company/shortlists",
    },
    {
      label: "Job details",
      href: selectedJobId ? `/company/jobs?jobId=${encodeURIComponent(selectedJobId)}` : "/company/jobs",
      match: "/company/jobs",
    },
  ];

  const companyAreaLinks = [
    { label: "Today", href: "/company" },
    { label: "All jobs", href: "/company/jobs" },
    { label: "Colleges", href: "/company/colleges" },
    { label: "Team", href: "/company/team" },
    { label: "Activity", href: "/company/activity" },
    { label: "Settings", href: "/company/settings" },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <ProtectedRoute allowedRoles={COMPANY_ROLES}>
      <div className="v2-surface min-h-[100dvh]">
        {/* Top Workbench Bar */}
        <header className="sticky top-0 z-30 border-b border-v2-border bg-v2-sheet">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/company" className="text-sm font-semibold tracking-tight text-v2-ink">
                Agentic Placement
              </Link>

              <div className="flex items-center gap-2">
                <span className="text-xs text-v2-fog">Working on:</span>
                {jobs.length > 0 && onSelectJob ? (
                  <V2Select
                    aria-label="Active job context"
                    value={selectedJobId || jobs[0]?.id || ""}
                    onChange={(e) => onSelectJob(e.target.value)}
                    className="min-h-[36px] w-auto min-w-[210px] py-1 text-xs font-medium"
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} ({j.status})
                      </option>
                    ))}
                  </V2Select>
                ) : (
                  <Link
                    href="/company/jobs"
                    className="rounded-md border border-v2-border bg-v2-chalk px-2.5 py-1 text-xs font-medium text-v2-ink-secondary hover:border-v2-border-strong"
                  >
                    No active job — create one
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Company Area Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={companyMenuOpen}
                  onClick={() => setCompanyMenuOpen((p) => !p)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-v2-border bg-v2-sheet px-3 text-xs font-medium text-v2-ink hover:border-v2-border-strong"
                >
                  Company area
                  <ChevronDown className="h-3.5 w-3.5 text-v2-fog" />
                </button>
                {companyMenuOpen ? (
                  <div className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-v2-border bg-v2-sheet p-1.5 shadow-lg">
                    {companyAreaLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setCompanyMenuOpen(false)}
                        className={cn(
                          "block rounded-md px-3 py-2 text-xs font-medium transition-colors",
                          pathname === item.href
                            ? "bg-v2-viridian-tint text-v2-viridian"
                            : "text-v2-ink-secondary hover:bg-v2-chalk hover:text-v2-ink"
                        )}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Company notifications"
                  onClick={() => setNotifOpen((p) => !p)}
                  className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-v2-border bg-v2-sheet text-v2-ink-secondary hover:border-v2-border-strong hover:text-v2-ink"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-v2-stamp px-1 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <div className="absolute right-0 z-40 mt-1.5 w-80 rounded-xl border border-v2-border bg-v2-sheet p-3 shadow-lg">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-v2-ink">Notifications</span>
                      {onMarkNotificationsRead && unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={onMarkNotificationsRead}
                          className="text-[11px] font-medium text-v2-viridian hover:underline"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-3 text-center text-xs text-v2-fog">No notifications yet.</p>
                    ) : (
                      <ul className="max-h-60 space-y-1.5 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className="rounded-[2px] border border-v2-border bg-v2-chalk px-2.5 py-2 text-xs"
                          >
                            <p className="font-medium text-v2-ink">{n.title}</p>
                            <p className="text-[11px] text-v2-ink-secondary">{n.detail}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>

              {user ? (
                <V2Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </V2Button>
              ) : null}
            </div>
          </div>

          {/* Job Tabs Bar */}
          <nav
            aria-label="Job workspace tabs"
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto border-t border-v2-border px-4 sm:px-6"
          >
            {jobTabs.map((tab) => {
              const isActive = tab.match
                ? pathname.startsWith(tab.match)
                : pathname === tab.href;
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={cn(
                    "whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-medium transition-colors",
                    isActive
                      ? "border-v2-viridian text-v2-ink"
                      : "border-transparent text-v2-ink-secondary hover:text-v2-ink"
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </ProtectedRoute>
  );
}
