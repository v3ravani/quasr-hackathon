"use client";

import * as React from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProofState =
  | "verified"
  | "evidence_linked"
  | "observed"
  | "claimed"
  | "expired"
  | "missing";

export interface SkillProofSegment {
  skill_id?: string;
  skill_name: string;
  requirement_type: "required" | "preferred";
  state: ProofState;
  evidence_count: number;
  verified_at?: string | null;
  expires_at?: string | null;
  evidence_summary?: string[];
}

const STATE_LABELS: Record<ProofState, string> = {
  verified: "Verified",
  evidence_linked: "Evidence-linked",
  observed: "Observed",
  claimed: "Claimed (no proof yet)",
  expired: "Expired",
  missing: "Not present",
};

/**
 * Custom 18x10 SVG glyph encoding skill proof state via texture and weight
 * so proof status is legible without relying on color alone.
 */
export function ProofGlyph({
  state,
  className,
}: {
  state: ProofState;
  className?: string;
}) {
  const uid = React.useId();
  const hatchId = `hatch-${uid}`;

  return (
    <svg
      width="18"
      height="10"
      viewBox="0 0 18 10"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <defs>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="4" height="4" fill="#E6F2EE" />
          <line x1="0" y1="0" x2="0" y2="4" stroke="#0E6B57" strokeWidth="1.6" />
        </pattern>
      </defs>

      {state === "verified" ? (
        <rect x="0.5" y="0.5" width="17" height="9" rx="1.5" fill="#0E6B57" stroke="#0E6B57" />
      ) : null}

      {state === "evidence_linked" ? (
        <rect
          x="0.5"
          y="0.5"
          width="17"
          height="9"
          rx="1.5"
          fill={`url(#${hatchId})`}
          stroke="#0E6B57"
          strokeWidth="1"
        />
      ) : null}

      {state === "observed" ? (
        <rect
          x="0.75"
          y="0.75"
          width="16.5"
          height="8.5"
          rx="1.5"
          fill="#FBF3E2"
          stroke="#B9790F"
          strokeWidth="1.2"
        />
      ) : null}

      {state === "claimed" ? (
        <rect
          x="0.75"
          y="0.75"
          width="16.5"
          height="8.5"
          rx="1.5"
          fill="none"
          stroke="#687574"
          strokeWidth="1.2"
          strokeDasharray="2.2 1.8"
        />
      ) : null}

      {state === "expired" ? (
        <>
          <rect
            x="0.5"
            y="0.5"
            width="17"
            height="9"
            rx="1.5"
            fill="#D6DCD9"
            stroke="#9AA7A6"
            strokeWidth="1"
          />
          <line x1="2" y1="9" x2="16" y2="1" stroke="#1C2733" strokeWidth="1.4" />
        </>
      ) : null}

      {state === "missing" ? (
        <>
          <line x1="1" y1="8.5" x2="17" y2="8.5" stroke="#9AA7A6" strokeWidth="1.2" />
          <line x1="9" y1="6" x2="9" y2="9.5" stroke="#687574" strokeWidth="1.2" />
        </>
      ) : null}
    </svg>
  );
}

export function buildCoverageSummary(segments: SkillProofSegment[]): string {
  const req = segments.filter((s) => s.requirement_type === "required");
  if (req.length === 0) return "No required skills configured";
  const verified = req.filter((s) => s.state === "verified").length;
  const linked = req.filter((s) => s.state === "evidence_linked").length;
  const observed = req.filter((s) => s.state === "observed").length;
  const claimed = req.filter((s) => s.state === "claimed").length;
  const expired = req.filter((s) => s.state === "expired").length;
  const missing = req.filter((s) => s.state === "missing").length;

  const parts: string[] = [`${verified} of ${req.length} required verified`];
  if (linked > 0) parts.push(`${linked} evidence-linked`);
  if (observed > 0) parts.push(`${observed} observed`);
  if (claimed > 0) parts.push(`${claimed} claimed`);
  if (expired > 0) parts.push(`${expired} expired`);
  if (missing > 0) parts.push(`${missing} missing`);
  return parts.join(", ");
}

