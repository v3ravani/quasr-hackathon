import * as React from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export interface V2ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "ghost";
  size?: "sm" | "md";
}

export const V2Button = React.forwardRef<HTMLButtonElement, V2ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<V2ButtonProps["variant"]>, string> = {
      primary:
        "bg-v2-viridian text-white hover:bg-v2-viridian-hover border border-transparent",
      secondary:
        "bg-v2-sheet text-v2-ink border border-v2-border hover:border-v2-border-strong",
      destructive:
        "bg-v2-stamp text-white hover:opacity-90 border border-transparent",
      ghost:
        "bg-transparent text-v2-ink-secondary hover:bg-v2-muted hover:text-v2-ink border border-transparent",
    };
    const sizes: Record<NonNullable<V2ButtonProps["size"]>, string> = {
      sm: "min-h-[36px] px-3 text-xs",
      md: "min-h-[40px] px-4 text-sm",
    };
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v2-viridian focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
V2Button.displayName = "V2Button";

export function V2Tag({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "viridian" | "ochre" | "stamp" | "suggested";
  children: React.ReactNode;
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "border-v2-border bg-v2-muted text-v2-ink-secondary",
    viridian: "border-v2-viridian/30 bg-v2-viridian-tint text-v2-viridian",
    ochre: "border-v2-ochre/30 bg-v2-ochre-tint text-v2-ochre",
    stamp: "border-v2-stamp/30 bg-v2-stamp-tint text-v2-stamp",
    suggested: "border-v2-border-strong bg-v2-sheet text-v2-ink-secondary",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function V2Banner({
  tone = "info",
  title,
  message,
  action,
}: {
  tone?: "info" | "ochre" | "stamp" | "viridian";
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    info: "border-v2-border bg-v2-sheet text-v2-ink",
    ochre: "border-v2-ochre/40 bg-v2-ochre-tint text-v2-ink",
    stamp: "border-v2-stamp/40 bg-v2-stamp-tint text-v2-ink",
    viridian: "border-v2-viridian/40 bg-v2-viridian-tint text-v2-ink",
  };
  return (
    <div
      role={tone === "stamp" ? "alert" : "status"}
      className={cn(
        "flex flex-col justify-between gap-3 rounded-md border px-4 py-3 text-sm sm:flex-row sm:items-center",
        styles[tone]
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            tone === "stamp"
              ? "text-v2-stamp"
              : tone === "ochre"
              ? "text-v2-ochre"
              : "text-v2-viridian"
          )}
        />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-xs text-v2-ink-secondary">{message}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function V2Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="divide-y divide-v2-border rounded-[2px] border border-v2-border bg-v2-sheet"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="space-y-2">
            <div className="h-3.5 w-44 animate-pulse rounded-[2px] bg-v2-muted" />
            <div className="h-2.5 w-64 animate-pulse rounded-[2px] bg-v2-muted" />
          </div>
          <div className="h-3 w-36 animate-pulse rounded-[2px] bg-v2-muted" />
        </div>
      ))}
    </div>
  );
}

export function V2EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-[2px] border border-dashed border-v2-border-strong bg-v2-sheet px-5 py-6 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-v2-ink">
          <Inbox className="h-4 w-4 text-v2-fog" />
          <span>{title}</span>
        </div>
        <p className="text-xs text-v2-ink-secondary">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export const V2Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "min-h-[40px] w-full rounded-md border border-v2-border bg-v2-sheet px-3 py-2 text-sm text-v2-ink placeholder:text-v2-fog focus:border-v2-viridian focus:outline-none focus:ring-2 focus:ring-v2-viridian/20",
      className
    )}
    {...props}
  />
));
V2Input.displayName = "V2Input";

export const V2Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "min-h-[40px] w-full rounded-md border border-v2-border bg-v2-sheet px-3 py-2 text-sm text-v2-ink focus:border-v2-viridian focus:outline-none focus:ring-2 focus:ring-v2-viridian/20",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
V2Select.displayName = "V2Select";
