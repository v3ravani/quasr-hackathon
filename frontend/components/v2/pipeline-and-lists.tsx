"use client";

import React from "react";
import { TrendingUp } from "lucide-react";
import { Avatar, StatusPill, SuggestedBadge, type PillTone } from "./data-display";

export interface PipelineStage {
  label: string;
  count: number;
  note?: string;
}

const CHEVRON_BG = [
  "var(--v2-chevron-1)",
  "var(--v2-chevron-2)",
  "var(--v2-chevron-3)",
  "var(--v2-chevron-4)",
  "var(--v2-chevron-5)",
  "var(--v2-chevron-6)",
];

export function ChevronPipeline({
  stages,
  conversionText,
  formulaNote,
}: {
  stages: PipelineStage[];
  conversionText: string;
  formulaNote?: string;
}) {
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[520px] items-stretch gap-1">
          {stages.map((stage, idx) => {
            const bg = CHEVRON_BG[idx % CHEVRON_BG.length];
            const isFirst = idx === 0;
            const clip = isFirst
              ? "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)"
              : "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)";
            return (
              <div
                key={stage.label}
                style={{ backgroundColor: bg, clipPath: clip }}
                title={stage.note || `${stage.label}: ${stage.count}`}
                className={`flex flex-1 flex-col items-center justify-center px-3 py-4 text-center text-white ${
                  isFirst ? "rounded-l-[10px]" : ""
                } ${idx === stages.length - 1 ? "rounded-r-[10px]" : ""}`}
              >
                <span className="v2-tabular text-lg font-bold leading-tight">
                  {stage.count.toLocaleString()}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-white/95">
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div
        title={formulaNote}
        className="mt-3 flex items-center justify-center gap-2 rounded-[10px] bg-[var(--v2-green-soft)] px-3 py-2 text-xs font-semibold text-[#0E6B46]"
      >
        <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="v2-tabular">{conversionText}</span>
      </div>
    </div>
  );
}

export interface TimelineItem {
  id: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  statusLabel: string;
  statusTone?: PillTone;
  dotColor?: string;
}

export function Timeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <p className="py-4 text-xs text-[var(--v2-muted)]">
        No upcoming drives scheduled yet.
      </p>
    );
  }

  return (
    <ul className="relative space-y-4 pl-5 before:absolute before:bottom-2 before:left-[6px] before:top-2 before:w-px before:bg-[var(--v2-line)]">
      {items.map((item, idx) => {
        const dot =
          item.dotColor ||
          (idx % 3 === 0
            ? "var(--v2-primary)"
            : idx % 3 === 1
              ? "var(--v2-indigo)"
              : "var(--v2-green)");
        return (
          <li
            key={item.id}
            className="relative flex flex-wrap items-center justify-between gap-2"
          >
            <span
              style={{ backgroundColor: dot }}
              className="absolute -left-5 top-1.5 h-3 w-3 rounded-full ring-4 ring-[var(--v2-surface)]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--v2-text)]">
                {item.title}
              </p>
              <p className="truncate text-[11px] text-[var(--v2-muted)]">
                {item.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="v2-tabular rounded-md bg-[var(--v2-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--v2-text)] border border-[var(--v2-line)]">
                {item.dateLabel}
              </span>
              <StatusPill
                label={item.statusLabel}
                tone={item.statusTone ?? "blue"}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export interface InsightItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconTone?: "indigo" | "green" | "orange";
  avatarName?: string;
  actionLabel?: string;
  onAction?: () => void;
  evidenceWindow?: string;
}

export function InsightList({ items }: { items: InsightItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-[12px] border border-dashed border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-4 text-xs text-[var(--v2-muted)]">
        <div className="mb-1.5">
          <SuggestedBadge />
        </div>
        No suggested insights for the current data window yet. Suggestions appear once cohort or recruiting activity is recorded.
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const iconBg =
          item.iconTone === "green"
            ? "bg-[var(--v2-green-soft)] text-[var(--v2-green)]"
            : item.iconTone === "orange"
              ? "bg-[var(--v2-orange-soft)] text-[var(--v2-orange)]"
              : "bg-[var(--v2-indigo-soft)] text-[var(--v2-indigo)]";
        return (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconBg}`}
              >
                {item.icon}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-xs font-bold text-[var(--v2-text)]">
                    {item.title}
                  </p>
                  <SuggestedBadge />
                </div>
                <p className="truncate text-[11px] text-[var(--v2-muted)]">
                  {item.subtitle}
                  {item.evidenceWindow ? ` · ${item.evidenceWindow}` : ""}
                </p>
              </div>
            </div>

            {item.avatarName ? (
              <Avatar name={item.avatarName} size="sm" />
            ) : item.actionLabel && item.onAction ? (
              <button
                type="button"
                onClick={item.onAction}
                className="min-h-[34px] shrink-0 rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--v2-text)] hover:border-[var(--v2-primary)] hover:text-[var(--v2-primary)]"
              >
                {item.actionLabel}
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: "left" | "right";
}

export function DataTable<T>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = "No records found.",
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-[var(--v2-muted)]">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--v2-line)] text-[11px] font-semibold uppercase tracking-wide text-[var(--v2-muted)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-2.5 pr-3 ${col.align === "right" ? "text-right" : ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--v2-line)]">
            {rows.map((row) => (
              <tr
                key={keyExtractor(row)}
                className="hover:bg-[var(--v2-surface-subtle)]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-2.5 pr-3 text-[var(--v2-text)] ${
                      col.align === "right" ? "text-right" : ""
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked rows */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((row) => (
          <div
            key={keyExtractor(row)}
            className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-3 text-xs"
          >
            {columns.map((col) => (
              <div
                key={col.key}
                className="flex items-center justify-between gap-2 py-1"
              >
                <span className="font-medium text-[var(--v2-muted)]">
                  {col.header}
                </span>
                <span className="text-right text-[var(--v2-text)]">
                  {col.render(row)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface HeatmapCell {
  row: string;
  col: string;
  valuePct: number | null;
  suppressed?: boolean;
}

export function Heatmap({
  rows,
  cols,
  cells,
}: {
  rows: string[];
  cols: string[];
  cells: HeatmapCell[];
}) {
  const map = new Map(cells.map((c) => [`${c.row}::${c.col}`, c]));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1.5 text-xs">
        <thead>
          <tr>
            <th className="py-1 text-left text-[11px] font-semibold text-[var(--v2-muted)]">
              Skill / Cohort
            </th>
            {cols.map((col) => (
              <th
                key={col}
                className="py-1 text-center text-[11px] font-semibold text-[var(--v2-muted)]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <td className="pr-2 font-semibold text-[var(--v2-text)]">{r}</td>
              {cols.map((c) => {
                const cell = map.get(`${r}::${c}`);
                if (!cell || cell.suppressed || cell.valuePct === null) {
                  return (
                    <td
                      key={c}
                      title="Suppressed for privacy (cohort below minimum size)"
                      className="rounded-md bg-[#F1F4F9] px-2 py-2 text-center text-[11px] text-[var(--v2-muted)]"
                    >
                      —
                    </td>
                  );
                }
                const pct = cell.valuePct;
                const cls =
                  pct >= 75
                    ? "bg-[#D1F2E4] text-[#0B5A3B]"
                    : pct >= 50
                      ? "bg-[#E8EFFD] text-[#1D4ED8]"
                      : "bg-[#FEF3E6] text-[#9E4F08]";
                return (
                  <td
                    key={c}
                    className={`v2-tabular rounded-md px-2 py-2 text-center text-[11px] font-semibold ${cls}`}
                  >
                    {pct}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
