"use client";

import * as React from "react";
import Link from "next/link";
import { WorkbenchShell, type CompanyNotificationItem } from "@/components/v2/workbench-shell";
import { V2Banner, V2Button, V2EmptyState, V2Skeleton, V2Tag } from "@/components/v2/primitives";
import { companyApi, type CompanyJob, type CompanyProfileData } from "@/services/company-api";

export default function CompanyTodayPage() {
  const [profile, setProfile] = React.useState<CompanyProfileData | null>(null);
  const [jobs, setJobs] = React.useState<CompanyJob[]>([]);
  const [selectedJobId, setSelectedJobId] = React.useState<string>("");
  const [today, setToday] = React.useState<{
    needs_you: Array<{ id: string; title: string; detail: string; href: string; tone: string }>;
    your_day: Array<{ id: string; title: string; event_type: string; start_at: string; location?: string | null }>;
    jobs: Array<{ id: string; title: string; status: string; colleges_count: number; shortlisted_count: number }>;
  } | null>(null);
  const [notifications, setNotifications] = React.useState<CompanyNotificationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, jRes, tRes, nRes] = await Promise.all([
        companyApi.getProfile(),
        companyApi.listJobs(),
        companyApi.getToday(),
        companyApi.listNotifications(),
      ]);
      setProfile(pRes.data);
      setJobs(jRes.data);
      setSelectedJobId((prev) => prev || jRes.data[0]?.id || "");
      setToday(tRes.data);
      setNotifications(nRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load company workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleMarkRead = async () => {
    await companyApi.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <WorkbenchShell
      jobs={jobs.map((j) => ({ id: j.id, title: j.title, status: j.status }))}
      selectedJobId={selectedJobId}
      onSelectJob={setSelectedJobId}
      notifications={notifications}
      onMarkNotificationsRead={handleMarkRead}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-v2-ink">
              {profile ? `${profile.name} — Today` : "Today"}
            </h1>
            <p className="text-xs text-v2-ink-secondary">
              Decisions waiting on your team, scheduled college drive events, and active roles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/company/jobs">
              <V2Button variant="secondary" size="sm">Create job</V2Button>
            </Link>
            <Link href={selectedJobId ? `/company/discover?jobId=${selectedJobId}` : "/company/discover"}>
              <V2Button variant="primary" size="sm">Discover candidates</V2Button>
            </Link>
          </div>
        </div>

        {loading ? <V2Skeleton rows={4} /> : null}
        {!loading && error ? (
          <V2Banner
            tone="stamp"
            title="Unable to load company workspace"
            message={error}
            action={<V2Button variant="secondary" size="sm" onClick={loadAll}>Retry</V2Button>}
          />
        ) : null}

        {!loading && !error && today ? (
          <>
            {/* Two-column operational ledger: Needs you | Your day */}
            <div className="grid gap-5 lg:grid-cols-12">
              <section className="rounded-[2px] border border-v2-border bg-v2-sheet lg:col-span-7">
                <div className="border-b border-v2-border px-4 py-3">
                  <h2 className="text-sm font-semibold text-v2-ink">Needs you</h2>
                </div>
                {today.needs_you.length === 0 ? (
                  <div className="p-4">
                    <V2EmptyState
                      title="Nothing waiting on you"
                      description="Your company is verified, jobs are published, and grants are active."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-v2-border">
                    {today.needs_you.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <V2Tag tone={item.tone === "stamp" ? "stamp" : "ochre"}>
                              {item.tone === "stamp" ? "Needs decision" : "Action"}
                            </V2Tag>
                            <p className="text-sm font-medium text-v2-ink">{item.title}</p>
                          </div>
                          <p className="text-xs text-v2-ink-secondary">{item.detail}</p>
                        </div>
                        <Link
                          href={item.href}
                          className="shrink-0 text-xs font-medium text-v2-viridian hover:underline"
                        >
                          Open
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-[2px] border border-v2-border bg-v2-sheet lg:col-span-5">
                <div className="border-b border-v2-border px-4 py-3">
                  <h2 className="text-sm font-semibold text-v2-ink">Your day</h2>
                </div>
                {today.your_day.length === 0 ? (
                  <div className="p-4">
                    <V2EmptyState
                      title="No college drive events scheduled"
                      description="Events from partner college calendars appear here once a job links to a drive."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-v2-border">
                    {today.your_day.map((ev) => (
                      <li key={ev.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                        <div>
                          <p className="font-medium text-v2-ink">{ev.title}</p>
                          <p className="text-v2-ink-secondary">
                            {ev.event_type} {ev.location ? `at ${ev.location}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 font-medium text-v2-ink-secondary">
                          {new Date(ev.start_at).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Jobs Operational Ledger */}
            <section className="rounded-[2px] border border-v2-border bg-v2-sheet">
              <div className="flex items-center justify-between border-b border-v2-border px-4 py-3">
                <h2 className="text-sm font-semibold text-v2-ink">Jobs</h2>
                <Link href="/company/jobs" className="text-xs font-medium text-v2-viridian hover:underline">
                  Manage all jobs
                </Link>
              </div>
              {today.jobs.length === 0 ? (
                <div className="p-4">
                  <V2EmptyState
                    title="No jobs created yet"
                    description="Create a job role with required skills from the taxonomy to start candidate discovery."
                    action={
                      <Link href="/company/jobs">
                        <V2Button variant="primary" size="sm">Create job</V2Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <ul className="divide-y divide-v2-border">
                  {today.jobs.map((j) => (
                    <li
                      key={j.id}
                      className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/company/discover?jobId=${j.id}`}
                            className="text-sm font-semibold text-v2-ink hover:text-v2-viridian"
                          >
                            {j.title}
                          </Link>
                          <V2Tag tone={j.status === "published" ? "viridian" : "neutral"}>
                            {j.status}
                          </V2Tag>
                        </div>
                        <p className="text-xs text-v2-ink-secondary">
                          {j.colleges_count} linked college{j.colleges_count === 1 ? "" : "s"}, {j.shortlisted_count} shortlisted
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link href={`/company/discover?jobId=${j.id}`}>
                          <V2Button variant="secondary" size="sm">Discover</V2Button>
                        </Link>
                        <Link href={`/company/shortlists?jobId=${j.id}`}>
                          <V2Button variant="ghost" size="sm">Shortlists</V2Button>
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </WorkbenchShell>
  );
}
