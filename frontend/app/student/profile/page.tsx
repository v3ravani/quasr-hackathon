"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentProfilePage() {
  const [profile, setProfile] = React.useState<Record<string, unknown> | null>(null);
  const [academics, setAcademics] = React.useState<Array<Record<string, unknown>>>([]);
  const [projects, setProjects] = React.useState<Array<Record<string, unknown>>>([]);
  const [certificates, setCertificates] = React.useState<Array<Record<string, unknown>>>([]);
  const [experiences, setExperiences] = React.useState<Array<Record<string, unknown>>>([]);
  const [achievements, setAchievements] = React.useState<Array<Record<string, unknown>>>([]);
  const [links, setLinks] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Personal form
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [location, setLocation] = React.useState("");

  // Academic form
  const [qual, setQual] = React.useState("B.Tech");
  const [inst, setInst] = React.useState("");
  const [score, setScore] = React.useState("8.5");
  const [scale, setScale] = React.useState("CGPA_10");
  const [backlogs, setBacklogs] = React.useState("0");

  // Project form
  const [projTitle, setProjTitle] = React.useState("");
  const [projDesc, setProjDesc] = React.useState("");
  const [projTech, setProjTech] = React.useState("");
  const [projRepo, setProjRepo] = React.useState("");

  // Certificate form
  const [certTitle, setCertTitle] = React.useState("");
  const [certIssuer, setCertIssuer] = React.useState("");

  // Experience form
  const [expOrg, setExpOrg] = React.useState("");
  const [expRole, setExpRole] = React.useState("");
  const [expDesc, setExpDesc] = React.useState("");
  const [expStart, setExpStart] = React.useState("2025-05-01");

  // Achievement & Link forms
  const [achTitle, setAchTitle] = React.useState("");
  const [achDesc, setAchDesc] = React.useState("");
  const [linkPlatform, setLinkPlatform] = React.useState("LinkedIn");
  const [linkUrl, setLinkUrl] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, ac, pr, ce, ex, ach, ln] = await Promise.all([
        studentApi.getProfile(),
        studentApi.listAcademics(),
        studentApi.listProjects(),
        studentApi.listCertificates(),
        studentApi.listExperiences(),
        studentApi.listAchievements(),
        studentApi.listLinks(),
      ]);
      setProfile(p.data);
      setFullName(String(p.data.full_name || ""));
      setPhone(String(p.data.phone || ""));
      setLocation(String(p.data.location || ""));
      setAcademics(ac.data);
      setProjects(pr.data);
      setCertificates(ce.data);
      setExperiences(ex.data);
      setAchievements(ach.data);
      setLinks(ln.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await studentApi.updateProfile({ full_name: fullName, phone, location });
      setMessage("Personal details updated.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update personal details");
    }
  };

  const handleAddAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addAcademic({
        qualification: qual,
        institution: inst,
        score: Number(score),
        grading_scale: scale,
        active_backlogs: Number(backlogs),
        is_current: true,
      });
      setInst("");
      setMessage("Academic record added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add academic record");
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addProject({
        title: projTitle,
        description: projDesc,
        technologies: projTech.split(",").map((s) => s.trim()).filter(Boolean),
        repository_url: projRepo || null,
      });
      setProjTitle("");
      setProjDesc("");
      setProjTech("");
      setProjRepo("");
      setMessage("Project added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add project");
    }
  };

  const handleAddCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addCertificate({ title: certTitle, issuer: certIssuer });
      setCertTitle("");
      setCertIssuer("");
      setMessage("Certificate added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add certificate");
    }
  };

  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addExperience({
        organization: expOrg,
        role: expRole,
        description: expDesc,
        start_date: expStart,
      });
      setExpOrg("");
      setExpRole("");
      setExpDesc("");
      setMessage("Experience added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add experience");
    }
  };

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addAchievement({ title: achTitle, description: achDesc });
      setAchTitle("");
      setAchDesc("");
      setMessage("Achievement added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add achievement");
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await studentApi.addLink({ platform_name: linkPlatform, url: linkUrl });
      setLinkUrl("");
      setMessage("Professional link added.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add link");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > My Profile"
          title="My Placement Profile"
          description="Structured profile stored in SQLite. Used directly for resume generation and eligibility checks."
          actions={
            profile ? (
              <Badge variant="info">
                Completeness: {String(profile.profile_completion ?? 0)}%
              </Badge>
            ) : null
          }
        />

        {loading ? <LoadingState label="Loading profile sections..." /> : null}
        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}

        {!loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Personal Info */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Identity and contact details</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSavePersonal} className="space-y-3">
                  <div>
                    <label htmlFor="pf-name" className="mb-1 block text-xs font-medium">Full Name</label>
                    <Input id="pf-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pf-phone" className="mb-1 block text-xs font-medium">Phone</label>
                      <Input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="pf-loc" className="mb-1 block text-xs font-medium">Location</label>
                      <Input id="pf-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
                    </div>
                  </div>
                  <Button type="submit" size="sm">Save Personal Details</Button>
                </form>
              </CardContent>
            </Card>

            {/* Academic Records */}
            <Card>
              <CardHeader>
                <CardTitle>Academic Information</CardTitle>
                <CardDescription>CGPA, percentages, and active backlogs</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddAcademic} className="grid gap-2 sm:grid-cols-2">
                  <Input placeholder="Qualification (e.g. B.Tech CSE)" value={qual} onChange={(e) => setQual(e.target.value)} required />
                  <Input placeholder="Institution" value={inst} onChange={(e) => setInst(e.target.value)} required />
                  <Input type="number" step="0.01" placeholder="Score / CGPA" value={score} onChange={(e) => setScore(e.target.value)} required />
                  <Select value={scale} onChange={(e) => setScale(e.target.value)}>
                    <option value="CGPA_10">CGPA (10-point)</option>
                    <option value="CGPA_4">CGPA (4-point)</option>
                    <option value="PERCENTAGE">Percentage</option>
                  </Select>
                  <Input type="number" min={0} placeholder="Active backlogs" value={backlogs} onChange={(e) => setBacklogs(e.target.value)} />
                  <Button type="submit" size="sm">Add Academic Record</Button>
                </form>
                {academics.length === 0 ? (
                  <EmptyState title="No academic records" description="Add your current degree and CGPA." />
                ) : (
                  <ul className="space-y-2 text-xs">
                    {academics.map((a) => (
                      <li key={String(a.id)} className="flex items-center justify-between rounded border border-border px-3 py-2">
                        <span>
                          <strong>{String(a.qualification)}</strong> — {String(a.institution)} ({String(a.score)} {String(a.grading_scale)}, Backlogs: {String(a.active_backlogs)})
                        </span>
                        <button type="button" aria-label="Delete academic record" onClick={() => void studentApi.deleteAcademic(String(a.id)).then(loadData)} className="text-muted hover:text-red-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Projects */}
            <Card>
              <CardHeader>
                <CardTitle>Projects</CardTitle>
                <CardDescription>Manual or GitHub-imported technical projects</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddProject} className="space-y-2">
                  <Input placeholder="Project title" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} required />
                  <Input placeholder="Description (min 5 chars)" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} required />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input placeholder="Technologies (comma-separated)" value={projTech} onChange={(e) => setProjTech(e.target.value)} />
                    <Input placeholder="Repository URL (optional)" value={projRepo} onChange={(e) => setProjRepo(e.target.value)} />
                  </div>
                  <Button type="submit" size="sm">Add Project</Button>
                </form>
                {projects.length === 0 ? (
                  <EmptyState title="No projects added" description="Add projects or sync public GitHub repos." />
                ) : (
                  <ul className="space-y-2 text-xs">
                    {projects.map((p) => (
                      <li key={String(p.id)} className="flex items-start justify-between rounded border border-border px-3 py-2">
                        <div>
                          <p className="font-semibold text-ink">{String(p.title)}</p>
                          <p className="text-muted">{String(p.description)}</p>
                        </div>
                        <button type="button" aria-label="Delete project" onClick={() => void studentApi.deleteProject(String(p.id)).then(loadData)} className="text-muted hover:text-red-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Certificates & Internships */}
            <Card>
              <CardHeader>
                <CardTitle>Certificates & Internships</CardTitle>
                <CardDescription>Supporting credentials and work experience</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <form onSubmit={handleAddCertificate} className="grid gap-2 sm:grid-cols-3">
                  <Input placeholder="Certificate title" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} required />
                  <Input placeholder="Issuer" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} required />
                  <Button type="submit" size="sm">Add Certificate</Button>
                </form>
                {certificates.map((c) => (
                  <div key={String(c.id)} className="flex items-center justify-between rounded border border-border px-3 py-1.5 text-xs">
                    <span>{String(c.title)} — {String(c.issuer)}</span>
                    <button type="button" aria-label="Delete certificate" onClick={() => void studentApi.deleteCertificate(String(c.id)).then(loadData)} className="text-muted hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <form onSubmit={handleAddExperience} className="space-y-2 border-t border-border pt-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Input placeholder="Organization" value={expOrg} onChange={(e) => setExpOrg(e.target.value)} required />
                    <Input placeholder="Role" value={expRole} onChange={(e) => setExpRole(e.target.value)} required />
                    <Input type="date" value={expStart} onChange={(e) => setExpStart(e.target.value)} required />
                  </div>
                  <div className="flex gap-2">
                    <Input placeholder="Key responsibilities" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} required />
                    <Button type="submit" size="sm">Add Experience</Button>
                  </div>
                </form>
                {experiences.map((ex) => (
                  <div key={String(ex.id)} className="flex items-center justify-between rounded border border-border px-3 py-1.5 text-xs">
                    <span>{String(ex.role)} at {String(ex.organization)}</span>
                    <button type="button" aria-label="Delete experience" onClick={() => void studentApi.deleteExperience(String(ex.id)).then(loadData)} className="text-muted hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Achievements & Links */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Achievements & Professional Links</CardTitle>
                <CardDescription>Hackathons, awards, LinkedIn, and portfolio links</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <form onSubmit={handleAddAchievement} className="space-y-2">
                    <Input placeholder="Achievement title" value={achTitle} onChange={(e) => setAchTitle(e.target.value)} required />
                    <div className="flex gap-2">
                      <Input placeholder="Details" value={achDesc} onChange={(e) => setAchDesc(e.target.value)} required />
                      <Button type="submit" size="sm">Add</Button>
                    </div>
                  </form>
                  {achievements.map((a) => (
                    <div key={String(a.id)} className="flex items-center justify-between rounded border border-border px-3 py-1.5 text-xs">
                      <span>{String(a.title)}</span>
                      <button type="button" aria-label="Delete achievement" onClick={() => void studentApi.deleteAchievement(String(a.id)).then(loadData)} className="text-muted hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <form onSubmit={handleAddLink} className="flex gap-2">
                    <Select value={linkPlatform} onChange={(e) => setLinkPlatform(e.target.value)} className="w-36">
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="Portfolio">Portfolio</option>
                      <option value="GitHub">GitHub</option>
                      <option value="Blog">Blog</option>
                    </Select>
                    <Input placeholder="https://..." value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} required />
                    <Button type="submit" size="sm">Add</Button>
                  </form>
                  {links.map((l) => (
                    <div key={String(l.id)} className="flex items-center justify-between rounded border border-border px-3 py-1.5 text-xs">
                      <span><strong>{String(l.platform_name)}:</strong> {String(l.url)}</span>
                      <button type="button" aria-label="Delete link" onClick={() => void studentApi.deleteLink(String(l.id)).then(loadData)} className="text-muted hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
