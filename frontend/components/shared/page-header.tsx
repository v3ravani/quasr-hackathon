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
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        {breadcrumb ? (
          <p className="text-xs font-medium text-muted">{breadcrumb}</p>
        ) : null}
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {description ? <p className="text-sm text-ink-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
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
 * Clean enterprise metric card using tabular numerals without decorative gradients.
 */
export function MetricSummaryCard({ label, value, helper, icon }: MetricSummaryCardProps) {
  return (
    <Card>
      <CardContent className="space-y-2 py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">{label}</span>
          {icon ? (
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-subtle text-ink-secondary">
              {icon}
            </span>
          ) : null}
        </div>
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>
        <p className="text-xs text-ink-secondary">{helper}</p>
      </CardContent>
    </Card>
  );
}
