"use client";

import React, { useState } from "react";
import { notFound } from "next/navigation";
import { Briefcase, CheckCircle2, Sparkles, TrendingUp, Users } from "lucide-react";
import { AppShell } from "@/components/v2/app-shell";
import {
  Avatar,
  Panel,
  ProgressRing,
  StatCard,
  StatusPill,
  SuggestedBadge,
  Tag,
} from "@/components/v2/data-display";
import { SkillChip, SkillProofLegend } from "@/components/v2/skill-chip";
import { CandidateCard } from "@/components/v2/candidate-card";
import {
  ChevronPipeline,
  DataTable,
  Heatmap,
  InsightList,
  Timeline,
} from "@/components/v2/pipeline-and-lists";
import {
  Banner,
  Drawer,
  EmptyState,
  PageHeader,
  Skeleton,
  Stepper,
  Tabs,
} from "@/components/v2/overlays-and-controls";

export default function DesignSystemV2Page() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [tab, setTab] = useState("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <AppShell
      role="company"
      orgName="Design System v2"
      orgSubtitle="Shared Token Preview"
      userName="Reviewer"
      userRoleLabel="Design QA"
      promoTitle="Verified Tokens"
      promoDescription="Shared across Company, College, and Student dashboards."
      aiInsightsHref="/dev/design-system"
      aiInsightsCount={2}
    >
      <PageHeader
        greeting="Design System v2"
        subtitle="All tokens, proof-state skill chips, pipeline, cards, and interactive states."
        actions={
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="min-h-[40px] rounded-[10px] bg-[var(--v2-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Open Sample Drawer
          </button>
        }
      />

      <div className="mb-6">
        <Tabs
          items={[
            { key: "overview", label: "Tokens & KPIs" },
            { key: "cards", label: "Cards & Chips" },
            { key: "states", label: "States & Tables" },
          ]}
          activeKey={tab}
          onChange={setTab}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Active Job Roles"
          value={12}
          definition="Published roles owned by the company"
          hue="blue"
          deltaPct={20}
          sparkline={[4, 6, 8, 12]}
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Candidates in Access"
          value={128}
          definition="Consented students inside approved college grants"
          hue="green"
          deltaPct={null}
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Shortlisted"
          value={24}
          definition="Candidates added to company shortlists"
          hue="indigo"
          deltaPct={18}
          sparkline={[10, 14, 19, 24]}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Offers Recorded"
          value={8}
          definition="Recorded offers from Stage 4 drives"
          hue="orange"
          loading={false}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Proof-State Skill Chips"
          className="lg:col-span-2"
          headerExtra={<SkillProofLegend />}
        >
          <div className="flex flex-wrap gap-2">
            <SkillChip name="Python" state="verified" evidenceCount={4} verifiedAt="2026-11-10" />
            <SkillChip name="SQL" state="evidence_linked" evidenceCount={2} />
            <SkillChip name="Docker" state="observed" evidenceCount={1} />
            <SkillChip name="Kubernetes" state="claimed" />
            <SkillChip name="Java" state="expired" expiresAt="2026-09-01" />
            <SkillChip name="System Design" state="missing" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <CandidateCard
              name="Aarav Sharma"
              branchAndBatch="CSE · 2026"
              verifiedRequiredCount={4}
              totalRequiredCount={5}
              skills={[
                { name: "Python", state: "verified", evidenceCount: 3 },
                { name: "SQL", state: "evidence_linked", evidenceCount: 2 },
                { name: "FastAPI", state: "observed", evidenceCount: 1 },
                { name: "Docker", state: "claimed" },
              ]}
              githubUrl="https://github.com/example"
              ruleTags={[
                {
                  label: "4/5 required verified",
                  rule: "Candidate holds verified or evidence-linked proof for 4 of 5 required skills.",
                },
              ]}
              matchedCount={4}
              missingCount={1}
              breakdown={[
                { skill: "Python", state: "verified", evidenceCount: 3 },
                { skill: "SQL", state: "evidence_linked", evidenceCount: 2 },
                { skill: "System Design", state: "missing", evidenceCount: 0 },
              ]}
              onViewProfile={() => setDrawerOpen(true)}
              onShortlist={() => {}}
            />

            <div className="space-y-3">
              <Banner
                tone="warning"
                title="Verification pending"
                description="Publishing roles and requesting college access unlocks after admin review."
              />
              <EmptyState
                title="No shortlists yet"
                description="Create a shortlist for a published role to compare 2–4 candidates side by side."
              />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        </Panel>

        <Panel title="Pipeline & Insights">
          <ChevronPipeline
            stages={[
              { label: "Discovered", count: 128 },
              { label: "Shortlisted", count: 24 },
              { label: "Assessment", count: 18 },
              { label: "Interview", count: 12 },
              { label: "Selected", count: 9 },
              { label: "Offers", count: 8 },
            ]}
            conversionText="6.3% overall conversion rate (8 / 128)"
            formulaNote="Offers recorded divided by candidates in your access"
          />

          <div className="mt-5">
            <InsightList
              items={[
                {
                  id: "1",
                  title: "Docker demand rising",
                  subtitle: "14% higher requirement in recent JDs",
                  icon: <Sparkles className="h-4 w-4" />,
                  evidenceWindow: "Last 30 days",
                },
              ]}
            />
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Timeline & Stepper">
          <Stepper steps={["Draft", "Review", "Published"]} currentIndex={1} />
          <div className="mt-4">
            <Timeline
              items={[
                {
                  id: "t1",
                  title: "Tech University",
                  subtitle: "Backend Developer Drive",
                  dateLabel: "Dec 14, 2026",
                  statusLabel: "Scheduled",
                  statusTone: "blue",
                },
              ]}
            />
          </div>
        </Panel>

        <Panel title="Heatmap & Table">
          <Heatmap
            rows={["Python", "SQL"]}
            cols={["CSE", "IT"]}
            cells={[
              { row: "Python", col: "CSE", valuePct: 82 },
              { row: "Python", col: "IT", valuePct: 74 },
              { row: "SQL", col: "CSE", valuePct: 68 },
              { row: "SQL", col: "IT", valuePct: null, suppressed: true },
            ]}
          />
          <div className="mt-4">
            <DataTable
              columns={[
                { key: "role", header: "Role", render: (r: { role: string; status: string }) => r.role },
                { key: "status", header: "Status", render: (r: { role: string; status: string }) => <StatusPill label={r.status} tone="green" /> },
              ]}
              rows={[{ role: "Backend Developer", status: "Active" }]}
              keyExtractor={(r) => r.role}
            />
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Avatar name="Rahul Jain" />
        <ProgressRing numerator={4} denominator={5} />
        <Tag label="Evidence < 90d" rule="Latest proof verified within 90 days." />
        <SuggestedBadge />
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Sample Candidate Dossier"
        subtitle="Access logged · Grant expires Dec 31, 2026"
      >
        <p className="text-xs text-[var(--v2-muted)]">
          Evidence trail and provenance details appear here.
        </p>
      </Drawer>
    </AppShell>
  );
}
