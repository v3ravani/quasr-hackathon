"use client";

import * as React from "react";
import { RefreshCw, Unlink } from "lucide-react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentIntegrationsPage() {
  const [platforms, setPlatforms] = React.useState<Array<Record<string, unknown>>>([]);
  const [accounts, setAccounts] = React.useState<Array<Record<string, unknown>>>([]);
  const [syncLogs, setSyncLogs] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [selectedPlatform, setSelectedPlatform] = React.useState("codeforces");
  const [username, setUsername] = React.useState("");
  const [profileUrl, setProfileUrl] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, a] = await Promise.all([
        studentApi.listSupportedPlatforms(),
        studentApi.listConnectedAccounts(),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load integrations");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGitHubOAuth = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await studentApi.connectPlatform("github", { username: "oauth" });
      const url = String(res.data.authorize_url || "");
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "GitHub OAuth unavailable");
    }
  };

  const handleConnectHandle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await studentApi.connectPlatform(selectedPlatform, {
        username,
        profile_url: profileUrl || undefined,
      });
      setUsername("");
      setProfileUrl("");
      setMessage(`Connected ${selectedPlatform} handle.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect account");
    }
  };

  const handleSync = async (accountId: string) => {
    setError(null);
    setMessage(null);
    try {
      const res = await studentApi.syncAccount(accountId);
      setMessage(`Sync status: ${String(res.data.status)} (${String(res.data.records_imported)} imported)`);
      const logs = await studentApi.getSyncHistory(accountId);
      setSyncLogs(logs.data);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    }
  };

  const handleDisconnect = async (accountId: string) => {
    setError(null);
    setMessage(null);
    try {
      await studentApi.disconnectAccount(accountId);
      setMessage("Integration disconnected and stored credentials removed.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Disconnect failed");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Platform Integrations"
          title="Platform Integrations"
          description="Read-only GitHub OAuth and coding platform connections. Unavailable APIs are never scraped or fabricated."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading integrations..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Connect GitHub (Read-Only OAuth)</CardTitle>
                <CardDescription>
                  Requests minimum read:user public_repo scope. Revocable anytime.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleGitHubOAuth} className="w-full">
                  Authorize GitHub (Read-Only)
                </Button>

                <div className="border-t border-border pt-4">
                  <p className="mb-2 text-xs font-semibold text-ink">Link Coding Platform Handle</p>
                  <form onSubmit={handleConnectHandle} className="space-y-2">
                    <Select value={selectedPlatform} onChange={(e) => setSelectedPlatform(e.target.value)}>
                      {platforms
                        .filter((p) => p.platform !== "github")
                        .map((p) => (
                          <option key={String(p.platform)} value={String(p.platform)}>
                            {String(p.name)} ({p.supports_auto_sync ? "Official API" : "Manual Link"})
                          </option>
                        ))}
                    </Select>
                    <Input placeholder="Username / handle" value={username} onChange={(e) => setUsername(e.target.value)} required />
                    <Input placeholder="Public profile URL (optional)" value={profileUrl} onChange={(e) => setProfileUrl(e.target.value)} />
                    <Button type="submit" size="sm" variant="secondary" className="w-full">
                      Connect Handle
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Connected Accounts & Sync History</CardTitle>
                <CardDescription>Manage synchronization or withdraw consent</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {accounts.length === 0 ? (
                  <EmptyState title="No connected accounts" description="Connect GitHub or a coding handle on the left." />
                ) : (
                  <div className="space-y-2">
                    {accounts.map((a) => (
                      <div key={String(a.id)} className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold capitalize text-ink">{String(a.platform)}</span>
                            <Badge variant={a.connection_status === "disconnected" ? "danger" : "success"}>
                              {String(a.connection_status)}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted">
                            @{String(a.username)} • Scopes: {String(a.scopes || "none")}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={a.connection_status === "disconnected"}
                            onClick={() => void handleSync(String(a.id))}
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Sync
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={a.connection_status === "disconnected"}
                            onClick={() => void handleDisconnect(String(a.id))}
                          >
                            <Unlink className="h-3.5 w-3.5" /> Disconnect
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {syncLogs.length > 0 ? (
                  <div className="space-y-1.5 border-t border-border pt-3 text-xs">
                    <p className="font-semibold text-ink">Recent Sync Logs</p>
                    {syncLogs.map((lg) => (
                      <div key={String(lg.id)} className="rounded border border-border bg-background px-3 py-2">
                        <span className="font-medium">{String(lg.status)}</span> — {String(lg.records_imported)} record(s)
                        {lg.error_message ? <p className="text-muted">{String(lg.error_message)}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </StudentShell>
  );
}