/**
 * Signature "Proof weight" CoverageStrip: keyboard-focusable segments with
 * plain-language explanation and optional first-load resolve animation.
 */
export function CoverageStrip({
  segments,
  animateResolve = false,
  onSelectSegment,
  showSummary = true,
  className,
}: {
  segments: SkillProofSegment[];
  animateResolve?: boolean;
  onSelectSegment?: (segment: SkillProofSegment) => void;
  showSummary?: boolean;
  className?: string;
}) {
  const [hovered, setHovered] = React.useState<SkillProofSegment | null>(null);
  const required = segments.filter((s) => s.requirement_type === "required");
  const preferred = segments.filter((s) => s.requirement_type === "preferred");
  const summary = buildCoverageSummary(segments);

  const renderSegment = (seg: SkillProofSegment, idx: number) => {
    const desc = `${seg.skill_name}: ${STATE_LABELS[seg.state]}, ${seg.evidence_count} evidence item${seg.evidence_count === 1 ? "" : "s"}${seg.verified_at ? `, verified ${seg.verified_at}` : ""}${seg.expires_at ? `, expires ${seg.expires_at}` : ""}`;
    return (
      <button
        key={`${seg.requirement_type}-${seg.skill_name}-${idx}`}
        type="button"
        aria-label={desc}
        title={desc}
        onClick={() => onSelectSegment?.(seg)}
        onFocus={() => setHovered(seg)}
        onBlur={() => setHovered((prev) => (prev === seg ? null : prev))}
        onMouseEnter={() => setHovered(seg)}
        onMouseLeave={() => setHovered((prev) => (prev === seg ? null : prev))}
        style={animateResolve ? { animationDelay: `${Math.min(idx * 35, 350)}ms` } : undefined}
        className={cn(
          "inline-flex min-h-[24px] min-w-[20px] cursor-pointer items-center justify-center rounded-[2px] px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v2-viridian",
          animateResolve ? "v2-strip-resolve" : ""
        )}
      >
        <ProofGlyph state={seg.state} />
      </button>
    );
  };

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={`Skill coverage strip: ${summary}`}
          className="inline-flex flex-wrap items-center gap-0.5"
        >
          {required.map((s, i) => renderSegment(s, i))}
          {required.length > 0 && preferred.length > 0 ? (
            <span aria-hidden="true" className="mx-1.5 h-3.5 w-px bg-v2-border-strong" />
          ) : null}
          {preferred.map((s, i) => renderSegment(s, required.length + i))}
        </div>
        {showSummary ? (
          <span className="text-xs text-v2-ink-secondary">{summary}</span>
        ) : null}
      </div>
      {hovered ? (
        <p className="text-[11px] text-v2-fog">
          <strong className="font-medium text-v2-ink">{hovered.skill_name}</strong> —{" "}
          {STATE_LABELS[hovered.state]} ({hovered.evidence_count} evidence
          {hovered.expires_at ? `, expires ${hovered.expires_at}` : ""})
        </p>
      ) : null}
    </div>
  );
}

/**
 * One-click accessible legend explaining all six CoverageStrip textures.
 */
export function ProofLegend({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen);
  const items: ProofState[] = [
    "verified",
    "evidence_linked",
    "observed",
    "claimed",
    "expired",
    "missing",
  ];

  return (
    <div className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-v2-border bg-v2-sheet px-2.5 py-1 text-xs font-medium text-v2-ink-secondary transition-colors hover:border-v2-border-strong hover:text-v2-ink"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        Proof legend
      </button>

      {open ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-v2-border bg-v2-sheet px-3.5 py-2.5 text-xs text-v2-ink shadow-sm">
          {items.map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5">
              <ProofGlyph state={st} />
              <span>{STATE_LABELS[st]}</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
