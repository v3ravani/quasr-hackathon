import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";

interface PageHeaderProps {
  breadcrumb?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

/**
 * Consistent page header for all dashboard views with optional breadcrumb and actions.
 */
export function PageHeader({ breadcrumb, title, description, actions }: PageHeaderProps) {
  return (
    <div className="animate-fade-up flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        {breadcrumb ? (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {breadcrumb}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description ? <p className="text-sm text-ink-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

interface MetricSummaryCardProps {
  label: string;
  value: string;
  helper: string;
  icon?: React.ReactNode;
}

/**
 * Clean enterprise metric card using tabular numerals and subtle spatial depth.
 */
export function MetricSummaryCard({ label, value, helper, icon }: MetricSummaryCardProps) {
  return (
    <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <CardContent className="space-y-2 py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">{label}</span>
          {icon ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-accent">
              {icon}
            </span>
          ) : null}
        </div>
        <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
        <p className="text-xs text-ink-secondary">{helper}</p>
      </CardContent>
    </Card>
  );
}
