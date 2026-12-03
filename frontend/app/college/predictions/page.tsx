"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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

export default function CollegePredictionsPage() {
  const [report, setReport] = React.useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await collegeApi.getIndustryReports();
      setReport(res.data);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerateForecast = async () => {
    setRunning(true);
    setError(null);
    setMessage(null);
    try {
      await collegeApi.runPlacementPrediction({ horizon_days: 90 });
      setMessage("Placement forecast run completed. Review flagged interventions in AI Approval Centre.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to generate forecast.");
    } finally {
      setRunning(false);
    }
  };

  const quantileSeries =
    (report?.quantile_forecast as Array<{
      label: string;
      history?: number;
      p1?: number;
      p2?: number;
      p3?: number;
    }>) || [];
  const supportQueue =
    (report?.support_queue as Array<{
      id: string;
      student_number: string;
      factors: string[];
      confidence: number;
      review_status: string;
    }>) || [];

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Placement Forecast"
          title="Predictive Placement Analytics"
          description="Transparent cohort placement forecasts with quantile uncertainty and officer-reviewed student support."
          actions={
            <Button onClick={() => void handleGenerateForecast()} disabled={running}>
              {running ? "Forecasting..." : "Generate Batch Forecast"}
            </Button>
          }
        />

        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>
            <strong>Human-in-the-Loop Policy:</strong> Forecasts are estimates, never confirmed
            outcomes. When fewer than 20 historical confirmed placements exist, a deterministic
            readiness baseline is shown. AI never labels a student unsuitable or alters eligibility.
          </span>
        </div>

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading placement forecast..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Historical vs Quantile Forecast (P1 / P2 / P3)</CardTitle>
                <CardDescription>
                  Confirmed historical placement rate vs confidence band forecast
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {quantileSeries.length === 0 ? (
                  <EmptyState
                    title="Insufficient Historical Data (< 20 Outcomes)"
                    description="Click Generate Batch Forecast to compute a deterministic readiness baseline."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={quantileSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="history" stroke="#334155" strokeWidth={2} />
                      <Line type="monotone" dataKey="p1" stroke="#94a3b8" strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="p2" stroke="#2563eb" strokeWidth={2} />
                      <Line type="monotone" dataKey="p3" stroke="#10b981" strokeDasharray="3 3" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Officer Support Review Queue</CardTitle>
                <CardDescription>
                  Students suggested for mentoring or training (requires TPO approval)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {supportQueue.length === 0 ? (
                  <EmptyState
                    title="No Pending Support Suggestions"
                    description="Students needing support will appear here with explainable factor weights."
                  />
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {supportQueue.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-border bg-background p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-ink">{item.student_number}</span>
                          <Badge variant="warning">{item.review_status}</Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-muted">
                          Factors: {item.factors.join(", ")} (Confidence {Math.round(item.confidence * 100)}%)
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </CollegeShell>
  );
}
