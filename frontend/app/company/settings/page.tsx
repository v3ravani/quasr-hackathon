"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { companyApi, type CompanyProfileData } from "@/services/company-api";
import { CompanyShell } from "@/components/company/company-shell";
import { Panel, StatusPill } from "@/components/v2/data-display";
import { Banner, PageHeader, Skeleton, Toast } from "@/components/v2/overlays-and-controls";

export default function CompanySettingsPage() {
  const [profile, setProfile] = useState<CompanyProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const [description, setDescription] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    companyApi
      .getProfile()
      .then((res) => {
        const p = res.data;
        setProfile(p);
        setIndustry(p.industry || "");
        setWebsite(p.website || "");
        setHeadquarters(p.headquarters || "");
        setDescription(p.description || "");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await companyApi.updateProfile({
      industry,
      website,
      headquarters,
      description,
    });
    setProfile(updated.data);
    setToastMsg("Company profile saved.");
  };

  return (
    <CompanyShell>
      <PageHeader
        greeting="Company Profile & Verification"
        subtitle="Manage your organization profile and track employer verification status."
      />

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="space-y-6">
          <Banner
            tone={profile?.verification_status === "verified" ? "success" : "warning"}
            title={`Verification status: ${profile?.verification_status || "unverified"}`}
            description={
              profile?.verification_reason ||
              (profile?.verification_status === "verified"
                ? "Verified employers can publish job versions and request college access grants."
                : "Drafting jobs is enabled. Publishing and candidate discovery unlock after verification.")
            }
          />

          <Panel
            title={profile?.name || "Organization Profile"}
            icon={<ShieldCheck className="h-4 w-4" />}
            headerExtra={
              <StatusPill
                label={profile?.verification_status || "unverified"}
                tone={profile?.verification_status === "verified" ? "green" : "orange"}
              />
            }
          >
            <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                  Industry
                </label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                  Website
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                  Headquarters
                </label>
                <input
                  type="text"
                  value={headquarters}
                  onChange={(e) => setHeadquarters(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--v2-text)]">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--v2-line)] px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="min-h-[40px] rounded-[10px] bg-[var(--v2-primary)] px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </Panel>
        </div>
      )}

      {toastMsg ? <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} /> : null}
    </CompanyShell>
  );
}
