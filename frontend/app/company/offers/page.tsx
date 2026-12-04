"use client";

import React, { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { companyApi } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { DataTable } from "@/components/v2/pipeline-and-lists";
import { PageHeader, Skeleton } from "@/components/v2/overlays-and-controls";

interface CompanyOfferRow {
  id: string;
  student_name: string;
  role_title: string;
  ctc_lpa?: number | null;
  joining_date?: string | null;
  status: string;
  drive_title?: string | null;
  created_at?: string | null;
}

export default function CompanyOffersPage() {
  const [offers, setOffers] = useState<CompanyOfferRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await companyApi.listOffers();
        setOffers((res.data as unknown as CompanyOfferRow[]) || []);
      } catch (e: unknown) {
        setErrorMsg(e instanceof Error ? e.message : "Failed to load offers");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toneFor = (s: string): "green" | "orange" | "red" | "blue" | "neutral" => {
    if (["accepted", "joined", "issued"].includes(s)) return "green";
    if (s === "pending_tpo_approval") return "orange";
    if (["declined", "rejected_by_tpo"].includes(s)) return "red";
    return "neutral";
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Offers & Selections"
        subtitle="Track proposed offers through College TPO approval and student acceptance."
      />

      {errorMsg && (
        <div className="mb-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <Panel title="Offer Ledger" icon={<Award className="h-4 w-4" />}>
        {loading ? (
          <Skeleton className="h-48" />
        ) : (
          <DataTable
            columns={[
              {
                key: "student_name",
                header: "Candidate",
                render: (row: unknown) => {
                  const r = row as CompanyOfferRow;
                  return <span className="font-semibold text-[var(--v2-text)]">{r.student_name}</span>;
                },
              },
              {
                key: "role_title",
                header: "Role",
                render: (row: unknown) => {
                  const r = row as CompanyOfferRow;
                  return <span>{r.role_title}</span>;
                },
              },
              {
                key: "ctc_lpa",
                header: "CTC (LPA)",
                render: (row: unknown) => {
                  const r = row as CompanyOfferRow;
                  return <span>{r.ctc_lpa != null ? `${r.ctc_lpa} LPA` : "—"}</span>;
                },
              },
              {
                key: "joining_date",
                header: "Joining",
                render: (row: unknown) => {
                  const r = row as CompanyOfferRow;
                  return <span>{r.joining_date || "TBD"}</span>;
                },
              },
              {
                key: "status",
                header: "Status",
                render: (row: unknown) => {
                  const r = row as CompanyOfferRow;
                  return <StatusPill label={r.status} tone={toneFor(r.status)} />;
                },
              },
            ]}
            rows={offers}
            keyExtractor={(row: unknown) => (row as CompanyOfferRow).id}
            emptyMessage="No offers proposed yet. Select candidates in the Interview Pipeline to propose an offer."
          />
        )}
      </Panel>
    </CompanyShell>
  );
}
