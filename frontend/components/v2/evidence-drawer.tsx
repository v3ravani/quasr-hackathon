"use client";

import * as React from "react";
import { X } from "lucide-react";
import { ProofGlyph, type SkillProofSegment } from "@/components/v2/proof-strip";
import { V2Button, V2Tag } from "@/components/v2/primitives";

/**
 * Right-hand overlay drawer displaying full proof evidence trail for a candidate or skill segment.
 */
export function EvidenceDrawer({
  open,
  onClose,
  candidateLabel,
  segment,
  matchReasons = [],
}: {
  open: boolean;
  onClose: () => void;
  candidateLabel: string;
  segment: SkillProofSegment | null;
  matchReasons?: string[];
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !segment) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-v2-ink/25">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Evidence trail for ${segment.skill_name}`}
        className="flex h-full w-full max-w-md flex-col border-l border-v2-border bg-v2-sheet shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-v2-border px-5 py-4">
          <div className="space-y-1">
            <p className="text-xs text-v2-fog">{candidateLabel}</p>
            <div className="flex items-center gap-2">
              <ProofGlyph state={segment.state} />
              <h2 className="text-base font-semibold text-v2-ink">{segment.skill_name}</h2>
              <V2Tag tone={segment.state === "verified" ? "viridian" : "neutral"}>
                {segment.state.replace("_", "-")}
              </V2Tag>
            </div>
          </div>
          <V2Button variant="ghost" size="sm" aria-label="Close evidence drawer" onClick={onClose}>
            <X className="h-4 w-4" />
          </V2Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-3 rounded-[2px] border border-v2-border bg-v2-chalk p-3 text-xs">
            <div>
              <p className="text-v2-fog">Evidence items</p>
              <p className="mt-0.5 font-semibold text-v2-ink">{segment.evidence_count}</p>
            </div>
            <div>
              <p className="text-v2-fog">Requirement</p>
              <p className="mt-0.5 font-semibold capitalize text-v2-ink">
                {segment.requirement_type}
              </p>
            </div>
            <div>
              <p className="text-v2-fog">Verified date</p>
              <p className="mt-0.5 font-medium text-v2-ink">{segment.verified_at || "Not yet"}</p>
            </div>
            <div>
              <p className="text-v2-fog">Expiry</p>
              <p className="mt-0.5 font-medium text-v2-ink">{segment.expires_at || "—"}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-v2-ink">Recorded evidence trail</h3>
            {segment.evidence_summary && segment.evidence_summary.length > 0 ? (
              <ul className="space-y-2">
                {segment.evidence_summary.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-[2px] border border-v2-border bg-white px-3 py-2 text-xs text-v2-ink-secondary"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-v2-fog">
                No verified evidence items recorded for this skill yet.
              </p>
            )}
          </div>

          {matchReasons.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-v2-ink">Why shown for this job</h3>
              <ul className="space-y-1.5 text-xs text-v2-ink-secondary">
                {matchReasons.map((r, i) => (
                  <li key={i} className="rounded-[2px] border border-v2-border bg-v2-chalk px-2.5 py-1.5">
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
