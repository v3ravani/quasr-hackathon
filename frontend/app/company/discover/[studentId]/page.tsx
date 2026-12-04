"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { Banner, PageHeader, Skeleton } from "@/components/v2/overlays-and-controls";
import { SkillChip, type SkillProofState } from "@/components/v2/skill-chip";

function mapState(s: string): SkillProofState {
  if (s === "verified") return "verified";
  if (s === "evidence_linked") return "evidence_linked";
  if (s === "observed") return "observed";
  if (s === "expired") return "expired";
  if (s === "missing") return "missing";
  return "claimed";
}

export default function CompanyCandidateDossierPage() {
  const params = useParams<{ studentId: string }>();
  const searchParams = useSearchParams();
  const jobId = searchParams.get("job_id") || undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dossier, setDossier] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!params?.studentId) return;
    companyApi
      .getCandidateDossier(params.studentId, jobId)
      .then((d) => setDossier(d.data))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Unable to load dossier")
      )
      .finally(() => setLoading(false));
  }, [params?.studentId, jobId]);

  const segments = (dossier?.segments as Array<{ skill_name: string; state: string; evidence_count: number }>) || [];

  return (
    <CompanyShell>
      <PageHeader
        greeting={String(dossier?.display_name || "Candidate Dossier")}
        subtitle="Audited evidence profile within approved college grant scope. Contact details remain masked until Stage 6."
        actions={
          <Link
            href="/company/discover"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-2 text-xs font-semibold text-[var(--v2-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Discovery</span>
          </Link>
        }
      />

      {loading ? (
        <Skeleton className="h-64" />
      ) : error ? (
        <Banner tone="error" title="Dossier unavailable" description={error} />
      ) : (
        <div className="space-y-6">
          <Banner
            tone="info"
            title="Access logged & consent-verified"
            description={`Granting college: ${String(dossier?.college_name || "Partner College")} · Department: ${String(dossier?.department_name || "—")}`}
          />

          <Panel
            title="Verified Skills & Evidence Trail"
            icon={<ShieldCheck className="h-4 w-4" />}
            headerExtra={
              <StatusPill
                label={`CGPA: ${dossier?.cgpa ?? "Masked"}`}
                tone="blue"
              />
            }
          >
            <div className="flex flex-wrap gap-2">
              {segments.map((seg) => (
                <SkillChip
                  key={seg.skill_name}
                  name={seg.skill_name}
                  state={mapState(seg.state)}
                  evidenceCount={seg.evidence_count}
                />
              ))}
            </div>
          </Panel>
        </div>
      )}
    </CompanyShell>
  );
}
