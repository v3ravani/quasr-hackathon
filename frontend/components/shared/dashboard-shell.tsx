"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Search, X } from "lucide-react";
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
    <div className="min-h-screen bg-background text-ink">
      {/* Mobile Header */}
      <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        <Link href="/" className="text-sm font-semibold text-ink">
          {portalTitle}
        </Link>
        <button
          type="button"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-md border border-border p-1.5 text-ink hover:bg-subtle"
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
            "fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-border bg-surface lg:static lg:min-h-screen",
            mobileOpen ? "flex" : "hidden lg:flex"
          )}
        >
          <div className="flex h-14 items-center gap-2.5 border-b border-border px-5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-xs font-bold text-white shadow-sm">
              P
            </span>
            <Link href="/" className="text-sm font-semibold leading-tight tracking-tight text-ink">
              Agentic Placement
              <span className="block text-[11px] font-normal text-muted">{portalSubtitle}</span>
            </Link>
          </div>

          <nav
            aria-label={`${portalTitle} navigation`}
            className="flex-1 space-y-1 overflow-y-auto p-3"
          >
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-accent-soft font-semibold text-accent"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  )}
                >
                  {item.icon ? (
                    <span className={cn("shrink-0", active ? "text-accent" : "text-muted")}>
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
          <header className="hidden h-14 items-center justify-between gap-4 border-b border-border bg-surface px-6 lg:flex">
            {onSearchSubmit ? (
              <form onSubmit={handleSearch} className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder || "Search companies, skills, or opportunities..."}
                  aria-label="Search workspace"
                  className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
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
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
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
