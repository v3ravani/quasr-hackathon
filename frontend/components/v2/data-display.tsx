"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ArrowDownRight, Sparkles } from "lucide-react";
import type { SkillProofState } from "./skill-chip";

export function Avatar({
  name,
  photoUrl,
  size = "md",
  className = "",
}: {
  name: string;
  photoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const sizeCls =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-12 w-12 text-base"
        : "h-10 w-10 text-sm";

  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        className={`${sizeCls} rounded-full object-cover border border-[var(--v2-line)] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${sizeCls} inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--v2-primary-soft)] font-semibold text-[var(--v2-primary)] ${className}`}
    >
      {initials || "?"}
    </span>
  );
}

export type PillTone =
  | "neutral"
  | "blue"
  | "green"
  | "indigo"
  | "orange"
  | "cyan"
  | "red";

const PILL_CLASSES: Record<PillTone, string> = {
  neutral: "bg-[#F1F4F9] text-[var(--v2-muted)] border border-[var(--v2-line)]",
  blue: "bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] border border-[#C7DAFC]",
  green: "bg-[var(--v2-green-soft)] text-[#0E6B46] border border-[#BBE7D4]",
  indigo: "bg-[var(--v2-indigo-soft)] text-[var(--v2-indigo)] border border-[#D4C8FA]",
  orange: "bg-[var(--v2-orange-soft)] text-[#9E4F08] border border-[#FAD6AC]",
  cyan: "bg-[var(--v2-cyan-soft)] text-[#0E6B7D] border border-[#B8EAF2]",
  red: "bg-[var(--v2-red-soft)] text-[#B92B30] border border-[#F5B7B9]",
};

export function StatusPill({
  label,
  tone = "neutral",
  className = "",
}: {
  label: string;
  tone?: PillTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL_CLASSES[tone]} ${className}`}
    >
      {label}
    </span>
  );
}

export function Tag({
  label,
  rule,
  tone = "green",
}: {
  label: string;
  rule: string;
  tone?: PillTone;
}) {
  const [showRule, setShowRule] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShowRule(true)}
      onMouseLeave={() => setShowRule(false)}
    >
      <button
        type="button"
        onFocus={() => setShowRule(true)}
        onBlur={() => setShowRule(false)}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] ${PILL_CLASSES[tone]}`}
        title={rule}
      >
        {label}
      </button>
      {showRule && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-40 mb-1.5 w-52 rounded-[10px] bg-[var(--v2-text)] p-2 text-[11px] text-white shadow-[var(--v2-shadow-overlay)]"
        >
          <span className="block font-semibold">Rule criteria</span>
          <span className="mt-0.5 block text-slate-200">{rule}</span>
        </span>
      )}
    </span>
  );
}

