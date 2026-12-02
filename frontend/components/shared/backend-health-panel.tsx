"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/shared/status-states";
import { ApiClientError, fetchHealth } from "@/services/api-client";
import type { HealthData } from "@/types/api";

export function BackendHealthPanel() {
  const [health, setHealth] = React.useState<HealthData | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadHealth = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHealth();
      setHealth(res.data);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`${err.message} (${err.code})`);
      } else {
        setError("Unexpected error connecting to backend");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Backend API Connectivity</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? <LoadingState label="Checking backend health..." /> : null}
        {!loading && error ? (
          <ErrorState title="Backend health check failed" message={error} onRetry={loadHealth} />
        ) : null}
        {!loading && !error && health ? (
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Connected to {health.service}</span>
            </div>
            <dl className="grid grid-cols-1 gap-2 pt-2 text-xs text-muted sm:grid-cols-3">
              <div className="rounded border border-border bg-background px-3 py-2">
                <dt className="font-medium text-ink">Environment</dt>
                <dd>{health.environment}</dd>
              </div>
              <div className="rounded border border-border bg-background px-3 py-2">
                <dt className="font-medium text-ink">Database</dt>
                <dd>{health.database}</dd>
              </div>
              <div className="rounded border border-border bg-background px-3 py-2">
                <dt className="font-medium text-ink">SQLite Foreign Keys</dt>
                <dd>{health.foreign_keys_enabled ? "Enabled" : "Disabled"}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
