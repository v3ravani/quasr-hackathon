"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  FileBarChart2,
  GitBranch,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  Lock,
  LogOut,
  Mail,
  Menu as MenuIcon,
  Rocket,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { getEnabledNavItems, type DashboardRole, type NavItemConfig } from "./nav-config";
import { Avatar } from "./data-display";

function renderNavIcon(icon: NavItemConfig["icon"]) {
  const cls = "h-[18px] w-[18px] shrink-0";
  switch (icon) {
    case "overview":
      return <Home className={cls} />;
    case "discover":
      return <Search className={cls} />;
    case "shortlists":
      return <Bookmark className={cls} />;
    case "jobs":
      return <Briefcase className={cls} />;
    case "campaigns":
      return <Send className={cls} />;
    case "drives":
      return <GraduationCap className={cls} />;
    case "assessments":
      return <ClipboardCheck className={cls} />;
    case "pipeline":
      return <GitBranch className={cls} />;
    case "offers":
      return <Award className={cls} />;
    case "analytics":
      return <BarChart3 className={cls} />;
    case "insights":
      return <Sparkles className={cls} />;
    case "colleges":
      return <Building2 className={cls} />;
    case "profile":
      return <ShieldCheck className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    case "students":
      return <Users className={cls} />;
    case "skills":
      return <Layers className={cls} />;
    case "mock_drives":
      return <Calendar className={cls} />;
    case "eligibility":
      return <CheckSquare className={cls} />;
    case "predictions":
      return <TrendingUp className={cls} />;
    case "approvals":
      return <UserCheck className={cls} />;
    case "outreach":
      return <Mail className={cls} />;
    case "reports":
      return <FileBarChart2 className={cls} />;
    case "audit":
      return <Activity className={cls} />;
    case "learning":
      return <BookOpen className={cls} />;
    case "privacy":
      return <Lock className={cls} />;
  }
}

export interface CommandSearchItem {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  subtitle?: string;
  unread?: boolean;
}

