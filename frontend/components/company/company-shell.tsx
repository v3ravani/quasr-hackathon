"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { companyApi, type CompanyJob, type CompanyProfileData } from "@/services/company-api";
import { AppShell, type CommandSearchItem, type NotificationItem } from "@/components/v2/app-shell";

export function CompanyShell({
  selectedJobId,
  onJobFilterChange,
  children,
}: {
  selectedJobId?: string;
  onJobFilterChange?: (jobId: string) => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<CompanyProfileData | null>(null);
  const [jobs, setJobs] = useState<CompanyJob[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      companyApi.getProfile(),
      companyApi.listJobs(),
      companyApi.listNotifications(),
    ]).then(([profRes, jobsRes, notifRes]) => {
      if (!active) return;
      if (profRes.status === "fulfilled") setProfile(profRes.value.data);
      if (jobsRes.status === "fulfilled") setJobs(jobsRes.value.data || []);
      if (notifRes.status === "fulfilled") {
        setNotifications(
          (notifRes.value.data || []).map((n) => ({
            id: n.id,
            title: n.title,
            subtitle: n.detail,
            unread: !n.is_read,
          }))
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const verStatus = profile?.verification_status || "unverified";
  const promoTitle =
    verStatus === "verified"
      ? "Verified Employer"
      : verStatus === "pending"
        ? "Verification Under Review"
        : "Complete Verification";
  const promoDescription =
    verStatus === "verified"
      ? "Your company can publish roles, request college grants, and discover consented talent."
      : verStatus === "rejected"
        ? profile?.verification_reason || "Review feedback in Company Profile & Verification."
        : "Draft jobs freely. Publishing and college access requests unlock once verified.";

  const searchItems: CommandSearchItem[] = jobs.map((j) => ({
    id: `job-${j.id}`,
    label: j.title,
    subtitle: `${j.status} · ${j.location}`,
    href: `/company/jobs`,
  }));

  const filterOptions = [
    { value: "all", label: "All Roles" },
    ...jobs.map((j) => ({ value: j.id, label: j.title })),
  ];

  const handleSignOut = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <AppShell
      role="company"
      orgName={profile?.name || "Company Workspace"}
      orgSubtitle={
        verStatus === "verified"
          ? "Verified Recruiter"
          : `Status: ${verStatus}`
      }
      userName={user?.full_name || "Recruiter"}
      userRoleLabel={user?.roles?.[0] || "recruiter"}
      promoTitle={promoTitle}
      promoDescription={promoDescription}
      promoHref="/company/settings"
      searchPlaceholder="Search candidates, roles, or colleges..."
      searchItems={searchItems}
      filterOptions={onJobFilterChange ? filterOptions : undefined}
      selectedFilter={selectedJobId || "all"}
      onFilterChange={onJobFilterChange}
      notifications={notifications}
      onSignOut={handleSignOut}
    >
      {children}
    </AppShell>
  );
}
