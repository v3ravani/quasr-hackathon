"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Plus,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
} from "lucide-react";
import { CollegeShell } from "@/components/college/college-shell";
import {
  collegeApi,
  type CollegeProfile,
  type CollegeStudentRow,
} from "@/services/college-api";
import { Panel, StatCard, StatusPill } from "@/components/v2/data-display";
import {
  ChevronPipeline,
  DataTable,
  Heatmap,
  InsightList,
  Timeline,
  type HeatmapCell,
} from "@/components/v2/pipeline-and-lists";
import { PageHeader, Skeleton } from "@/components/v2/overlays-and-controls";

interface AiQueueRow {
  id: string;
  title: string;
  priority: string;
  explanation: string;
  status: string;
}

interface DriveRow {
  id: string;
  title: string;
  company_name?: string | null;
  drive_date?: string | null;
  status: string;
}

export default function CollegeDashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [college, setCollege] = useState<CollegeProfile | null>(null);
  const [students, setStudents] = useState<CollegeStudentRow[]>([]);
  const [drives, setDrives] = useState<DriveRow[]>([]);
  const [aiQueue, setAiQueue] = useState<AiQueueRow[]>([]);
  const [placementRatePct, setPlacementRatePct] = useState<number>(0);
  const [skillCoveragePct, setSkillCoveragePct] = useState<number>(0);
  const [offersCount, setOffersCount] = useState<number>(0);
  const [heatmapRows, setHeatmapRows] = useState<string[]>([]);
  const [heatmapCols, setHeatmapCols] = useState<string[]>([]);
  const [heatmapCells, setHeatmapCells] = useState<HeatmapCell[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, stuRes, analyticsRes, drivesRes, queueRes] =
        await Promise.allSettled([
          collegeApi.getProfile(),
          collegeApi.listStudents(),
          collegeApi.getAnalyticsOverview(),
          collegeApi.listDrives(),
          collegeApi.listAiQueue(),
        ]);

      if (profRes.status === "fulfilled") setCollege(profRes.value.data);
      if (stuRes.status === "fulfilled") setStudents(stuRes.value.data || []);
      if (drivesRes.status === "fulfilled") {
        setDrives((drivesRes.value.data as unknown as DriveRow[]) || []);
      }
      if (queueRes.status === "fulfilled") {
        setAiQueue((queueRes.value.data as unknown as AiQueueRow[]) || []);
      }

      if (analyticsRes.status === "fulfilled" && analyticsRes.value.data) {
        const a = analyticsRes.value.data as Record<string, unknown>;
        setPlacementRatePct(Math.round(Number(a.placement_rate_pct || 0)));
        setSkillCoveragePct(Math.round(Number(a.verified_skill_coverage_pct || 0)));
        setOffersCount(Number(a.offers_count || 0));

        const rawHeatmap = (a.skill_heatmap as Array<Record<string, unknown>>) || [];
        const cells: HeatmapCell[] = [];
        const rowsSet = new Set<string>();
        const colsSet = new Set<string>();
        for (const item of rawHeatmap) {
          const skillName = String(item.skill_name || "");
          const deptName = String(item.department_name || "");
          if (!skillName || !deptName) continue;
          rowsSet.add(skillName);
          colsSet.add(deptName);
          cells.push({
            row: skillName,
            col: deptName,
            valuePct: item.suppressed ? null : Math.round(Number(item.coverage_pct || 0)),
            suppressed: Boolean(item.suppressed),
          });
        }
        setHeatmapRows(Array.from(rowsSet).slice(0, 6));
        setHeatmapCols(Array.from(colsSet).slice(0, 6));
        setHeatmapCells(cells);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pendingApprovals = aiQueue.filter((item) => item.status === "pending");

  return (
    <CollegeShell collegeName={college?.name || "Tech University"}>
      <PageHeader
        greeting="Good morning, Placement Team"
        subtitle={`${college ? `${college.name} (${college.code}) · ` : ""}Institutional cohort readiness, industry skill gaps, and human-approved placement governance.`}
        actions={
          <>
            <Link
              href="/college/drives"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--v2-primary-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Drive</span>
            </Link>
            <Link
              href="/college/students"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Students</span>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Placement Rate"
          value={`${placementRatePct}%`}
          definition="Placed students divided by eligible students in active batches."
          hue="blue"
          loading={loading}
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Verified Skill Coverage"
          value={`${skillCoveragePct}%`}
          definition="Percentage of cohort students holding verified or evidence-linked skills."
          hue="green"
          loading={loading}
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Students Enrolled"
          value={students.length}
          definition="Total student records managed in this college tenant."
          hue="indigo"
          loading={loading}
        />
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Offers Recorded"
          value={offersCount}
          definition="Total recorded offers across published placement drives."
          hue="orange"
          loading={loading}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Cohort Skill Heatmap"
          icon={<Building2 className="h-4 w-4" />}
          actionLabel="Full Analytics"
          actionHref="/college/analytics"
          className="xl:col-span-2"
        >
          {loading ? (
            <Skeleton className="h-52" />
          ) : heatmapRows.length === 0 ? (
            <p className="py-6 text-xs text-[var(--v2-muted)]">
              Import cohort students and skill proofs to populate the small-cell-safe skill heatmap.
            </p>
          ) : (
            <Heatmap rows={heatmapRows} cols={heatmapCols} cells={heatmapCells} />
          )}
        </Panel>

        <Panel
          title="Placement Pipeline"
          icon={<TrendingUp className="h-4 w-4" />}
          actionLabel="Drives"
          actionHref="/college/drives"
        >
          <ChevronPipeline
            stages={[
              { label: "Registered", count: students.length },
              { label: "Eligible", count: students.length },
              { label: "Shortlisted", count: 0 },
              { label: "Interviewed", count: 0 },
              { label: "Selected", count: offersCount },
              { label: "Offers", count: offersCount },
            ]}
            conversionText={`${
              students.length > 0
                ? ((offersCount / students.length) * 100).toFixed(1)
                : "0"
            }% overall placement rate (${offersCount} / ${students.length})`}
            formulaNote="Offers recorded divided by registered cohort students."
          />
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Needs Your Approval"
          icon={<CheckCircle2 className="h-4 w-4" />}
          actionLabel="Review Queue"
          actionHref="/college/ai-queue"
        >
          <DataTable
            columns={[
              {
                key: "title",
                header: "Item",
                render: (item: AiQueueRow) => (
                  <span className="font-semibold text-[var(--v2-text)]">
                    {item.title}
                  </span>
                ),
              },
              {
                key: "priority",
                header: "Priority",
                render: (item: AiQueueRow) => (
                  <StatusPill
                    label={item.priority}
                    tone={item.priority === "High" ? "orange" : "blue"}
                  />
                ),
              },
            ]}
            rows={pendingApprovals.slice(0, 4)}
            keyExtractor={(r) => r.id}
            emptyMessage="No pending items in the approval queue."
          />
        </Panel>

        <Panel
          title="Upcoming Drives"
          icon={<Calendar className="h-4 w-4" />}
          actionLabel="All Drives"
          actionHref="/college/drives"
        >
          <Timeline
            items={drives.slice(0, 4).map((d) => ({
              id: d.id,
              title: d.title,
              subtitle: d.company_name || "Campus Placement Drive",
              dateLabel: d.drive_date
                ? new Date(d.drive_date).toLocaleDateString()
                : "TBD",
              statusLabel: d.status,
              statusTone: d.status === "published" ? "green" : "blue",
            }))}
          />
        </Panel>

        <Panel
          title="Suggested Insights"
          icon={<Sparkles className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="AI Queue"
          actionHref="/college/ai-queue"
        >
          <InsightList
            items={aiQueue.slice(0, 3).map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: item.explanation,
              icon: <Sparkles className="h-4 w-4" />,
              actionLabel: "Review",
              onAction: () => router.push("/college/ai-queue"),
            }))}
          />
        </Panel>
      </div>
    </CollegeShell>
  );
}
