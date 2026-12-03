"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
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
import { Input, Select } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeAnalyticsPage() {
  const [skillsData, setSkillsData] = React.useState<Record<string, unknown> | null>(null);
  const [interventions, setInterventions] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [deptFilter, setDeptFilter] = React.useState("all");

  const [ivTitle, setIvTitle] = React.useState("");
  const [ivSkill, setIvSkill] = React.useState("SQL");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const [skRes, ivRes] = await Promise.allSettled([
      collegeApi.getSkillDistribution(deptFilter !== "all" ? `department=${deptFilter}` : undefined),
      collegeApi.listInterventions(),
    ]);
    if (skRes.status === "fulfilled") setSkillsData(skRes.value.data);
    else setSkillsData(null);
    if (ivRes.status === "fulfilled") setInterventions(ivRes.value.data);
    else setInterventions([]);
    setLoading(false);
  }, [deptFilter]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.createIntervention({ title: ivTitle, skill_name: ivSkill });
      setIvTitle("");
      setMessage("Cohort improvement initiative created with baseline snapshot.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to create intervention.");
    }
  };

  const masteryMatrix =
    (skillsData?.student_mastery as Array<{ student: string; scores: Record<string, number> }>) || [];
  const masterySkills = (skillsData?.skills as string[]) || [];
  const classPerformance =
    (skillsData?.class_performance as Array<{ skill: string; avg_mastery: number }>) || [];
  const trajectory =
    (skillsData?.growth_trajectory as Array<{
      label: string;
      historical?: number;
      with_intervention?: number;
      without_intervention?: number;
    }>) || [];

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Skill Analytics"
          title="Cohort Skill Analytics"
          description="Mastery heatmaps, department skill comparisons, growth trajectories, and closed-loop interventions."
          actions={
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-40">
              <option value="all">All Departments</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="ECE">ECE</option>
            </Select>
          }
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading cohort skill analytics..." /> : null}

        {!loading ? (
          <>
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="border-violet-100 bg-gradient-to-br from-violet-50/70 to-surface lg:col-span-3">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-violet-600" />
                    <CardTitle>AI Insight</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-ink-secondary">
                  {skillsData?.ai_insight
                    ? String(skillsData.ai_insight)
                    : "Cohort insights will summarize verified skill gaps and highest-leverage training topics once Stage 4 analytics is active."}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle>Student Mastery Heat Map</CardTitle>
                  <CardDescription>Verified proficiency across cohort skills</CardDescription>
                </CardHeader>
                <CardContent>
                  {masteryMatrix.length === 0 ? (
                    <EmptyState
                      title="No Heatmap Records"
                      description="Connects to GET /api/v1/college/analytics/skills."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-center text-[11px]">
                        <thead>
                          <tr className="text-muted">
                            <th className="py-1 text-left">Student</th>
                            {masterySkills.map((sk) => (
                              <th key={sk} className="px-1 py-1">
                                {sk}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {masteryMatrix.map((row) => (
                            <tr key={row.student}>
                              <td className="py-1 pr-2 text-left font-medium text-ink">
                                {row.student}
                              </td>
                              {masterySkills.map((sk) => {
                                const val = row.scores[sk] ?? 0;
                                const bg =
                                  val >= 80
                                    ? "bg-teal-500 text-white"
                                    : val >= 60
                                    ? "bg-blue-500 text-white"
                                    : "bg-indigo-100 text-indigo-900";
                                return (
                                  <td key={sk} className="p-0.5">
                                    <span className={`block rounded py-1 font-semibold ${bg}`}>
                                      {val}%
                                    </span>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Class Performance Overview</CardTitle>
                  <CardDescription>Average verified mastery by skill</CardDescription>
                </CardHeader>
                <CardContent className="h-56">
                  {classPerformance.length === 0 ? (
                    <EmptyState
                      title="No Skill Averages"
                      description="Populates from cohort verified skills and mock assessments."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={classPerformance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="skill" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="avg_mastery" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader>
                  <CardTitle>Student Growth Trajectory</CardTitle>
                  <CardDescription>
                    Historical readiness vs projected trajectory with and without intervention
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                  {trajectory.length === 0 ? (
                    <EmptyState
                      title="No Growth Trajectory Data"
                      description="Requires cohort assessment history or baseline intervention tracking."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trajectory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="historical" stroke="#2563eb" strokeWidth={2} />
                        <Line
                          type="monotone"
                          dataKey="with_intervention"
                          stroke="#10b981"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="without_intervention"
                          stroke="#7c3aed"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Cohort Interventions</CardTitle>
                  <CardDescription>Assign & track before/after skill initiatives</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={handleCreateIntervention} className="space-y-2">
                    <Input
                      placeholder="Initiative title (e.g. SQL Bootcamp)"
                      value={ivTitle}
                      onChange={(e) => setIvTitle(e.target.value)}
                      required
                    />
                    <Input
                      placeholder="Target skill (e.g. SQL, Docker)"
                      value={ivSkill}
                      onChange={(e) => setIvSkill(e.target.value)}
                      required
                    />
                    <Button type="submit" size="sm" className="w-full">
                      Create Improvement Initiative
                    </Button>
                  </form>

                  <div className="space-y-2 border-t border-border pt-3 text-xs">
                    {interventions.length === 0 ? (
                      <p className="text-muted">No interventions recorded yet.</p>
                    ) : (
                      interventions.map((iv) => (
                        <div
                          key={String(iv.id)}
                          className="flex items-center justify-between rounded-md border border-border px-2.5 py-2"
                        >
                          <span className="font-medium text-ink">{String(iv.title)}</span>
                          <Badge variant="info">{String(iv.status)}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </CollegeShell>
  );
}
