"use client";

import * as React from "react";
import {
  Award,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  LayoutDashboard,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewMode = "student" | "college";

const COMPANY_MATCHES = [
  { name: "Google", role: "SWE Intern", match: "98%", badge: "High" },
  { name: "Microsoft", role: "SDE I", match: "94%", badge: "High" },
  { name: "Amazon", role: "Backend SDE", match: "92%", badge: "Strong" },
];

const SKILL_PROGRESS = [
  { name: "TypeScript & React", pct: 92, color: "bg-blue-600" },
  { name: "SQL & PostgreSQL", pct: 84, color: "bg-emerald-500" },
  { name: "System Design", pct: 71, color: "bg-violet-500" },
];

const HEATMAP_ROWS = [
  { skill: "SQL", values: [78, 65, 58, 61] },
  { skill: "Python", values: [86, 79, 71, 68] },
  { skill: "Java", values: [81, 74, 69, 64] },
  { skill: "React", values: [76, 70, 62, 54] },
];

function heatColor(v: number): string {
  if (v >= 78) return "bg-emerald-100 text-emerald-900 border-emerald-200/80";
  if (v >= 65) return "bg-amber-100 text-amber-900 border-amber-200/80";
  return "bg-rose-100 text-rose-900 border-rose-200/80";
}

/**
 * Interactive layered SaaS product preview for the homepage hero,
 * showcasing both Student Readiness and College T&P Intelligence views.
 */
export function HeroDashboardPreview() {
  const [mode, setMode] = React.useState<PreviewMode>("student");

  return (
    <div className="relative mx-auto w-full max-w-[660px] lg:mx-0">
      {/* Subtle ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-blue-100/60 via-sky-50/50 to-violet-100/50 blur-2xl"
      />

      {/* Floating Top-Right Callout Pill */}
      <div className="mb-3 flex justify-end">
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-ink shadow-sm backdrop-blur">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-50 text-accent">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <span>
            <strong className="font-semibold text-ink">Smarter Decisions.</strong>{" "}
            <span className="text-ink-secondary">Better Placements.</span>
          </span>
        </div>
      </div>

      {/* Main Floating App Frame */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)]">
        {/* Window Top Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="ml-2 text-[11px] font-medium text-muted">
              app.agenticplacement.io
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Dashboard preview mode"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "student"}
              onClick={() => setMode("student")}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                mode === "student"
                  ? "bg-accent text-white shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Student View
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "college"}
              onClick={() => setMode("college")}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                mode === "college"
                  ? "bg-accent text-white shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              College T&P View
            </button>
          </div>
        </div>

        {/* Preview Body */}
        <div className="grid grid-cols-12 bg-[#F8FAFC]">
          {/* Mini Left Sidebar */}
          <aside className="hidden border-r border-slate-200/80 bg-white p-3 sm:col-span-3 sm:block">
            <div className="mb-3 flex items-center gap-1.5 px-1">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-accent text-[10px] font-bold text-white">
                P
              </span>
              <span className="truncate text-[11px] font-semibold text-ink">
                {mode === "student" ? "Student Portal" : "Tech University"}
              </span>
            </div>
            <div className="space-y-1 text-[11px]">
              {(mode === "student"
                ? [
                    { label: "Dashboard", active: true, Icon: LayoutDashboard },
                    { label: "Skills & Proof", active: false, Icon: Award },
                    { label: "Companies", active: false, Icon: Building2 },
                    { label: "Mock Drives", active: false, Icon: Briefcase },
                    { label: "AI Roadmap", active: false, Icon: Sparkles },
                  ]
                : [
                    { label: "Overview", active: true, Icon: LayoutDashboard },
                    { label: "Skill Matrix", active: false, Icon: BarChart3 },
                    { label: "Forecast", active: false, Icon: TrendingUp },
                    { label: "Drives", active: false, Icon: Briefcase },
                    { label: "AI Queue", active: false, Icon: Bot },
                  ]
              ).map(({ label, active, Icon }) => (
                <div
                  key={label}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1.5",
                    active ? "bg-blue-50 font-semibold text-accent" : "text-ink-secondary"
                  )}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{label}</span>
                </div>
              ))}
            </div>
          </aside>

          {/* Main Preview Canvas */}
          <div className="col-span-12 space-y-3 p-3.5 sm:col-span-9">
            {mode === "student" ? (
              <>
                {/* Student Row 1: Readiness + Skill Progress */}
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:col-span-7">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ink">
                        Placement Readiness
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Drive Eligible
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <svg viewBox="0 0 80 80" className="h-16 w-16 shrink-0">
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke="#E2E8F0"
                          strokeWidth="8"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="8"
                          strokeDasharray="201"
                          strokeDashoffset="26"
                          strokeLinecap="round"
                          transform="rotate(-90 40 40)"
                        />
                        <text
                          x="40"
                          y="44"
                          textAnchor="middle"
                          className="fill-slate-900 text-[15px] font-bold"
                        >
                          87%
                        </text>
                      </svg>
                      <div className="flex-1 space-y-1 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-ink-secondary">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            Skills Match
                          </span>
                          <span className="font-semibold tabular-nums text-emerald-700">95%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-ink-secondary">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            Profile Complete
                          </span>
                          <span className="font-semibold tabular-nums text-ink">96%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-ink-secondary">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            Mock Assessments
                          </span>
                          <span className="font-semibold tabular-nums text-ink">85%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:col-span-5">
                    <span className="mb-2 block text-[11px] font-semibold text-ink">
                      Verified Skill Progress
                    </span>
                    <div className="space-y-2">
                      {SKILL_PROGRESS.map((s) => (
                        <div key={s.name} className="space-y-1">
                          <div className="flex justify-between text-[10px]">
                            <span className="truncate font-medium text-ink-secondary">
                              {s.name}
                            </span>
                            <span className="font-semibold tabular-nums text-ink">{s.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={cn("h-full rounded-full", s.color)}
                              style={{ width: `${s.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Student Row 2: Company Matches + Industry Trend & AI Recommendation */}
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:col-span-6">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ink">
                        Top Company Matches
                      </span>
                      <span className="text-[10px] font-medium text-accent">Live Match</span>
                    </div>
                    <div className="space-y-1.5">
                      {COMPANY_MATCHES.map((c) => (
                        <div
                          key={c.name}
                          className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-[10px]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded bg-blue-100 font-bold text-accent">
                              {c.name[0]}
                            </span>
                            <div>
                              <p className="font-semibold text-ink">{c.name}</p>
                              <p className="text-[9px] text-muted">{c.role}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold tabular-nums text-ink">{c.match}</span>
                            <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                              {c.badge}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-2.5 sm:col-span-6">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-ink">
                          Skill Demand & Growth
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-600">+18%</span>
                      </div>
                      <svg viewBox="0 0 180 46" className="h-11 w-full">
                        <defs>
                          <linearGradient id="heroTrendFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 38 L30 33 L60 28 L90 24 L120 16 L150 12 L180 6 L180 46 L0 46 Z"
                          fill="url(#heroTrendFill)"
                        />
                        <path
                          d="M0 38 L30 33 L60 28 L90 24 L120 16 L150 12 L180 6"
                          fill="none"
                          stroke="#2563EB"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    <div className="rounded-xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 to-blue-50/70 p-2.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-800">
                        <Sparkles className="h-3 w-3 text-violet-600" />
                        AI Learning Recommendation
                      </div>
                      <p className="mt-1 text-[10px] leading-relaxed text-ink-secondary">
                        Complete <strong className="text-ink">Docker & Redis Caching</strong> lab
                        to unlock 4 additional Tier-1 drives.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* College Row 1: 4 Mini KPIs */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Enrolled", value: "2,450", delta: "+8% YoY" },
                    { label: "Placed", value: "68.4%", delta: "+12% YoY" },
                    { label: "Verified", value: "74%", delta: "+6% YoY" },
                    { label: "Offers", value: "1,125", delta: "+15% YoY" },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm"
                    >
                      <p className="text-[10px] text-muted">{kpi.label}</p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-ink">{kpi.value}</p>
                      <p className="text-[9px] font-medium text-emerald-700">{kpi.delta}</p>
                    </div>
                  ))}
                </div>

                {/* College Row 2: Cohort Skill Heatmap + AI Forecast */}
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:col-span-7">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ink">
                        Cohort Skill Heatmap
                      </span>
                      <span className="text-[10px] text-muted">CSE / IT / ECE / Mech</span>
                    </div>
                    <div className="space-y-1.5 text-[10px]">
                      {HEATMAP_ROWS.map((row) => (
                        <div key={row.skill} className="grid grid-cols-5 items-center gap-1">
                          <span className="font-medium text-ink-secondary">{row.skill}</span>
                          {row.values.map((v, idx) => (
                            <span
                              key={`${row.skill}-${idx}`}
                              className={cn(
                                "rounded border py-0.5 text-center font-semibold tabular-nums",
                                heatColor(v)
                              )}
                            >
                              {v}%
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-2.5 sm:col-span-5">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
                      <span className="text-[11px] font-semibold text-ink">
                        Placement Forecast
                      </span>
                      <p className="mt-1 text-lg font-bold tabular-nums text-accent">
                        68% <span className="text-[10px] font-normal text-muted">±6% conf.</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-secondary">
                        45 students flagged for early intervention
                      </p>
                    </div>
                    <div className="rounded-xl border border-violet-200/80 bg-violet-50/80 p-2.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-800">
                        <Sparkles className="h-3 w-3 text-violet-600" />
                        AI Approval Queue
                      </div>
                      <p className="mt-1 text-[10px] text-ink-secondary">
                        Docker bootcamp recommended for CSE & IT batches.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
