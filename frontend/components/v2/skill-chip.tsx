"use client";

import React, { useState } from "react";
import { Check, Clock, Eye, Info, Link2, Minus } from "lucide-react";

export type SkillProofState =
  | "verified"
  | "evidence_linked"
  | "observed"
  | "claimed"
  | "expired"
  | "missing";

export interface SkillChipProps {
  name: string;
  state: SkillProofState;
  evidenceCount?: number;
  verifiedAt?: string | null;
  expiresAt?: string | null;
  className?: string;
}

const STATE_CONFIG: Record<
  SkillProofState,
  {
    label: string;
    description: string;
    chipClass: string;
    icon: "check" | "link" | "eye" | "none" | "clock" | "minus";
  }
> = {
  verified: {
    label: "Verified",
    description: "Backed by verified assessment, project, or attestation",
    chipClass:
      "bg-[var(--v2-green-soft)] text-[#0E6B46] border border-[#BBE7D4]",
    icon: "check",
  },
  evidence_linked: {
    label: "Evidence-linked",
    description: "Linked to repository, certificate, or submitted artifact",
    chipClass:
      "bg-[var(--v2-surface)] text-[#0E6B46] border border-[var(--v2-green)]",
    icon: "link",
  },
  observed: {
    label: "Observed",
    description: "Observed in mock drive, lab, or instructor activity",
    chipClass:
      "bg-[var(--v2-surface)] text-[var(--v2-primary)] border border-[var(--v2-primary)]",
    icon: "eye",
  },
  claimed: {
    label: "Claimed",
    description: "Self-declared by candidate; no verified proof yet",
    chipClass:
      "bg-[var(--v2-surface)] text-[var(--v2-muted)] border border-dashed border-[var(--v2-line-strong)]",
    icon: "none",
  },
  expired: {
    label: "Expired",
    description: "Prior proof has expired and needs renewal",
    chipClass:
      "bg-[#F1F4F9] text-[var(--v2-muted)] border border-[var(--v2-line)] line-through decoration-[#8A97AD]",
    icon: "clock",
  },
  missing: {
    label: "Missing",
    description: "Required by role; no matching proof found",
    chipClass:
      "bg-[var(--v2-red-soft)] text-[#B92B30] border border-[#F5B7B9]",
    icon: "minus",
  },
};

function renderStateIcon(icon: (typeof STATE_CONFIG)[SkillProofState]["icon"]) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (icon) {
    case "check":
      return <Check className={cls} strokeWidth={2.25} aria-hidden="true" />;
    case "link":
      return <Link2 className={cls} strokeWidth={2} aria-hidden="true" />;
    case "eye":
      return <Eye className={cls} strokeWidth={2} aria-hidden="true" />;
    case "clock":
      return <Clock className={cls} strokeWidth={2} aria-hidden="true" />;
    case "minus":
      return <Minus className={cls} strokeWidth={2.25} aria-hidden="true" />;
    case "none":
      return null;
  }
}

export function SkillChip({
  name,
  state,
  evidenceCount = 0,
  verifiedAt,
  expiresAt,
  className = "",
}: SkillChipProps) {
  const [open, setOpen] = useState(false);
  const cfg = STATE_CONFIG[state];

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] focus-visible:ring-offset-1 ${cfg.chipClass} ${className}`}
        aria-label={`${name}: ${cfg.label}${evidenceCount ? `, ${evidenceCount} evidence items` : ""}`}
      >
        {renderStateIcon(cfg.icon)}
        <span>{name}</span>
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-56 -translate-x-1/2 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-text)] p-2.5 text-left text-xs text-white shadow-[var(--v2-shadow-overlay)]"
        >
          <span className="block font-semibold">
            {name} · {cfg.label}
          </span>
          <span className="mt-0.5 block text-[11px] text-slate-200">
            {cfg.description}
          </span>
          <span className="mt-1.5 block space-y-0.5 border-t border-slate-700 pt-1.5 text-[11px] text-slate-300 v2-tabular">
            <span className="block">Evidence count: {evidenceCount}</span>
            {verifiedAt ? (
              <span className="block">Verified: {verifiedAt}</span>
            ) : null}
            {expiresAt ? (
              <span className="block">Expires: {expiresAt}</span>
            ) : null}
          </span>
        </span>
      )}
    </span>
  );
}

export function SkillProofLegend({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const states: SkillProofState[] = [
    "verified",
    "evidence_linked",
    "observed",
    "claimed",
    "expired",
    "missing",
  ];

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--v2-line)] bg-[var(--v2-surface)] px-3 py-1 text-xs font-medium text-[var(--v2-muted)] hover:border-[var(--v2-line-strong)] hover:text-[var(--v2-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)]"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Proof legend</span>
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-4 shadow-[var(--v2-shadow-overlay)]">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--v2-text)]">
              Skill Proof States
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[var(--v2-primary)] hover:underline"
            >
              Close
            </button>
          </div>
          <ul className="space-y-2">
            {states.map((s) => (
              <li key={s} className="flex items-start gap-2.5">
                <SkillChip name={STATE_CONFIG[s].label} state={s} />
                <span className="text-[11px] leading-snug text-[var(--v2-muted)]">
                  {STATE_CONFIG[s].description}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
