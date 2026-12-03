"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { EvidenceDrawer } from "@/components/v2/evidence-drawer";
import {
  CoverageStrip,
  ProofGlyph,
  ProofLegend,
  type SkillProofSegment,
} from "@/components/v2/proof-strip";
import {
  V2Banner,
  V2Button,
  V2EmptyState,
  V2Input,
  V2Select,
  V2Skeleton,
  V2Tag,
} from "@/components/v2/primitives";

const SAMPLE_SEGMENTS: SkillProofSegment[] = [
  {
    skill_name: "Python",
    requirement_type: "required",
    state: "verified",
    evidence_count: 2,
    verified_at: "2026-11-28",
    expires_at: "2027-08-14",
    evidence_summary: ["Repository: 143 commits across 3 repos", "Assessment: 18/20 machine test"],
  },
  {
    skill_name: "PostgreSQL",
    requirement_type: "required",
    state: "evidence_linked",
    evidence_count: 1,
    evidence_summary: ["Project: Schema migration lab"],
  },
  {
    skill_name: "FastAPI",
    requirement_type: "required",
    state: "observed",
    evidence_count: 1,
  },
  {
    skill_name: "Docker",
    requirement_type: "required",
    state: "claimed",
    evidence_count: 0,
  },
  {
    skill_name: "Redis",
    requirement_type: "required",
    state: "expired",
    evidence_count: 1,
    expires_at: "2026-09-01",
  },
  {
    skill_name: "Kubernetes",
    requirement_type: "preferred",
    state: "missing",
    evidence_count: 0,
  },
];

export default function DesignSystemV2Page() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [selected, setSelected] = React.useState<SkillProofSegment | null>(null);

  return (
    <div className="v2-surface min-h-[100dvh] p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="border-b border-v2-border pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-v2-ink">
            Design System v2 — Proof weight
          </h1>
          <p className="mt-1 text-sm text-v2-ink-secondary">
            Dev-only primitive showcase for the Stage 5 Company Platform.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-v2-ink">Coverage strip &amp; proof states</h2>
          <div className="rounded-[2px] border border-v2-border bg-v2-sheet p-4 space-y-4">
            <ProofLegend defaultOpen />
            <CoverageStrip
              segments={SAMPLE_SEGMENTS}
              animateResolve
              onSelectSegment={(seg) => setSelected(seg)}
            />
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-v2-ink-secondary">
              {(["verified", "evidence_linked", "observed", "claimed", "expired", "missing"] as const).map(
                (st) => (
                  <span key={st} className="inline-flex items-center gap-1.5">
                    <ProofGlyph state={st} />
                    <span>{st}</span>
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-v2-ink">Controls, tags &amp; banners</h2>
          <div className="space-y-4 rounded-[2px] border border-v2-border bg-v2-sheet p-4">
            <div className="flex flex-wrap gap-2">
              <V2Button variant="primary">Save job</V2Button>
              <V2Button variant="secondary">Request access</V2Button>
              <V2Button variant="destructive">Revoke invite</V2Button>
              <V2Button variant="ghost">Cancel</V2Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <V2Tag tone="viridian">Verified</V2Tag>
              <V2Tag tone="ochre">Expiring in 2d</V2Tag>
              <V2Tag tone="stamp">Needs decision</V2Tag>
              <V2Tag tone="suggested">Suggested</V2Tag>
              <V2Tag tone="neutral">Draft</V2Tag>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <V2Input placeholder="Search verified skills" />
              <V2Select defaultValue="verified">
                <option value="verified">Sort by: Required skills verified</option>
                <option value="cgpa">Sort by: CGPA</option>
              </V2Select>
            </div>
            <V2Banner
              tone="ochre"
              title="Company verification pending"
              message="Draft jobs can be saved, but publishing and college access requests require verification."
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-v2-ink">Loading &amp; empty states</h2>
          <V2Skeleton rows={2} />
          <V2EmptyState
            title="No approved college grants yet"
            description="Request access from a partner college to discover consented candidates."
            action={<V2Button variant="secondary">Browse colleges</V2Button>}
          />
        </section>
      </div>

      <EvidenceDrawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        candidateLabel="Aarav S. (VCET, CSE 2027)"
        segment={selected}
        matchReasons={["Granted by VCET", "6 of 8 required verified"]}
      />
    </div>
  );
}
