"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel } from "@/components/v2/data-display";
import { Timeline } from "@/components/v2/pipeline-and-lists";
import { PageHeader, Skeleton } from "@/components/v2/overlays-and-controls";

export default function CompanyDrivesPage() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<
    Array<{ id: string; title: string; event_type: string; start_at: string; location?: string | null }>
  >([]);

  useEffect(() => {
    companyApi
      .getToday()
      .then((res) => setEvents(res.data?.your_day || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CompanyShell>
      <PageHeader
        greeting="Campus Drives & Calendar"
        subtitle="Read-only schedule of campus drives and calendar events linked from Stage 4."
        actions={
          <Link
            href="/company/colleges"
            className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
          >
            Manage College Access
          </Link>
        }
      />

      <Panel title="Scheduled Campus Events" icon={<Calendar className="h-4 w-4" />}>
        {loading ? (
          <Skeleton className="h-40" />
        ) : (
          <Timeline
            items={events.map((ev) => ({
              id: ev.id,
              title: ev.title,
              subtitle: ev.location || ev.event_type,
              dateLabel: new Date(ev.start_at).toLocaleDateString(),
              statusLabel: ev.event_type,
              statusTone: "blue",
            }))}
          />
        )}
      </Panel>
    </CompanyShell>
  );
}
