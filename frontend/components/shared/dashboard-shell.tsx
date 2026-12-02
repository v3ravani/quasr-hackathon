"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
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
 * Shared responsive dashboard shell with role-aware header and FastAPI logout.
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
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-md border border-border p-1.5 text-ink hover:bg-background"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 w-60 border-r border-border bg-surface lg:static lg:block",
            mobileOpen ? "block" : "hidden"
          )}
        >
          <div className="flex h-14 items-center border-b border-border px-5">
            <Link href="/" className="text-sm font-semibold text-ink">
              Placement Intelligence
            </Link>
          </div>
          <div className="border-b border-border px-5 py-3">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {portalSubtitle}
            </p>
          </div>
          <nav aria-label={`${portalTitle} navigation`} className="space-y-1 p-3">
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
                      : "text-ink hover:bg-background"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="hidden h-14 items-center justify-between border-b border-border bg-surface px-6 lg:flex">
            <span className="text-sm font-medium text-ink">{portalTitle}</span>
            <div className="flex items-center gap-4 text-xs text-muted">
              {user ? (
                <>
                  <span className="text-ink">
                    {user.full_name} ({user.roles.join(", ") || "unassigned"})
                  </span>
                  <Button variant="secondary" size="sm" onClick={handleLogout}>
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <Link href="/login" className="hover:text-ink">
                  Sign In
                </Link>
              )}
            </div>
          </div>
          <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
