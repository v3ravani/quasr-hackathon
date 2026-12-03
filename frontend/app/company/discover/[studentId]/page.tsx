"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProofGlyph, type ProofState } from "@/components/v2/proof-strip";
import { V2Banner, V2Button, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi } from "@/services/company-api";

export default function CandidateDossierPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params?.studentId || "";
  const [dossier, setDossier] = React.useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!studentId) return;
    const jobId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("jobId") || undefined
        : undefined;
    setLoading(true);
    companyApi
      .getCandidateDossier(studentId, jobId)
      .then((res) => setDossier(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : "Candidate no longer available"))
      .finally(() => setLoading(false));
  }, [studentId]);

  const skills = (dossier?.skills as Array<{ skill_name: string; state: ProofState }>) || [];
  const projects =
    (dossier?.projects as Array<{ title: string; description: string; technologies: string[] }>) || [];
  const experiences =
    (dossier?.experiences as Array<{ company: string; role: string; verified: boolean }>) || [];

  return (
    <WorkbenchShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/company/discover" className="text-xs font-medium text-v2-viridian hover:underline">
            Back to Discover
          </Link>
        </div>

        {loading ? <V2Skeleton rows={4} /> : null}
        {!loading && error ? (
          <V2Banner
            tone="stamp"
            title="Candidate no longer available"
            message={error}
            action={
              <Link href="/company/discover">
                <V2Button variant="secondary" size="sm">Return to results</V2Button>
              </Link>
            }
          />
        ) : null}

        {!loading && !error && dossier ? (
          <>
            <V2Banner
              tone="info"
              title={`College access grant from ${String(dossier.college_name)}`}
              message="This view is recorded and visible to the college. Contact details remain masked."
            />

            <div className="grid gap-5 lg:grid-cols-12">
              <section className="space-y-3 rounded-[2px] border border-v2-border bg-v2-sheet p-4 lg:col-span-4">
                <h1 className="text-lg font-semibold text-v2-ink">
                  {String(dossier.display_name)}
                </h1>
                <p className="text-xs text-v2-ink-secondary">
                  {String(dossier.college_name)} — {String(dossier.department_name)}
                </p>
                <div className="border-t border-v2-border pt-3 text-xs space-y-1">
                  <p>
                    <span className="text-v2-fog">Verified CGPA:</span>{" "}
                    <strong className="text-v2-ink">
                      {dossier.cgpa !== null && dossier.cgpa !== undefined ? String(dossier.cgpa) : "Not verified"}
                    </strong>
                  </p>
                  <p>
                    <span className="text-v2-fog">Active backlogs:</span>{" "}
                    <strong className="text-v2-ink">
                      {dossier.active_backlogs !== null && dossier.active_backlogs !== undefined
                        ? String(dossier.active_backlogs)
                        : "—"}
                    </strong>
                  </p>
                </div>
              </section>

              <section className="space-y-3 rounded-[2px] border border-v2-border bg-v2-sheet p-4 lg:col-span-4">
                <h2 className="text-sm font-semibold text-v2-ink">Skills by proof state</h2>
                <ul className="divide-y divide-v2-border">
                  {skills.map((s, idx) => (
                    <li key={idx} className="flex items-center justify-between py-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-v2-ink">
                        <ProofGlyph state={s.state} />
                        {s.skill_name}
                      </span>
                      <V2Tag tone={s.state === "verified" ? "viridian" : "neutral"}>{s.state}</V2Tag>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3 rounded-[2px] border border-v2-border bg-v2-sheet p-4 lg:col-span-4">
                <h2 className="text-sm font-semibold text-v2-ink">Projects &amp; experience</h2>
                {projects.map((p, i) => (
                  <div key={i} className="rounded-[2px] border border-v2-border bg-v2-chalk p-3 text-xs">
                    <p className="font-semibold text-v2-ink">{p.title}</p>
                    <p className="v2-prose mt-1 text-v2-ink-secondary">{p.description}</p>
                  </div>
                ))}
                {experiences.map((e, i) => (
                  <div key={i} className="rounded-[2px] border border-v2-border bg-v2-chalk p-3 text-xs">
                    <p className="font-semibold text-v2-ink">{e.role}</p>
                    <p className="text-v2-ink-secondary">{e.company}</p>
                  </div>
                ))}
              </section>
            </div>
          </>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
