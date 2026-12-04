"use client";

import React from "react";
import { BadgeCheck, Bookmark, ExternalLink } from "lucide-react";
import { Avatar, ProgressRing, Tag, type SkillRatioBreakdownItem } from "./data-display";
import { SkillChip, type SkillProofState } from "./skill-chip";

export interface CandidateCardSkill {
  name: string;
  state: SkillProofState;
  evidenceCount?: number;
  verifiedAt?: string | null;
  expiresAt?: string | null;
}

export interface CandidateCardRuleTag {
  label: string;
  rule: string;
  tone?: "green" | "indigo" | "blue" | "orange";
}

export interface CandidateCardProps {
  name: string;
  photoUrl?: string | null;
  identityVerified?: boolean;
  branchAndBatch: string;
  verifiedRequiredCount: number;
  totalRequiredCount: number;
  skills: CandidateCardSkill[];
  githubUrl?: string | null;
  ruleTags?: CandidateCardRuleTag[];
  matchedCount: number;
  missingCount: number;
  breakdown?: SkillRatioBreakdownItem[];
  shortlisted?: boolean;
  onViewProfile: () => void;
  onShortlist: () => void;
  unavailableReason?: string | null;
}

export function CandidateCard({
  name,
  photoUrl,
  identityVerified = true,
  branchAndBatch,
  verifiedRequiredCount,
  totalRequiredCount,
  skills,
  githubUrl,
  ruleTags = [],
  matchedCount,
  missingCount,
  breakdown,
  shortlisted = false,
  onViewProfile,
  onShortlist,
  unavailableReason,
}: CandidateCardProps) {
  if (unavailableReason) {
    return (
      <div className="rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface-subtle)] p-4">
        <p className="text-sm font-semibold text-[var(--v2-text)]">
          No longer available
        </p>
        <p className="mt-1 text-xs text-[var(--v2-muted)]">{unavailableReason}</p>
      </div>
    );
  }

  const visibleSkills = skills.slice(0, 3);
  const extraCount = Math.max(0, skills.length - 3);

  return (
    <article className="flex flex-col justify-between rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-4 transition-shadow hover:shadow-[var(--v2-shadow-card)]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={name} photoUrl={photoUrl} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="truncate text-sm font-bold text-[var(--v2-text)]">
                  {name}
                </h3>
                {identityVerified ? (
                  <BadgeCheck
                    className="h-4 w-4 shrink-0 text-[var(--v2-primary)]"
                    aria-label="Identity verified by college"
                  />
                ) : null}
              </div>
              <p className="truncate text-xs text-[var(--v2-muted)]">
                {branchAndBatch}
              </p>
            </div>
          </div>

          <ProgressRing
            numerator={verifiedRequiredCount}
            denominator={totalRequiredCount}
            breakdown={breakdown}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {visibleSkills.map((sk) => (
            <SkillChip
              key={sk.name}
              name={sk.name}
              state={sk.state}
              evidenceCount={sk.evidenceCount}
              verifiedAt={sk.verifiedAt}
              expiresAt={sk.expiresAt}
            />
          ))}
          {extraCount > 0 ? (
            <span className="text-[11px] font-medium text-[var(--v2-muted)]">
              +{extraCount} more
            </span>
          ) : null}
        </div>

        {githubUrl ? (
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--v2-text)] hover:text-[var(--v2-primary)]"
          >
            <span>GitHub Profile</span>
            <ExternalLink className="h-3 w-3 text-[var(--v2-muted)]" aria-hidden="true" />
          </a>
        ) : null}

        {ruleTags.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {ruleTags.map((t) => (
              <Tag
                key={t.label}
                label={t.label}
                rule={t.rule}
                tone={t.tone ?? "green"}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-3 border-t border-[var(--v2-line)] pt-3">
        <p className="v2-tabular text-xs text-[var(--v2-muted)]">
          Matched:{" "}
          <strong className="font-semibold text-[var(--v2-text)]">
            {matchedCount} skills
          </strong>{" "}
          | Missing:{" "}
          <strong className="font-semibold text-[var(--v2-text)]">
            {missingCount} {missingCount === 1 ? "skill" : "skills"}
          </strong>
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onViewProfile}
            className="min-h-[40px] rounded-[10px] bg-[var(--v2-primary)] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--v2-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] focus-visible:ring-offset-1"
          >
            View Profile
          </button>
          <button
            type="button"
            onClick={onShortlist}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-primary)] focus-visible:ring-offset-1 ${
              shortlisted
                ? "border-[var(--v2-primary)] bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]"
                : "border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-text)] hover:border-[var(--v2-line-strong)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{shortlisted ? "Shortlisted" : "Shortlist"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
