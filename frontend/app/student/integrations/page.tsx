"use client";

import * as React from "react";
import { ExternalLink, FolderGit2, RefreshCw, Star, Unlink } from "lucide-react";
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
  const [importedRepos, setImportedRepos] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [syncingId, setSyncingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [selectedPlatform, setSelectedPlatform] = React.useState("codeforces");
  const [username, setUsername] = React.useState("");
  const [profileUrl, setProfileUrl] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const connected = new URLSearchParams(window.location.search).get("connected");
      if (connected === "github") {
        setMessage("GitHub OAuth connected and public repositories synchronized.");
      }
    }
  }, []);

  const loadAccountDetails = React.useCallback(async (accts: Array<Record<string, unknown>>) => {
    const active = accts.filter((a) => a.connection_status !== "disconnected");
    if (active.length === 0) {
      setSyncLogs([]);
      setImportedRepos([]);
      return;
    }
    const logResults = await Promise.all(
      active.map((a) => studentApi.getSyncHistory(String(a.id)).catch(() => ({ data: [] })))
    );
    const mergedLogs = logResults.flatMap((r) => r.data);
    mergedLogs.sort((a, b) =>
      String(b.started_at || "").localeCompare(String(a.started_at || ""))
    );
    setSyncLogs(mergedLogs.slice(0, 8));

    const ghAccount = active.find((a) => a.platform === "github");
    if (ghAccount) {
      const recRes = await studentApi
        .getImportedRecords(String(ghAccount.id))
        .catch(() => ({ data: [] }));
      setImportedRepos(recRes.data);
    } else {
      setImportedRepos([]);
    }
  }, []);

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
      await loadAccountDetails(a.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load integrations");
    } finally {
      setLoading(false);
    }
  }, [loadAccountDetails]);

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
        username: username.replace(/^@+/, "").trim(),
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
    setSyncingId(accountId);
    try {
      const res = await studentApi.syncAccount(accountId);
      setMessage(
        `Sync finished (${String(res.data.status)}): ${String(
          res.data.records_imported
        )} new record(s) imported.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncingId(null);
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
          <>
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
                      <Select
                        value={selectedPlatform}
                        onChange={(e) => setSelectedPlatform(e.target.value)}
                      >
                        {platforms
                          .filter((p) => p.platform !== "github")
                          .map((p) => (
                            <option key={String(p.platform)} value={String(p.platform)}>
                              {String(p.name)} ({p.supports_auto_sync ? "Official API" : "Manual Link"})
                            </option>
                          ))}
                      </Select>
                      <Input
                        placeholder="Username / handle (without @)"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                      />
                      <Input
                        placeholder="Public profile URL (optional)"
                        value={profileUrl}
                        onChange={(e) => setProfileUrl(e.target.value)}
                      />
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
                    <EmptyState
                      title="No connected accounts"
                      description="Connect GitHub or a coding handle on the left."
                    />
                  ) : (
                    <div className="space-y-2">
                      {accounts.map((a) => (
                        <div
                          key={String(a.id)}
                          className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold capitalize text-ink">
                                {String(a.platform)}
                              </span>
                              <Badge
                                variant={a.connection_status === "disconnected" ? "danger" : "success"}
                              >
                                {String(a.connection_status)}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted">
                              @{String(a.username)} • Scopes: {String(a.scopes || "none")}
                              {a.last_synced_at
                                ? ` • Synced ${new Date(String(a.last_synced_at)).toLocaleString()}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={
                                a.connection_status === "disconnected" || syncingId === String(a.id)
                              }
                              onClick={() => void handleSync(String(a.id))}
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${
                                  syncingId === String(a.id) ? "animate-spin" : ""
                                }`}
                              />{" "}
                              {syncingId === String(a.id) ? "Syncing..." : "Sync"}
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
                        <div
                          key={String(lg.id)}
                          className="rounded-md border border-border bg-background px-3 py-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium capitalize">{String(lg.status)}</span>
                            <span className="text-muted">
                              {String(lg.records_imported)} new record(s)
                            </span>
                          </div>
                          {lg.error_message ? (
                            <p className="mt-0.5 text-muted">{String(lg.error_message)}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Imported GitHub Repositories</CardTitle>
                <CardDescription>
                  Public repositories synchronized via read-only OAuth and linked as observed skill evidence
                </CardDescription>
              </CardHeader>
              <CardContent>
                {importedRepos.length === 0 ? (
                  <EmptyState
                    title="No repositories imported yet"
                    description="Authorize GitHub and click Sync to import your public repositories, languages, and topics."
                  />
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {importedRepos.map((rec) => {
                      const d = (rec.data as Record<string, unknown>) || {};
                      const topics = (d.topics as string[]) || [];
                      return (
                        <div
                          key={String(rec.id)}
                          className="flex flex-col justify-between rounded-xl border border-border bg-background p-4 text-xs"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <FolderGit2 className="h-4 w-4 shrink-0 text-accent" />
                                <a
                                  href={String(d.html_url || "#")}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent hover:underline"
                                >
                                  {String(d.name || "Repository")}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                              <span className="inline-flex items-center gap-1 text-muted">
                                <Star className="h-3 w-3 text-amber-500" />
                                {String(d.stargazers_count ?? 0)}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-ink-secondary">
                              {String(d.description || "Public GitHub repository")}
                            </p>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {d.language ? <Badge variant="info">{String(d.language)}</Badge> : null}
                            {topics.slice(0, 3).map((t) => (
                              <Badge key={t} variant="neutral">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </StudentShell>
  );
}
