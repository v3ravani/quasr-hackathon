"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
}

interface DashboardShellProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

/**
 * Shared responsive dashboard shell with workspace context, role-aware topbar,
 * mobile drawer, and FastAPI session logout.
 */
export function DashboardShell({
  portalTitle,
  portalSubtitle,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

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
            "fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-border bg-surface lg:static lg:min-h-screen",
            mobileOpen ? "flex" : "hidden lg:flex"
          )}
        >
          <div className="flex h-14 items-center gap-2 border-b border-border px-5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-xs font-semibold text-white">
              P
            </span>
            <Link href="/" className="text-sm font-semibold tracking-tight text-ink">
              Placement Intel
            </Link>
          </div>

          <div className="border-b border-border px-4 py-3">
            <div className="rounded-md border border-border bg-background px-3 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Workspace
              </p>
              <p className="text-xs font-semibold text-ink">{portalSubtitle}</p>
            </div>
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
                    "block rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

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
          <div className="hidden h-14 items-center justify-between border-b border-border bg-surface px-6 lg:flex">
            <span className="text-sm font-medium text-ink">{portalTitle}</span>
            <div className="flex items-center gap-3 text-xs">
              {user ? (
                <>
                  <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1">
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
          </div>
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
