"use client";

import * as React from "react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeMockDrivesPage() {
  const [questions, setQuestions] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [role, setRole] = React.useState("Backend Developer");
  const [skillsText, setSkillsText] = React.useState("Python, SQL, FastAPI");
  const [difficulty, setDifficulty] = React.useState("medium");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await collegeApi.listQuestionBank();
      setQuestions(res.data);
    } catch {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.generateInterviewQuestions({
        target_role: role,
        required_skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        difficulty,
        count: 5,
      });
      setMessage("AI interview questions generated in pending_approval state for officer review.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to generate questions.");
    }
  };

  const handleApprove = async (id: string, approved: boolean) => {
    try {
      await collegeApi.approveQuestion(id, { approved });
      setMessage(approved ? "Question approved for active mock drives." : "Question rejected.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update question approval");
    }
  };

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Mock Drives"
          title="Mock Drive & Question Bank Management"
          description="Central aptitude/coding banks and officer-approved AI interview question generation."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading question bank..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>AI Interview Question Generator</CardTitle>
                <CardDescription>
                  Generated questions require TPO approval before entering active assessments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleGenerate} className="space-y-3">
                  <Input
                    placeholder="Target Role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                  />
                  <Input
                    placeholder="Required Skills (comma-separated)"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    required
                  />
                  <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </Select>
                  <Button type="submit" className="w-full">
                    Propose Interview Questions
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Institutional Question Bank ({questions.length})</CardTitle>
                <CardDescription>Versioned aptitude, coding, and interview questions</CardDescription>
              </CardHeader>
              <CardContent>
                {questions.length === 0 ? (
                  <EmptyState
                    title="No Institutional Questions Loaded"
                    description="Connects to GET /api/v1/college/mock-drives/questions."
                  />
                ) : (
                  <div className="space-y-2 text-xs">
                    {questions.map((q) => (
                      <div
                        key={String(q.id)}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            [{String(q.question_type)}] {String(q.topic)}
                          </p>
                          <p className="text-muted">Difficulty: {String(q.difficulty)} • Marks: {String(q.marks)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={q.review_status === "approved" ? "success" : "warning"}>
                            {String(q.review_status || "approved")}
                          </Badge>
                          {q.review_status === "pending_approval" ? (
                            <>
                              <Button size="sm" onClick={() => void handleApprove(String(q.id), true)}>
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void handleApprove(String(q.id), false)}
                              >
                                Reject
                              </Button>
                            </>
                          ) : null}
                        </div>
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
