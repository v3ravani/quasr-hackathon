"use client";

import React, { useEffect, useState } from "react";
import { Trash2, UserPlus, Users } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { DataTable } from "@/components/v2/pipeline-and-lists";
import { Banner, PageHeader, Skeleton, Toast } from "@/components/v2/overlays-and-controls";

interface MemberRow {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  status: string;
}

export default function CompanyTeamPage() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("recruiter");
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setMembers((await companyApi.listMembers()).data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load members");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return;
    try {
      await companyApi.inviteMember(email.trim(), role);
      setEmail("");
      setToastMsg("Invitation created with single-use expiring token.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    }
  };

  const handleRemove = async (memberId: string) => {
    setError(null);
    try {
      await companyApi.removeMember(memberId);
      await load();
      setToastMsg("Team member removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot remove member");
    }
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Team & Permissions"
        subtitle="Manage recruiters, company admins, and viewers. The last owner cannot be removed."
      />

      {error ? (
        <div className="mb-4">
          <Banner tone="error" title="Team action blocked" description={error} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Invite Member" icon={<UserPlus className="h-4 w-4" />}>
          <form onSubmit={handleInvite} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@company.io"
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
              >
                <option value="company_admin">Company Admin</option>
                <option value="recruiter">Recruiter</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Send Invitation
            </button>
          </form>
        </Panel>

        <Panel
          title="Active Team Members"
          icon={<Users className="h-4 w-4" />}
          className="lg:col-span-2"
        >
          {loading ? (
            <Skeleton className="h-40" />
          ) : (
            <DataTable
              columns={[
                {
                  key: "member",
                  header: "Member",
                  render: (m: MemberRow) => (
                    <div>
                      <p className="font-bold text-[var(--v2-text)]">{m.full_name}</p>
                      <p className="text-[11px] text-[var(--v2-muted)]">{m.email}</p>
                    </div>
                  ),
                },
                {
                  key: "role",
                  header: "Role",
                  render: (m: MemberRow) => <StatusPill label={m.role} tone="blue" />,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (m: MemberRow) => (
                    <StatusPill
                      label={m.status}
                      tone={m.status === "active" ? "green" : "neutral"}
                    />
                  ),
                },
                {
                  key: "action",
                  header: "Remove",
                  align: "right",
                  render: (m: MemberRow) => (
                    <button
                      type="button"
                      aria-label={`Remove ${m.full_name}`}
                      onClick={() => handleRemove(m.id)}
                      className="rounded p-1.5 text-[var(--v2-red)] hover:bg-[var(--v2-red-soft)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ),
                },
              ]}
              rows={members}
              keyExtractor={(m) => m.id}
            />
          )}
        </Panel>
      </div>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
