"use client";

import * as React from "react";
import { V2Banner, V2Button, V2Input, V2Select, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi } from "@/services/company-api";

export default function CompanyTeamPage() {
  const [members, setMembers] = React.useState<
    Array<{ id: string; user_id: string; email: string; full_name: string; role: string; status: string }>
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("recruiter");
  const [toast, setToast] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await companyApi.listMembers();
      setMembers(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setToast(null);
    try {
      const res = await companyApi.inviteMember(email, role);
      setEmail("");
      setToast(`Invitation created (token: ${res.data.token})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite member");
    }
  };

  const handleRemove = async (id: string) => {
    setError(null);
    setToast(null);
    try {
      await companyApi.removeMember(id);
      setToast("Member removed");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot remove member");
    }
  };

  return (
    <WorkbenchShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-v2-ink">Team &amp; invitations</h1>
          <p className="text-xs text-v2-ink-secondary">
            Manage recruiters, hiring managers, and viewers. The last company admin cannot be removed.
          </p>
        </div>

        {toast ? <V2Banner tone="viridian" title={toast} message="Single-use expiring invitation token generated." /> : null}
        {error ? <V2Banner tone="stamp" title="Team action failed" message={error} /> : null}

        <form onSubmit={handleInvite} className="flex flex-wrap items-end gap-3 rounded-[2px] border border-v2-border bg-v2-sheet p-4">
          <div className="space-y-1">
            <label htmlFor="invite-email" className="block text-xs font-medium text-v2-ink">Work email</label>
            <V2Input
              id="invite-email"
              type="email"
              required
              placeholder="recruiter@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-64"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="invite-role" className="block text-xs font-medium text-v2-ink">Role</label>
            <V2Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value)} className="w-44">
              <option value="recruiter">Recruiter</option>
              <option value="hiring_manager">Hiring manager</option>
              <option value="company_admin">Company admin</option>
              <option value="company_viewer">Viewer</option>
            </V2Select>
          </div>
          <V2Button type="submit">Send invitation</V2Button>
        </form>

        {loading ? <V2Skeleton rows={3} /> : null}
        {!loading ? (
          <ul className="divide-y divide-v2-border rounded-[2px] border border-v2-border bg-v2-sheet">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="text-sm font-semibold text-v2-ink">{m.full_name}</p>
                  <p className="text-v2-ink-secondary">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <V2Tag tone="neutral">{m.role}</V2Tag>
                  <V2Button variant="ghost" size="sm" onClick={() => void handleRemove(m.id)}>
                    Remove
                  </V2Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
