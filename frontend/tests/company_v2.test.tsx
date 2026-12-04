import { fireEvent, render, screen } from "@testing-library/react";
import { Briefcase } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { EvidenceDrawer } from "@/components/v2/evidence-drawer";
import {
  CoverageStrip,
  ProofLegend,
  type SkillProofSegment,
} from "@/components/v2/proof-strip";
import { SkillChip } from "@/components/v2/skill-chip";
import { ProgressRing, StatCard } from "@/components/v2/data-display";
import { ChevronPipeline } from "@/components/v2/pipeline-and-lists";

const SEGMENTS: SkillProofSegment[] = [
  {
    skill_name: "Python",
    requirement_type: "required",
    state: "verified",
    evidence_count: 2,
    verified_at: "2026-11-28",
    expires_at: "2027-08-14",
    evidence_summary: ["Repository: 143 commits", "Assessment: 18/20"],
  },
  {
    skill_name: "PostgreSQL",
    requirement_type: "required",
    state: "evidence_linked",
    evidence_count: 1,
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
  },
  {
    skill_name: "Kubernetes",
    requirement_type: "preferred",
    state: "missing",
    evidence_count: 0,
  },
];

describe("Design System v2 Components", () => {
  it("renders CoverageStrip with all 6 proof states and handles selection", () => {
    const onSelect = vi.fn();
    render(<CoverageStrip segments={SEGMENTS} onSelectSegment={onSelect} />);

    expect(
      screen.getByText("1 of 5 required verified, 1 evidence-linked, 1 observed, 1 claimed, 1 expired")
    ).toBeInTheDocument();

    const pyBtn = screen.getByRole("button", { name: /Python: Verified, 2 evidence items/i });
    fireEvent.click(pyBtn);
    expect(onSelect).toHaveBeenCalledWith(SEGMENTS[0]);
  });

  it("toggles ProofLegend on click", () => {
    render(<ProofLegend />);
    fireEvent.click(screen.getByRole("button", { name: /Proof legend/i }));
    expect(screen.getByText("Claimed (no proof yet)")).toBeInTheDocument();
  });

  it("renders EvidenceDrawer with trail and match reasons", () => {
    const onClose = vi.fn();
    render(
      <EvidenceDrawer
        open
        onClose={onClose}
        candidateLabel="Aarav S. (VCET)"
        segment={SEGMENTS[0]}
        matchReasons={["Granted by VCET", "1 of 5 required verified"]}
      />
    );
    expect(screen.getByText("Repository: 143 commits")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close evidence drawer/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders SkillChip tooltip on focus/click and ProgressRing breakdown", () => {
    render(
      <div>
        <SkillChip name="Python" state="verified" evidenceCount={3} verifiedAt="2026-11-28" />
        <ProgressRing
          numerator={3}
          denominator={4}
          breakdown={[{ skill: "Python", state: "verified", evidenceCount: 3 }]}
        />
      </div>
    );

    const chipBtn = screen.getByRole("button", { name: /Python: Verified, 3 evidence items/i });
    fireEvent.click(chipBtn);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Evidence count: 3");

    const ringBtn = screen.getByRole("button", { name: /Skill match: 75% \(3 of 4/i });
    fireEvent.click(ringBtn);
    expect(screen.getByText(/Transparent ratio: 3 \/ 4/i)).toBeInTheDocument();
  });

  it("renders StatCard missing-history state and ChevronPipeline", () => {
    render(
      <div>
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          label="Active Job Roles"
          value={4}
          definition="Published roles"
        />
        <ChevronPipeline
          stages={[
            { label: "Discovered", count: 10 },
            { label: "Shortlisted", count: 3 },
          ]}
          conversionText="0% overall conversion rate (0 / 10)"
        />
      </div>
    );
    expect(screen.getByText("Not enough history yet")).toBeInTheDocument();
    expect(screen.getByText("Discovered")).toBeInTheDocument();
    expect(screen.getByText("Shortlisted")).toBeInTheDocument();
  });
});
