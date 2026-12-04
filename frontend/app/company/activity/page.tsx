"use client";

import React, { useEffect, useState } from "react";
import { Activity, Bell, Download } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { DataTable } from "@/components/v2/pipeline-and-lists";
import { PageHeader, Skeleton, Toast } from "@/components/v2/overlays-and-controls";

interface ActivityRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  timestamp: string;
}

export default function CompanyActivityPage() {
  const [logs, setLogs] = useState<ActivityRow[]>([]);
  const [notifs, setNotifs] = useState<
    Array<{ id: string; title: string; detail: string; is_read: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [a, n] = await Promise.all([
        companyApi.listActivity(),
        companyApi.listNotifications(),
      ]);
      setLogs(a.data || []);
      setNotifs(n.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExportCsv = () => {
    const header = "timestamp,action,entity_type,entity_id\n";
    const body = logs
      .map(
        (l) =>
          `"${l.timestamp}","${l.action}","${l.entity_type}","${l.entity_id || ""}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "company-activity-audit.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToastMsg("Exported company activity CSV.");
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Analytics & Activity Audit"
        subtitle="Company-scoped audit trail and event notifications."
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Audit Timeline"
          icon={<Activity className="h-4 w-4" />}
          className="lg:col-span-2"
        >
          {loading ? (
            <Skeleton className="h-48" />
          ) : (
            <DataTable
              columns={[
                {
                  key: "action",
                  header: "Event",
                  render: (r: ActivityRow) => (
                    <span className="font-semibold text-[var(--v2-text)]">
                      {r.action}
                    </span>
                  ),
                },
                {
                  key: "entity",
                  header: "Entity",
                  render: (r: ActivityRow) => (
                    <StatusPill label={r.entity_type} tone="indigo" />
                  ),
                },
                {
                  key: "time",
                  header: "Timestamp",
                  align: "right",
                  render: (r: ActivityRow) => (
                    <span className="v2-tabular text-[var(--v2-muted)]">
                      {new Date(r.timestamp).toLocaleString()}
                    </span>
                  ),
                },
              ]}
              rows={logs}
              keyExtractor={(r) => r.id}
              emptyMessage="No audit events recorded yet."
            />
          )}
        </Panel>

        <Panel
          title="Notifications"
          icon={<Bell className="h-4 w-4" />}
          actionLabel="Mark all read"
          onAction={async () => {
            await companyApi.markAllNotificationsRead();
            await load();
            setToastMsg("All notifications marked read.");
          }}
        >
          {notifs.length === 0 ? (
            <p className="text-xs text-[var(--v2-muted)]">No notifications.</p>
          ) : (
            <ul className="space-y-2.5">
              {notifs.map((n) => (
                <li
                  key={n.id}
                  className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[var(--v2-text)]">{n.title}</p>
                    {!n.is_read ? <StatusPill label="Unread" tone="blue" /> : null}
                  </div>
                  <p className="mt-1 text-[var(--v2-muted)]">{n.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
