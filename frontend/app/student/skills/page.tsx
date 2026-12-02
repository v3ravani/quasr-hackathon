"use client";

import * as React from "react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentSkillsPage() {
  const [skills, setSkills] = React.useState<Array<Record<string, unknown>>>([]);
  const [selectedSkillId, setSelectedSkillId] = React.useState<string | null>(null);
  const [evidenceList, setEvidenceList] = React.useState<Array<Record<string, unknown>>>([]);
  const [historyList, setHistoryList] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [skillName, setSkillName] = React.useState("");
  const [category, setCategory] = React.useState("Programming Languages");
  const [evType, setEvType] = React.useState("project");
  const [evRef, setEvRef] = React.useState("");
  const [evDesc, setEvDesc] = React.useState("");

  const loadSkills = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.listSkills();
      setSkills(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load skills");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetails = React.useCallback(async (id: string) => {
    setSelectedSkillId(id);
    try {
      const [ev, hist] = await Promise.all([
        studentApi.listSkillEvidence(id),
        studentApi.getSkillHistory(id),
      ]);
      setEvidenceList(ev.data);
      setHistoryList(hist.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load skill evidence");
    }
  }, []);

  React.useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await studentApi.addSkill({ skill_name: skillName, category });
      setSkillName("");
      setMessage("Skill added with Claimed status. Attach evidence to verify.");
      await loadSkills();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add skill");
    }
  };

  const handleAddEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSkillId) return;
    setMessage(null);
    setError(null);
    try {
      const res = await studentApi.addSkillEvidence(selectedSkillId, {
        evidence_type: evType,
        source_reference: evRef,
        evidence_description: evDesc,
      });
      setEvRef("");
      setEvDesc("");
      setMessage(`Evidence recorded. Status: ${String(res.data.skill_status)} — ${String(res.data.reason)}`);
      await Promise.all([loadSkills(), loadDetails(selectedSkillId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit evidence");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Skills & Evidence"
          title="Skills & Evidence Verification"
          description="Skills remain Claimed until supported by verifiable evidence. Every decision preserves history."
        />

        {error ? <ErrorState message={error} onRetry={loadSkills} /> : null}
        {message ? <SuccessBanner message={message} /> : null}

        <Card>
          <CardHeader>
            <CardTitle>Add Skill (Starts as Claimed)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSkill} className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Skill name (e.g. Python, SQL, Docker)"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                required
              />
              <Select value={category} onChange={(e) => setCategory(e.target.value)} className="sm:w-64">
                <option value="Programming Languages">Programming Languages</option>
                <option value="Web Development">Web Development</option>
                <option value="Databases">Databases</option>
                <option value="CS Fundamentals">CS Fundamentals</option>
                <option value="Cloud & DevOps">Cloud & DevOps</option>
              </Select>
              <Button type="submit">Add Skill</Button>
            </form>
          </CardContent>
        </Card>

        {loading ? <LoadingState label="Loading skills..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Your Skills</CardTitle>
                <CardDescription>Select a skill to inspect or submit supporting evidence</CardDescription>
              </CardHeader>
              <CardContent>
                {skills.length === 0 ? (
                  <EmptyState title="No skills added yet" description="Add a skill above or import from GitHub." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-subtle text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Skill</th>
                          <th className="px-3 py-2 font-medium">Status</th>
                          <th className="px-3 py-2 font-medium">Confidence</th>
                          <th className="px-3 py-2 font-medium">Evidence</th>
                          <th className="px-3 py-2 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {skills.map((s) => (
                          <tr key={String(s.id)} className="hover:bg-background">
                            <td className="px-3 py-2.5 font-medium text-ink">
                              {String(s.name)}
                              <span className="block text-[11px] text-muted">{String(s.category)}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge
                                variant={
                                  s.status === "verified"
                                    ? "success"
                                    : s.status === "expired"
                                    ? "danger"
                                    : "info"
                                }
                              >
                                {String(s.status)}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums text-ink-secondary">
                              {s.confidence_score !== undefined
                                ? `${Math.round(Number(s.confidence_score) * 100)}%`
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">{String(s.evidence_count)} item(s)</td>
                            <td className="px-3 py-2.5">
                              <Button
                                size="sm"
                                variant={selectedSkillId === s.id ? "default" : "secondary"}
                                onClick={() => void loadDetails(String(s.id))}
                              >
                                Inspect / Verify
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Evidence & Verification History</CardTitle>
                <CardDescription>
                  {selectedSkillId ? "Submit proof or request manual mentor review" : "Select a skill on the left"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!selectedSkillId ? (
                  <EmptyState title="No skill selected" description="Click 'Inspect / Verify' on any skill." />
                ) : (
                  <>
                    <form onSubmit={handleAddEvidence} className="space-y-2">
                      <Select value={evType} onChange={(e) => setEvType(e.target.value)}>
                        <option value="project">Project</option>
                        <option value="github">GitHub Repository</option>
                        <option value="certificate">Certificate</option>
                        <option value="assessment">Assessment Score</option>
                        <option value="lab">Lab Work</option>
                        <option value="mentor_attestation">Mentor Attestation</option>
                      </Select>
                      <Input
                        placeholder="Source URL or reference ID"
                        value={evRef}
                        onChange={(e) => setEvRef(e.target.value)}
                        required
                      />
                      <Input
                        placeholder="Describe what this evidence proves"
                        value={evDesc}
                        onChange={(e) => setEvDesc(e.target.value)}
                        required
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm">Submit Evidence</Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void studentApi.requestSkillReview(selectedSkillId).then(() => loadDetails(selectedSkillId))}
                        >
                          Request Review
                        </Button>
                      </div>
                    </form>

                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold text-ink">Linked Evidence ({evidenceList.length})</p>
                      {evidenceList.map((e) => (
                        <div key={String(e.id)} className="rounded border border-border bg-background p-2 text-xs">
                          <span className="font-medium uppercase text-accent">{String(e.evidence_type)}</span> —{" "}
                          <span>{String(e.source_reference)}</span>
                          <p className="text-muted">{String(e.evidence_description)}</p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold text-ink">Verification History</p>
                      {historyList.map((h) => (
                        <div key={String(h.id)} className="rounded border border-border p-2 text-xs">
                          <div className="flex items-center justify-between">
                            <Badge variant={h.status === "verified" ? "success" : "neutral"}>
                              {String(h.status)}
                            </Badge>
                            <span className="text-[11px] text-muted">{String(h.rule_version)}</span>
                          </div>
                          <p className="mt-1 text-ink-secondary">{String(h.reason)}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </StudentShell>
  );
}
