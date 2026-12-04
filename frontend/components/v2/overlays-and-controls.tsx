"use client";

import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export function PageHeader({
  greeting,
  subtitle,
  actions,
}: {
  greeting: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--v2-text)] sm:text-[26px]">
          {greeting}
        </h1>
        <p className="mt-1 text-sm text-[var(--v2-muted)]">{subtitle}</p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-[var(--v2-surface)] shadow-[var(--v2-shadow-overlay)]">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--v2-line)] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--v2-text)]">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[var(--v2-muted)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--v2-line)] text-[var(--v2-muted)] hover:text-[var(--v2-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-[16px] border border-[var(--v2-line)] bg-[var(--v2-surface)] shadow-[var(--v2-shadow-overlay)]">
        <div className="flex items-center justify-between border-b border-[var(--v2-line)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--v2-text)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--v2-muted)] hover:bg-[var(--v2-bg)] hover:text-[var(--v2-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-2 border-t border-[var(--v2-line)] px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Tabs({
  items,
  activeKey,
  onChange,
}: {
  items: Array<{ key: string; label: string }>;
  activeKey: string;
  onChange: (key: string) => void;
}) {
  return (
    <div
      role="tablist"
      className="inline-flex flex-wrap gap-1 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-1"
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={`min-h-[36px] rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "bg-[var(--v2-primary)] text-white"
                : "text-[var(--v2-muted)] hover:text-[var(--v2-text)]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function Filters({
  children,
  onReset,
}: {
  children: React.ReactNode;
  onReset?: () => void;
}) {
  return (
    <div className="v2-card space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--v2-muted)]">
          Filters
        </h3>
        {onReset ? (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-[var(--v2-primary)] hover:underline"
          >
            Reset
          </button>
        ) : null}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export function Banner({
  tone = "info",
  title,
  description,
  action,
}: {
  tone?: "info" | "warning" | "error" | "success";
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-[#F5B7B9] bg-[var(--v2-red-soft)] text-[#9E1C20]"
      : tone === "warning"
        ? "border-[#FAD6AC] bg-[var(--v2-orange-soft)] text-[#8A4304]"
        : tone === "success"
          ? "border-[#BBE7D4] bg-[var(--v2-green-soft)] text-[#0E6B46]"
          : "border-[#C7DAFC] bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]";

  const Icon =
    tone === "error" || tone === "warning"
      ? AlertCircle
      : tone === "success"
        ? CheckCircle2
        : Info;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-xs ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-bold">{title}</p>
          {description ? <p className="mt-0.5 opacity-90">{description}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Toast({
  message,
  tone = "success",
  onDismiss,
}: {
  message: string;
  tone?: "success" | "error" | "info";
  onDismiss: () => void;
}) {
  const bg =
    tone === "error"
      ? "bg-[#9E1C20]"
      : tone === "info"
        ? "bg-[var(--v2-text)]"
        : "bg-[#0E6B46]";
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-[12px] px-4 py-3 text-xs font-semibold text-white shadow-[var(--v2-shadow-overlay)] ${bg}`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-0.5 hover:bg-white/15"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Skeleton({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[14px] bg-slate-200/75 ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--v2-line-strong)] bg-[var(--v2-surface-subtle)] px-6 py-10 text-center">
      <p className="text-sm font-bold text-[var(--v2-text)]">{title}</p>
      <p className="mt-1 max-w-md text-xs text-[var(--v2-muted)]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Stepper({
  steps,
  currentIndex,
}: {
  steps: string[];
  currentIndex: number;
}) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs">
      {steps.map((step, idx) => {
        const done = idx < currentIndex;
        const active = idx === currentIndex;
        return (
          <li key={step} className="flex items-center gap-2">
            <span
              className={`v2-tabular flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                done
                  ? "bg-[var(--v2-green)] text-white"
                  : active
                    ? "bg-[var(--v2-primary)] text-white"
                    : "border border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-muted)]"
              }`}
            >
              {idx + 1}
            </span>
            <span
              className={
                active
                  ? "font-bold text-[var(--v2-text)]"
                  : "text-[var(--v2-muted)]"
              }
            >
              {step}
            </span>
            {idx < steps.length - 1 ? (
              <span className="h-px w-4 bg-[var(--v2-line-strong)]" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function Menu({
  trigger,
  items,
}: {
  trigger: React.ReactNode;
  items: Array<{ label: string; onClick: () => void; danger?: boolean }>;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative inline-block">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-48 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-1.5 shadow-[var(--v2-shadow-overlay)]">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={`block w-full rounded-[8px] px-3 py-2 text-left text-xs font-medium hover:bg-[var(--v2-bg)] ${
                item.danger ? "text-[var(--v2-red)]" : "text-[var(--v2-text)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
