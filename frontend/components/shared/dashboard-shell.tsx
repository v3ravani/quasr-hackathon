"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, GraduationCap, LogOut, Menu, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

export interface ShellNotification {
  id: string;
  title: string;
  detail: string;
  timestamp?: string | null;
}

interface DashboardShellProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  sidebarFooter?: React.ReactNode;
  searchPlaceholder?: string;
  onSearchSubmit?: (query: string) => void;
  notifications?: ShellNotification[];
  children: React.ReactNode;
}

/**
 * Shared responsive dashboard shell with icon navigation, search bar,
 * real notifications popover, mobile drawer, and FastAPI session logout.
 */
export function DashboardShell({
  portalTitle,
  portalSubtitle,
  navItems,
  sidebarFooter,
  searchPlaceholder,
  onSearchSubmit,
  notifications = [],
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q && onSearchSubmit) {
      onSearchSubmit(q);
    }
  };

  const initials = (user?.full_name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-[100dvh] bg-background text-ink">
      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md lg:hidden">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white shadow-sm">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span>{portalTitle}</span>
        </Link>
        <button
          type="button"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-ink transition-colors hover:bg-slate-50"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-20 bg-slate-900/20 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200/80 bg-surface lg:sticky lg:top-0 lg:h-[100dvh]",
            mobileOpen ? "flex shadow-xl lg:shadow-none" : "hidden lg:flex"
          )}
        >
          <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200/70 px-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-4 w-4" />
            </span>
            <Link href="/" className="text-sm font-semibold leading-tight tracking-tight text-ink">
              Agentic Placement
              <span className="block text-[11px] font-normal text-muted">{portalSubtitle}</span>
            </Link>
          </div>

          <nav
            aria-label={`${portalTitle} navigation`}
            className="flex-1 space-y-0.5 overflow-y-auto p-3"
          >
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "group relative flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all duration-150",
                    active
                      ? "bg-blue-50/90 font-semibold text-accent shadow-[inset_0_0_0_1px_rgba(37,99,235,0.12)]"
                      : "text-ink-secondary hover:bg-slate-100/80 hover:text-ink"
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-accent"
                    />
                  ) : null}
                  {item.icon ? (
                    <span
                      className={cn(
                        "shrink-0 transition-colors",
                        active ? "text-accent" : "text-muted group-hover:text-ink-secondary"
                      )}
                    >
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {sidebarFooter ? <div className="p-3">{sidebarFooter}</div> : null}

          {user ? (
            <div className="border-t border-border p-3 lg:hidden">
              <Button variant="secondary" size="sm" className="w-full" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          ) : null}
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 hidden h-14 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-6 backdrop-blur-md lg:flex">
            {onSearchSubmit ? (
              <form onSubmit={handleSearch} className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder || "Search companies, skills, or opportunities..."}
                  aria-label="Search workspace"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-ink placeholder:text-muted transition-colors focus:border-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/15"
                />
              </form>
            ) : (
              <span className="text-sm font-medium text-ink">{portalTitle}</span>
            )}

            <div className="flex items-center gap-3 text-xs">
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-ink-secondary shadow-sm transition-colors hover:bg-slate-50 hover:text-ink"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                      {notifications.length}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-border bg-surface p-3 shadow-lg">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">Recent Activity</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-muted hover:text-ink"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted">
                        No recent notifications yet.
                      </p>
                    ) : (
                      <ul className="max-h-64 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className="rounded-lg border border-border bg-background px-2.5 py-2"
                          >
                            <p className="text-xs font-medium text-ink">{n.title}</p>
                            <p className="text-[11px] text-muted">{n.detail}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>

              {user ? (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
                      {initials}
                    </span>
                    <span className="font-medium text-ink">{user.full_name}</span>
                    <Badge variant="info">{user.roles[0] ?? "unassigned"}</Badge>
                  </div>
                  <Button variant="secondary" size="sm" onClick={handleLogout}>
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <Link href="/login" className="font-medium text-accent hover:underline">
                  Sign In
                </Link>
              )}
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
