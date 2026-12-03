import { AlertCircle, CheckCircle2, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-xl border border-slate-200/80 bg-surface p-6 shadow-card"
    >
      <div className="flex items-center gap-2.5 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-accent" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="skeleton-shimmer h-20 rounded-lg" />
        <div className="skeleton-shimmer h-20 rounded-lg" />
        <div className="skeleton-shimmer h-20 rounded-lg" />
      </div>
      <div className="skeleton-shimmer h-36 rounded-lg" />
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1.5 rounded-lg border border-dashed border-border bg-surface px-5 py-6">
      <div className="flex items-center gap-2 text-sm font-medium text-ink">
        <Inbox className="h-4 w-4 text-muted" />
        <span>{title}</span>
      </div>
      <p className="text-sm text-ink-secondary">{description}</p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
    >
      <div className="flex items-center gap-2 font-medium">
        <AlertCircle className="h-4 w-4 text-red-600" />
        <span>{title}</span>
      </div>
      <p className="text-red-800">{message}</p>
      {onRetry ? (
        <div>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function SuccessBanner({
  title,
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <div>
        {title ? <p className="font-medium">{title}</p> : null}
        <p>{message}</p>
      </div>
    </div>
  );
}