export interface AppShellProps {
  role: DashboardRole;
  orgName: string;
  orgSubtitle: string;
  userName: string;
  userRoleLabel: string;
  promoTitle: string;
  promoDescription: string;
  promoHref?: string;
  searchPlaceholder?: string;
  searchItems?: CommandSearchItem[];
  filterOptions?: Array<{ value: string; label: string }>;
  selectedFilter?: string;
  onFilterChange?: (val: string) => void;
  aiInsightsHref?: string;
  aiInsightsCount?: number;
  notifications?: NotificationItem[];
  onSignOut?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  role,
  orgName,
  orgSubtitle,
  userName,
  userRoleLabel,
  promoTitle,
  promoDescription,
  promoHref,
  searchPlaceholder = "Search by skills, roles, or records...",
  searchItems = [],
  filterOptions,
  selectedFilter,
  onFilterChange,
  aiInsightsHref,
  aiInsightsCount = 0,
  notifications = [],
  onSignOut,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = getEnabledNavItems(role);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread !== false).length;

  const filteredSearch = commandQuery.trim()
    ? [
        ...searchItems.filter(
          (item) =>
            item.label.toLowerCase().includes(commandQuery.toLowerCase()) ||
            (item.subtitle || "").toLowerCase().includes(commandQuery.toLowerCase())
        ),
        ...navItems
          .filter((n) =>
            n.label.toLowerCase().includes(commandQuery.toLowerCase())
          )
          .map((n) => ({
            id: `nav-${n.key}`,
            label: n.label,
            subtitle: "Navigation",
            href: n.href,
          })),
      ]
    : navItems.slice(0, 6).map((n) => ({
        id: `nav-${n.key}`,
        label: n.label,
        subtitle: "Workspace page",
        href: n.href,
      }));

  const isNavActive = (item: NavItemConfig) => {
    if (item.href === `/${role}`) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const sidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[var(--v2-surface)] px-3.5 py-4">
      <div>
        {/* Brand */}
        <Link
          href={`/${role}`}
          className="flex items-center gap-2.5 px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] rounded-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--v2-primary)] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          {!compact ? (
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-[var(--v2-text)]">
                Agentic Placement
              </span>
              <span className="block text-[11px] font-semibold text-[var(--v2-primary)]">
                Intelligence
              </span>
            </span>
          ) : null}
        </Link>

        {/* OrgSwitcher */}
        {!compact ? (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--v2-text)] text-xs font-bold text-white">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[var(--v2-text)]">
                  {orgName}
                </p>
                <p className="truncate text-[11px] text-[var(--v2-muted)]">
                  {orgSubtitle}
                </p>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--v2-muted)]" aria-hidden="true" />
          </div>
        ) : null}

        {/* Vertical Nav */}
        <nav className="mt-4 space-y-1" aria-label={`${role} navigation`}>
          {navItems.map((item) => {
            const active = isNavActive(item);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={compact ? item.label : undefined}
                className={`relative flex min-h-[40px] items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] ${
                  active
                    ? "bg-[var(--v2-primary-soft)] font-semibold text-[var(--v2-primary)]"
                    : "text-[var(--v2-muted)] hover:bg-[var(--v2-bg)] hover:text-[var(--v2-text)]"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-[var(--v2-primary)]"
                  />
                ) : null}
                {renderNavIcon(item.icon)}
                {!compact ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom real-status gradient card */}
      {!compact ? (
        <div className="mt-6 rounded-[14px] bg-gradient-to-br from-[#16389E] via-[#1D4ED8] to-[#22B8CF] p-4 text-white shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold leading-snug">{promoTitle}</p>
            <Rocket className="h-5 w-5 shrink-0 text-white/90" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-white/90">
            {promoDescription}
          </p>
          {promoHref ? (
            <Link
              href={promoHref}
              className="mt-2.5 inline-block text-[11px] font-semibold text-white underline underline-offset-2"
            >
              View details
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="v2-surface flex min-h-[100dvh] bg-[var(--v2-bg)] text-[var(--v2-text)]">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden w-[260px] shrink-0 border-r border-[var(--v2-line)] bg-[var(--v2-surface)] xl:block">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">
          {sidebarContent(false)}
        </div>
      </aside>

      {/* Tablet Icon Sidebar */}
      <aside className="hidden w-[72px] shrink-0 border-r border-[var(--v2-line)] bg-[var(--v2-surface)] md:block xl:hidden">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">
          {sidebarContent(true)}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[272px] border-r border-[var(--v2-line)] bg-[var(--v2-surface)] overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--v2-muted)]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent(false)}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--v2-line)] bg-[var(--v2-surface)]/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--v2-line)] text-[var(--v2-text)] md:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-10 w-full max-w-md items-center justify-between gap-2 rounded-full border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] px-4 text-left text-xs text-[var(--v2-muted)] transition-colors hover:border-[var(--v2-line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{searchPlaceholder}</span>
              </span>
              <kbd className="hidden shrink-0 rounded-md border border-[var(--v2-line)] bg-[var(--v2-surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[var(--v2-muted)] sm:inline-block">
                ⌘ K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {filterOptions && filterOptions.length > 0 ? (
              <select
                aria-label="Filter scope"
                value={selectedFilter ?? filterOptions[0]?.value}
                onChange={(e) => onFilterChange?.(e.target.value)}
                className="hidden h-9 rounded-full border border-[var(--v2-line)] bg-[var(--v2-surface)] px-3.5 text-xs font-medium text-[var(--v2-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] sm:block"
              >
                {filterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : null}

            {aiInsightsHref ? (
              <Link
                href={aiInsightsHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--v2-indigo-soft)] px-3.5 text-xs font-semibold text-[var(--v2-indigo)] transition-colors hover:bg-[#E2DAFC]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">AI Insights</span>
                {aiInsightsCount > 0 ? (
                  <span className="v2-tabular rounded-full bg-[var(--v2-indigo)] px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {aiInsightsCount}
                  </span>
                ) : null}
              </Link>
            ) : null}

            {/* Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-text)] hover:border-[var(--v2-line-strong)]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="v2-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--v2-red)] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 z-40 mt-2 w-80 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-3.5 shadow-[var(--v2-shadow-overlay)]">
                  <p className="text-xs font-bold text-[var(--v2-text)]">
                    Notifications
                  </p>
                  {notifications.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--v2-muted)]">
                      No recent notifications.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {notifications.slice(0, 8).map((n) => (
                        <li
                          key={n.id}
                          className="rounded-[10px] bg-[var(--v2-surface-subtle)] p-2.5 text-xs"
                        >
                          <p className="font-semibold text-[var(--v2-text)]">
                            {n.title}
                          </p>
                          {n.subtitle ? (
                            <p className="mt-0.5 text-[11px] text-[var(--v2-muted)]">
                              {n.subtitle}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>

            {/* Help */}
            <Link
              href={`/${role}`}
              aria-label="Help and documentation"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-muted)] hover:text-[var(--v2-text)] sm:flex"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            {/* User Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-[var(--v2-bg)]"
              >
                <Avatar name={userName} size="sm" />
                <span className="hidden text-left leading-tight lg:block">
                  <span className="block text-xs font-bold text-[var(--v2-text)]">
                    {userName}
                  </span>
                  <span className="block text-[11px] text-[var(--v2-muted)]">
                    {userRoleLabel}
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--v2-muted)]" aria-hidden="true" />
              </button>

              {userMenuOpen ? (
                <div className="absolute right-0 z-40 mt-2 w-48 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-1.5 shadow-[var(--v2-shadow-overlay)]">
                  <div className="border-b border-[var(--v2-line)] px-3 py-2">
                    <p className="truncate text-xs font-bold text-[var(--v2-text)]">
                      {userName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--v2-muted)]">
                      {userRoleLabel}
                    </p>
                  </div>
                  {onSignOut ? (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSignOut();
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-xs font-semibold text-[var(--v2-red)] hover:bg-[var(--v2-red-soft)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>

      {/* Command Palette (Cmd+K) */}
      {commandOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Command search"
        >
          <div className="w-full max-w-lg rounded-[16px] border border-[var(--v2-line)] bg-[var(--v2-surface)] shadow-[var(--v2-shadow-overlay)]">
            <div className="flex items-center gap-2.5 border-b border-[var(--v2-line)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--v2-muted)]" />
              <input
                autoFocus
                type="text"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-sm text-[var(--v2-text)] outline-none placeholder:text-[var(--v2-muted)]"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-md border border-[var(--v2-line)] px-2 py-0.5 text-[11px] font-medium text-[var(--v2-muted)]"
              >
                Esc
              </button>
            </div>
            <ul className="max-h-72 overflow-y-auto p-2">
              {filteredSearch.length === 0 ? (
                <li className="px-3 py-6 text-center text-xs text-[var(--v2-muted)]">
                  No matching items in your scope.
                </li>
              ) : (
                filteredSearch.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandQuery("");
                        router.push(item.href);
                      }}
                      className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-xs hover:bg-[var(--v2-primary-soft)]"
                    >
                      <span className="font-semibold text-[var(--v2-text)]">
                        {item.label}
                      </span>
                      {item.subtitle ? (
                        <span className="text-[11px] text-[var(--v2-muted)]">
                          {item.subtitle}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
