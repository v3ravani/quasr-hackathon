"use client";

import * as React from "react";
import { V2Banner, V2Button, V2Input, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { WorkbenchShell } from "@/components/v2/workbench-shell";
import { companyApi, type CompanyProfileData } from "@/services/company-api";

export default function CompanySettingsPage() {
  const [profile, setProfile] = React.useState<CompanyProfileData | null>(null);
  const [name, setName] = React.useState("");
  const [industry, setIndustry] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    companyApi
      .getProfile()
      .then((res) => {
        setProfile(res.data);
        setName(res.data.name || "");
        setIndustry(res.data.industry || "");
        setWebsite(res.data.website || "");
        setDescription(res.data.description || "");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await companyApi.updateProfile({ name, industry, website, description });
    setProfile(res.data);
    setToast("Company profile saved");
  };

  return (
    <WorkbenchShell>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-v2-ink">Company settings</h1>
          {profile ? (
            <V2Tag tone={profile.verification_status === "verified" ? "viridian" : "ochre"}>
              {profile.verification_status}
            </V2Tag>
          ) : null}
        </div>

        {toast ? <V2Banner tone="viridian" title={toast} message="Colleges see these details when reviewing access requests." /> : null}
        {loading ? <V2Skeleton rows={3} /> : null}

        {!loading ? (
          <form onSubmit={handleSave} className="max-w-xl space-y-4 rounded-[2px] border border-v2-border bg-v2-sheet p-5">
            <div className="space-y-1">
              <label htmlFor="co-name" className="block text-xs font-medium text-v2-ink">Company name</label>
              <V2Input id="co-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <label htmlFor="co-ind" className="block text-xs font-medium text-v2-ink">Industry</label>
              <V2Input id="co-ind" value={industry} onChange={(e) => setIndustry(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="co-web" className="block text-xs font-medium text-v2-ink">Website</label>
              <V2Input id="co-web" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="co-desc" className="block text-xs font-medium text-v2-ink">Description</label>
              <textarea
                id="co-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="v2-prose w-full rounded-md border border-v2-border bg-v2-sheet px-3 py-2 text-sm text-v2-ink focus:border-v2-viridian focus:outline-none focus:ring-2 focus:ring-v2-viridian/20"
              />
            </div>
            <V2Button type="submit">Save profile</V2Button>
          </form>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
