"use client";

import * as React from "react";
import { Search, UserPlus } from "lucide-react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { collegeApi, type CollegeStaffRow, type CollegeStudentRow } from "@/services/college-api";

export default function CollegeStudentsPage() {
  const [students, setStudents] = React.useState<CollegeStudentRow[]>([]);
  const [staff, setStaff] = React.useState<CollegeStaffRow[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("faculty");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setQuery(q);
    }
  }, []);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, stRes] = await Promise.all([
        collegeApi.listStudents(),
        collegeApi.listStaff().catch(() => ({ data: [] as CollegeStaffRow[] })),
      ]);
      setStudents(sRes.data);
      setStaff(stRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load college students");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.inviteStaff({ email: inviteEmail, role: inviteRole });
      setInviteEmail("");
      setMessage("Staff invitation created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite staff");
    }
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      `${s.student_number} ${s.location || ""}`.toLowerCase().includes(q)
    );
  }, [students, query]);

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Students & Cohorts"
          title="Students, Cohorts & Staff"
          description="Tenant-isolated student directory and role-scoped institutional staff management."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading students and staff..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Enrolled Students ({filtered.length})</CardTitle>
                  <CardDescription>Live records from GET /api/v1/college/students</CardDescription>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    placeholder="Search roll no or location..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {filtered.length === 0 ? (
                  <EmptyState
                    title="No Students Found"
                    description="No student profiles match the current filter in this college tenant."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-subtle text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Student Number</th>
                          <th className="px-3 py-2 font-medium">Location</th>
                          <th className="px-3 py-2 font-medium">Department ID</th>
                          <th className="px-3 py-2 font-medium">Batch ID</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filtered.map((s) => (
                          <tr key={s.id} className="hover:bg-background">
                            <td className="px-3 py-2.5 font-semibold text-ink">{s.student_number}</td>
                            <td className="px-3 py-2.5 text-ink-secondary">{s.location || "—"}</td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-muted">
                              {s.department_id ? s.department_id.slice(0, 8) : "—"}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-muted">
                              {s.batch_id ? s.batch_id.slice(0, 8) : "—"}
                            </td>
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
                <CardTitle>Institutional Staff</CardTitle>
                <CardDescription>Invite coordinators, faculty, or viewers</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleInviteStaff} className="space-y-2">
                  <Input
                    type="email"
                    placeholder="staff@college.edu"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                  <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                    <option value="tpo">TPO</option>
                    <option value="placement_coordinator">Placement Coordinator</option>
                    <option value="faculty">Faculty</option>
                    <option value="college_viewer">College Viewer</option>
                  </Select>
                  <Button type="submit" size="sm" className="w-full">
                    <UserPlus className="h-3.5 w-3.5" /> Invite Staff
                  </Button>
                </form>

                <div className="space-y-2 border-t border-border pt-3 text-xs">
                  {staff.length === 0 ? (
                    <p className="text-muted">No staff records visible for current role.</p>
                  ) : (
                    staff.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between rounded-md border border-border px-2.5 py-2"
                      >
                        <span className="font-medium capitalize text-ink">{st.role}</span>
                        <Badge variant="success">{st.status}</Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </CollegeShell>
  );
}
