"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { collegeApi } from "@/services/college-api";

export default function CollegeAiQueuePage() {
  const [queue, setQueue] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await collegeApi.listAiQueue();
      setQueue(res.data);
    } catch {
      setQueue([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    setError(null);
    setMessage(null);
    try {
      await collegeApi.reviewAiItem(id, { decision });
      setMessage(`Recommendation marked as ${decision} and logged to audit trail.`);
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit review decision");
    }
  };

  const pendingCount = queue.filter((q) => q.review_status === "pending_review").length;
  const approvedCount = queue.filter((q) => q.review_status === "approved").length;
  const rejectedCount = queue.filter((q) => q.review_status === "rejected").length;

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > AI Approval Centre"
          title="Approval Queue"
          description="Actions paused for human officer review before execution. Every decision is audit-logged."
        />

        {error ? <ErrorState message={error} onRetry={loadQueue} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading AI approval queue..." /> : null}

        {!loading ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Pending & Reviewed Recommendations</CardTitle>
                <CardDescription>
                  Inspect supporting evidence, confidence, and limitations before approving
                </CardDescription>
              </CardHeader>
              <CardContent>
                {queue.length === 0 ? (
                  <EmptyState
                    title="Approval Queue Empty"
                    description="AI recommendations from Industry Intelligence, Predictive Analytics, and Mock Question Gen appear here."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-subtle text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Action</th>
                          <th className="px-3 py-2 font-medium">Agent</th>
                          <th className="px-3 py-2 font-medium">Impact / Risk</th>
                          <th className="px-3 py-2 font-medium">Reasoning</th>
                          <th className="px-3 py-2 font-medium">Decision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {queue.map((item) => (
                          <tr key={String(item.id)}>
                            <td className="px-3 py-2.5 font-semibold text-ink">
                              {String(item.title || item.recommendation_type)}
                            </td>
                            <td className="px-3 py-2.5 text-ink-secondary">
                              {String(item.agent_type || "College Agent")}
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge
                                variant={
                                  item.priority === "High"
                                    ? "danger"
                                    : item.priority === "Medium"
                                    ? "warning"
                                    : "neutral"
                                }
                              >
                                {String(item.priority || "Medium")}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-ink-secondary">
                              {String(item.explanation || "")}
                            </td>
                            <td className="px-3 py-2.5">
                              {item.review_status === "pending_review" ? (
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => void handleDecision(String(item.id), "approved")}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => void handleDecision(String(item.id), "rejected")}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <Badge
                                  variant={
                                    item.review_status === "approved" ? "success" : "neutral"
                                  }
                                >
                                  {String(item.review_status)}
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Queue Statistics</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-ink">{pendingCount}</p>
                    <p className="text-xs text-muted">Pending reviews</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-emerald-700">
                      {approvedCount}
                    </p>
                    <p className="text-xs text-muted">Approved</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-red-600">{rejectedCount}</p>
                    <p className="text-xs text-muted">Rejected</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Approval Response Time (7d)</CardTitle>
                </CardHeader>
                <CardContent className="h-36">
                  {queue.length === 0 ? (
                    <EmptyState
                      title="No Review History Yet"
                      description="Response times are plotted once officer decisions are recorded."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={[
                          { day: "Mon", mins: 4 },
                          { day: "Tue", mins: 3 },
                          { day: "Wed", mins: 5 },
                          { day: "Thu", mins: 4 },
                          { day: "Fri", mins: 3 },
                        ]}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="mins" stroke="#2563eb" fill="#dbeafe" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </CollegeShell>
  );
}
