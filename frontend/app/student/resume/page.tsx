"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentResumePage() {
  const [resume, setResume] = React.useState<Record<string, unknown> | null>(null);
  const [versions, setVersions] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [targetRole, setTargetRole] = React.useState("Backend Developer");
  const [templateName, setTemplateName] = React.useState("technical_ats");
  const [customSummary, setCustomSummary] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, vers] = await Promise.all([
        studentApi.getResumePreview(),
        studentApi.listResumeVersions(),
      ]);
      setResume(res.data);
      setTargetRole(String(res.data.target_role || "Backend Developer"));
      setTemplateName(String(res.data.template_name || "technical_ats"));
      setVersions(vers.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load resume");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      const res = await studentApi.updateResumeConfig({
        target_role: targetRole,
        template_name: templateName,
        custom_summary: customSummary || null,
      });
      setResume(res.data);
      setMessage(`Saved resume version v${String(res.data.version_number)}.`);
      const vers = await studentApi.listResumeVersions();
      setVersions(vers.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save resume version");
    }
  };

  const hdr = (resume?.header as Record<string, unknown>) || {};
  const skills = (resume?.skills as Array<Record<string, unknown>>) || [];
  const projects = (resume?.projects as Array<Record<string, unknown>>) || [];
  const education = (resume?.education as Array<Record<string, unknown>>) || [];

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Resume Builder"
          title="Profile-Driven Resume Builder"
          description="Generated directly from your saved profile and verified skills. Never fabricates data."
          actions={
            <a
              href={studentApi.getResumePdfUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              <Download className="h-4 w-4" /> Download PDF
            </a>
          }
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Generating resume preview..." /> : null}

        {!loading && resume ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Role & Layout Configuration</CardTitle>
                <CardDescription>Prioritizes skills and projects for your target role</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleSaveVersion} className="space-y-3">
                  <div>
                    <label htmlFor="res-role" className="mb-1 block text-xs font-medium">Target Role</label>
                    <Input id="res-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} required />
                  </div>
                  <div>
                    <label htmlFor="res-tpl" className="mb-1 block text-xs font-medium">Layout Template</label>
                    <Select id="res-tpl" value={templateName} onChange={(e) => setTemplateName(e.target.value)}>
                      <option value="technical_ats">Technical ATS</option>
                      <option value="project_focused">Project Focused</option>
                      <option value="academic_compact">Academic Compact</option>
                    </Select>
                  </div>
                  <div>
                    <label htmlFor="res-sum" className="mb-1 block text-xs font-medium">Custom Summary (Optional)</label>
                    <Input id="res-sum" value={customSummary} onChange={(e) => setCustomSummary(e.target.value)} placeholder="Leave blank for profile-derived summary" />
                  </div>
                  <Button type="submit" className="w-full">Save & Snapshot Version</Button>
                </form>

                <div className="space-y-2 border-t border-border pt-3 text-xs">
                  <p className="font-semibold text-ink">Version History ({versions.length})</p>
                  {versions.map((v) => (
                    <div key={String(v.id)} className="flex items-center justify-between rounded border border-border px-2.5 py-1.5">
                      <span>v{String(v.version_number)} — {String(v.target_role)}</span>
                      <Badge variant="neutral">{String(v.template_name)}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Live Resume Preview ({templateName})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="border-b border-border pb-3">
                  <h2 className="text-lg font-semibold text-ink">{String(hdr.full_name || "")}</h2>
                  <p className="text-xs text-muted">
                    {String(hdr.email || "")}
                    {hdr.phone ? ` • ${String(hdr.phone)}` : ""}
                    {hdr.location ? ` • ${String(hdr.location)}` : ""}
                  </p>
                  <p className="mt-1 text-xs font-medium text-accent">
                    Target Role: {String(resume.target_role)}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Summary</h3>
                  <p className="mt-1 text-xs text-ink-secondary">{String(resume.summary || "")}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Skills</h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <Badge key={String(s.name)} variant={s.status === "verified" ? "success" : "neutral"}>
                        {String(s.name)} ({String(s.status)})
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Projects</h3>
                  <div className="mt-1.5 space-y-2">
                    {projects.map((p) => (
                      <div key={String(p.title)} className="rounded border border-border bg-background p-2.5 text-xs">
                        <p className="font-semibold text-ink">{String(p.title)}</p>
                        <p className="text-ink-secondary">{String(p.description)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Education</h3>
                  {education.map((ed, idx) => (
                    <p key={idx} className="mt-1 text-xs text-ink-secondary">
                      {String(ed.qualification)} — {String(ed.institution)} ({String(ed.score)} {String(ed.grading_scale)})
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </StudentShell>
  );
}