export function SuggestedBadge({ label = "Suggested" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--v2-indigo-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--v2-indigo)]">
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function Sparkline({
  points,
  color = "#1D4ED8",
  className = "",
}: {
  points?: number[];
  color?: string;
  className?: string;
}) {
  // Rule: Sparklines need at least 4 data points, otherwise hidden.
  if (!points || points.length < 4) {
    return null;
  }

  const width = 92;
  const height = 34;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;

  const coords = points.map((p, idx) => {
    const x = (idx / (points.length - 1)) * (width - 4) + 2;
    const y = height - 4 - ((p - min) / span) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPath = `M 2,${height} L ${coords.join(" L ")} L ${width - 2},${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={areaPath} fill={color} fillOpacity={0.12} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(" ")}
      />
    </svg>
  );
}

export type StatHue = "blue" | "green" | "indigo" | "orange";

const HUE_STYLES: Record<
  StatHue,
  { circleBg: string; iconColor: string; stroke: string }
> = {
  blue: {
    circleBg: "bg-[var(--v2-primary-soft)]",
    iconColor: "text-[var(--v2-primary)]",
    stroke: "#1D4ED8",
  },
  green: {
    circleBg: "bg-[var(--v2-green-soft)]",
    iconColor: "text-[var(--v2-green)]",
    stroke: "#16A36B",
  },
  indigo: {
    circleBg: "bg-[var(--v2-indigo-soft)]",
    iconColor: "text-[var(--v2-indigo)]",
    stroke: "#6D4AE0",
  },
  orange: {
    circleBg: "bg-[var(--v2-orange-soft)]",
    iconColor: "text-[var(--v2-orange)]",
    stroke: "#F08A24",
  },
};

export interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  definition: string;
  hue?: StatHue;
  deltaPct?: number | null;
  deltaCaption?: string;
  sparkline?: number[];
  loading?: boolean;
}

export function StatCard({
  icon,
  label,
  value,
  definition,
  hue = "blue",
  deltaPct = null,
  deltaCaption,
  sparkline,
  loading = false,
}: StatCardProps) {
  const styles = HUE_STYLES[hue];

  if (loading) {
    return (
      <div className="v2-card animate-pulse p-5">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-full bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-24 rounded bg-slate-200" />
            <div className="h-7 w-16 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  const hasDelta = typeof deltaPct === "number" && Number.isFinite(deltaPct);

  return (
    <div
      className="v2-card flex items-center justify-between gap-3 p-5"
      title={definition}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${styles.circleBg} ${styles.iconColor}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[var(--v2-muted)]">
            {label}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="v2-tabular text-2xl font-bold tracking-tight text-[var(--v2-text)]">
              {value}
            </span>
            {hasDelta ? (
              <span
                className={`v2-tabular inline-flex items-center gap-0.5 text-xs font-semibold ${
                  deltaPct >= 0 ? "text-[var(--v2-green)]" : "text-[var(--v2-red)]"
                }`}
              >
                {deltaPct >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}
              </span>
            ) : (
              <span className="text-xs font-medium text-[var(--v2-muted)]">
                —
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[var(--v2-muted)]">
            {hasDelta ? deltaCaption || "vs last month" : "Not enough history yet"}
          </p>
        </div>
      </div>

      <Sparkline points={sparkline} color={styles.stroke} />
    </div>
  );
}

export interface SkillRatioBreakdownItem {
  skill: string;
  state: SkillProofState;
  evidenceCount: number;
}

export function ProgressRing({
  numerator,
  denominator,
  percentage,
  label = "Skill match",
  breakdown,
}: {
  numerator: number;
  denominator: number;
  percentage?: number;
  label?: string;
  breakdown?: SkillRatioBreakdownItem[];
}) {
  const [open, setOpen] = useState(false);
  const pct =
    typeof percentage === "number"
      ? Math.max(0, Math.min(100, Math.round(percentage)))
      : denominator > 0
        ? Math.round((numerator / denominator) * 100)
        : 0;

  const r = 22;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const stroke =
    pct >= 75 ? "#16A36B" : pct >= 50 ? "#1D4ED8" : "#F08A24";

  return (
    <div className="relative inline-flex flex-col items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex flex-col items-center rounded-xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)]"
        aria-label={`${label}: ${pct}% (${numerator} of ${denominator} required skills verified). Click for breakdown.`}
      >
        <div className="relative h-14 w-14">
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
            <circle
              cx="28"
              cy="28"
              r={r}
              fill="none"
              stroke="#E3E9F4"
              strokeWidth="5"
            />
            <circle
              cx="28"
              cy="28"
              r={r}
              fill="none"
              stroke={stroke}
              strokeWidth="5"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
            />
          </svg>
          <span className="v2-tabular absolute inset-0 flex items-center justify-center text-xs font-bold text-[var(--v2-text)]">
            {pct}%
          </span>
        </div>
        <span className="mt-0.5 text-[11px] font-medium text-[var(--v2-muted)] group-hover:text-[var(--v2-primary)]">
          {label}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Skill match breakdown"
          className="absolute right-0 top-full z-40 mt-2 w-72 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-3.5 text-left shadow-[var(--v2-shadow-overlay)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--v2-line)] pb-2">
            <span className="text-xs font-semibold text-[var(--v2-text)]">
              Transparent ratio: {numerator} / {denominator}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[var(--v2-primary)] hover:underline"
            >
              Close
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[var(--v2-muted)]">
            Calculated as verified required skills divided by total required skills for the selected role.
          </p>
          {breakdown && breakdown.length > 0 ? (
            <ul className="mt-2.5 max-h-44 space-y-1.5 overflow-y-auto">
              {breakdown.map((item) => (
                <li
                  key={item.skill}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-[var(--v2-text)]">
                    {item.skill}
                  </span>
                  <span className="v2-tabular text-[11px] text-[var(--v2-muted)]">
                    {item.state.replace("_", " ")} ({item.evidenceCount})
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function Panel({
  title,
  icon,
  actionLabel,
  actionHref,
  onAction,
  headerExtra,
  children,
  className = "",
}: {
  title: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`v2-card p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon ? (
            <span className="text-[var(--v2-primary)]" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <h2 className="text-base font-bold text-[var(--v2-text)]">{title}</h2>
        </div>

        <div className="flex items-center gap-3">
          {headerExtra}
          {actionLabel && actionHref ? (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--v2-primary)] hover:underline"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--v2-primary)] hover:underline"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}
