"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  Bot,
  Briefcase,
  Calendar,
  FileText,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Trophy,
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

interface InterventionRow {
  id: string;
  title: string;
  target_skill?: string | null;
  status: string;
}

export default function CollegeDashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [college, setCollege] = useState<CollegeProfile | null>(null);
  const [students, setStudents] = useState<CollegeStudentRow[]>([]);
  const [drives, setDrives] = useState<DriveRow[]>([]);
  const [aiQueue, setAiQueue] = useState<AiQueueRow[]>([]);
  const [interventions, setInterventions] = useState<InterventionRow[]>([]);
  const [placementRatePct, setPlacementRatePct] = useState<number>(0);
  const [skillCoveragePct, setSkillCoveragePct] = useState<number>(0);
  const [offersCount, setOffersCount] = useState<number>(0);
  const [heatmapRows, setHeatmapRows] = useState<string[]>([]);
  const [heatmapCols, setHeatmapCols] = useState<string[]>([]);
  const [heatmapCells, setHeatmapCells] = useState<HeatmapCell[]>([]);
  const [skillGaps, setSkillGaps] = useState<Array<{ skill: string; demand: number; coverage: number }>>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, stuRes, analyticsRes, intRes, drivesRes, queueRes] =
        await Promise.allSettled([
          collegeApi.getProfile(),
          collegeApi.listStudents(),
          collegeApi.getAnalyticsOverview(),
          collegeApi.listInterventions(),
          collegeApi.listDrives(),
          collegeApi.listAiQueue(),
        ]);

      if (profRes.status === "fulfilled") setCollege(profRes.value.data);
      if (stuRes.status === "fulfilled") setStudents(stuRes.value.data || []);
      if (intRes.status === "fulfilled") {
        setInterventions((intRes.value.data as unknown as InterventionRow[]) || []);
      }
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

        const rawGaps = (a.industry_gaps as Array<Record<string, unknown>>) || [];
        setSkillGaps(
          rawGaps.slice(0, 4).map((g) => ({
            skill: String(g.skill_name || ""),
            demand: Math.round(Number(g.demand_pct || 0)),
            coverage: Math.round(Number(g.coverage_pct || 0)),
          }))
        );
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
        subtitle={`${college ? `${college.name} (${college.code}) · ` : ""}Your institutional placement intelligence at a glance.`}
        actions={
          <Link
            href="/college/reports"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[var(--v2-primary-hover)]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Generate Institutional Report</span>
          </Link>
        }
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Students Enrolled"
          value={students.length}
          definition="Total student records managed in this college tenant."
          hue="blue"
          loading={loading}
        />
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label="Placement Rate"
          value={`${placementRatePct}%`}
          definition="Placed students divided by eligible students in active batches."
          hue="green"
          loading={loading}
        />
        <StatCard
          icon={<ShieldCheck className="h-5 w-5" />}
          label="Verified Skill Coverage"
          value={`${skillCoveragePct}%`}
          definition="Percentage of cohort students holding verified or evidence-linked skills."
          hue="indigo"
          loading={loading}
        />
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Offers Received"
          value={offersCount}
          definition="Total recorded offers across published placement drives."
          hue="orange"
          loading={loading}
        />
      </div>

      {/* Middle Row: Batch Skill Coverage (5) + Industry Skill Gaps (3) + Predictive Analytics (4) */}
      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Panel
          title="Batch Skill Coverage"
          icon={<BarChart3 className="h-4 w-4" />}
          actionLabel="Full Analytics"
          actionHref="/college/analytics"
          className="xl:col-span-5"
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
          title="Industry Skill Gaps"
          icon={<Lightbulb className="h-4 w-4 text-[var(--v2-orange)]" />}
          actionLabel="Details"
          actionHref="/college/intelligence"
          className="xl:col-span-3"
        >
          {skillGaps.length === 0 ? (
            <p className="py-4 text-xs text-[var(--v2-muted)]">
              Analyze industry job descriptions in Industry Intelligence to surface demand vs cohort coverage gaps.
            </p>
          ) : (
            <div className="space-y-3">
              {skillGaps.map((g) => (
                <div key={g.skill} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-[var(--v2-text)]">{g.skill}</span>
                    <span className="v2-tabular text-[11px] text-[var(--v2-muted)]">
                      {g.demand}% / {g.coverage}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-[var(--v2-primary)]" style={{ width: `${g.demand}%` }} />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-[var(--v2-red)]" style={{ width: `${g.coverage}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Predictive Placement Analytics"
          icon={<BarChart3 className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="View Report"
          actionHref="/college/predictions"
          className="xl:col-span-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-4">
              <div>
                <p className="text-[11px] font-semibold text-[var(--v2-muted)]">Forecast Rate</p>
                <p className="v2-tabular text-2xl font-bold text-[var(--v2-text)]">
                  {placementRatePct}%
                </p>
              </div>
              <StatusPill label="Advisory Estimate" tone="indigo" />
            </div>

            <Link
              href="/college/ai-queue"
              className="flex items-center justify-between rounded-[10px] border border-[#F5B7B9] bg-[var(--v2-red-soft)] px-3 py-2 text-xs font-semibold text-[#991B1B]"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{pendingApprovals.length} pending item(s) for officer review</span>
              </span>
              <span>Review →</span>
            </Link>

            <p className="text-[11px] text-[var(--v2-muted)]">
              AI projections are advisory estimates requiring officer review—not confirmed placement outcomes.
            </p>
          </div>
        </Panel>
      </div>

      {/* Bottom Row: Student Interventions (4) + Placement Drives & Calendar (4) + AI Approval Centre (4) */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Panel
          title="Student Interventions"
          icon={<Users className="h-4 w-4" />}
          actionLabel="Students"
          actionHref="/college/students"
        >
          <DataTable
            columns={[
              {
                key: "title",
                header: "Intervention",
                render: (row: InterventionRow) => (
                  <span className="font-semibold text-[var(--v2-text)]">{row.title}</span>
                ),
              },
              {
                key: "status",
                header: "Status",
                align: "right",
                render: (row: InterventionRow) => (
                  <StatusPill
                    label={row.status}
                    tone={row.status === "completed" ? "green" : "blue"}
                  />
                ),
              },
            ]}
            rows={interventions.slice(0, 4)}
            keyExtractor={(r) => r.id}
            emptyMessage="No active cohort interventions."
          />
        </Panel>

        <Panel
          title="Placement Drives & Calendar"
          icon={<Calendar className="h-4 w-4" />}
          actionLabel="All Drives"
          actionHref="/college/drives"
        >
          <Timeline
            items={drives.slice(0, 4).map((d) => ({
              id: d.id,
              title: d.title,
              subtitle: d.company_name || "Campus Placement Drive",
              dateLabel: d.drive_date ? new Date(d.drive_date).toLocaleDateString() : "TBD",
              statusLabel: d.status,
              statusTone: d.status === "published" ? "green" : "blue",
            }))}
          />
        </Panel>

        <Panel
          title="AI Approval Centre"
          icon={<Bot className="h-4 w-4 text-[var(--v2-indigo)]" />}
          actionLabel="Open Queue"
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
