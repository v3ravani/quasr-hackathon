import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-md border border-border bg-surface px-4 py-6 text-sm text-muted"
    >
      <Loader2 className="h-4 w-4 animate-spin text-accent" />
      <span>{label}</span>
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
    <div className="flex flex-col items-start gap-1.5 rounded-md border border-border bg-surface px-5 py-6">
      <div className="flex items-center gap-2 text-sm font-medium text-ink">
        <Inbox className="h-4 w-4 text-muted" />
        <span>{title}</span>
      </div>
      <p className="text-sm text-muted">{description}</p>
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
      className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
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
