import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EvidenceDrawer } from "@/components/v2/evidence-drawer";
import {
  CoverageStrip,
  ProofLegend,
  type SkillProofSegment,
} from "@/components/v2/proof-strip";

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

describe("Design System v2 CoverageStrip & ProofLegend", () => {
  it("renders all 6 proof states with plain-language summary and keyboard-accessible segments", () => {
    const onSelect = vi.fn();
    render(<CoverageStrip segments={SEGMENTS} onSelectSegment={onSelect} />);

    expect(
      screen.getByText("1 of 5 required verified, 1 evidence-linked, 1 observed, 1 claimed, 1 expired")
    ).toBeInTheDocument();

    const pyBtn = screen.getByRole("button", { name: /Python: Verified, 2 evidence items/i });
    expect(pyBtn).toBeInTheDocument();
    fireEvent.click(pyBtn);
    expect(onSelect).toHaveBeenCalledWith(SEGMENTS[0]);
  });

  it("toggles ProofLegend on click", () => {
    render(<ProofLegend />);
    const toggle = screen.getByRole("button", { name: /Proof legend/i });
    fireEvent.click(toggle);
    expect(screen.getByText("Claimed (no proof yet)")).toBeInTheDocument();
    expect(screen.getByText("Evidence-linked")).toBeInTheDocument();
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
    expect(screen.getByText("Granted by VCET")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close evidence drawer/i }));
    expect(onClose).toHaveBeenCalled();
  });
});

