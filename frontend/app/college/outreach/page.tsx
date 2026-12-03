"use client";

import * as React from "react";
import { CollegeShell } from "@/components/college/college-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { collegeApi } from "@/services/college-api";

export default function CollegeOutreachPage() {
  const [templates, setTemplates] = React.useState<Array<Record<string, unknown>>>([]);
  const [campaigns, setCampaigns] = React.useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [campaignName, setCampaignName] = React.useState("");
  const [templateId, setTemplateId] = React.useState("");
  const [recipientsCsv, setRecipientsCsv] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const [tRes, cRes] = await Promise.allSettled([
      collegeApi.listEmailTemplates(),
      collegeApi.listOutreachCampaigns(),
    ]);
    if (tRes.status === "fulfilled") setTemplates(tRes.value.data);
    if (cRes.status === "fulfilled") setCampaigns(cRes.value.data);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await collegeApi.sendOutreachCampaign({
        name: campaignName,
        template_id: templateId || undefined,
        recipient_emails: recipientsCsv.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setCampaignName("");
      setRecipientsCsv("");
      setMessage("Outreach campaign queued for provider delivery.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stage 4 backend endpoint required to send outreach.");
    }
  };

  return (
    <CollegeShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="College > Company Outreach"
          title="Bulk Company Outreach"
          description="Reusable invitation templates, deduplication, queued delivery, and provider-backed tracking."
        />

        {error ? <ErrorState message={error} onRetry={loadData} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading outreach campaigns..." /> : null}

        {!loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>New Outreach Campaign</CardTitle>
                <CardDescription>
                  Select template, preview recipients, and confirm send
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSendCampaign} className="space-y-3">
                  <Input
                    placeholder="Campaign name (e.g. 2027 Batch Campus Invite)"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    required
                  />
                  <Select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                    <option value="">Default Invitation Template</option>
                    {templates.map((t) => (
                      <option key={String(t.id)} value={String(t.id)}>
                        {String(t.name)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    placeholder="Company HR emails (comma-separated)"
                    value={recipientsCsv}
                    onChange={(e) => setRecipientsCsv(e.target.value)}
                    required
                  />
                  <Button type="submit" className="w-full">
                    Confirm & Queue Campaign
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Campaign History & Delivery Status</CardTitle>
                <CardDescription>Queued vs sent vs delivered/bounced tracking</CardDescription>
              </CardHeader>
              <CardContent>
                {campaigns.length === 0 ? (
                  <EmptyState
                    title="No Campaigns Sent Yet"
                    description="Connects to GET /api/v1/college/company-invitations."
                  />
                ) : (
                  <div className="space-y-2 text-xs">
                    {campaigns.map((c) => (
                      <div
                        key={String(c.id)}
                        className="flex items-center justify-between rounded-lg border border-border p-3"
                      >
                        <div>
                          <p className="font-semibold text-ink">{String(c.name)}</p>
                          <p className="text-muted">
                            {String(c.sent_count ?? 0)} / {String(c.total_recipients ?? 0)} processed
                          </p>
                        </div>
                        <Badge variant="info">{String(c.status)}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </CollegeShell>
  );
}
