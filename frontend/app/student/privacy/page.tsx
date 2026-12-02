"use client";

import * as React from "react";
import { StudentShell } from "@/components/student/student-shell";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { studentApi } from "@/services/student-api";

export default function StudentPrivacyPage() {
  const [profile, setProfile] = React.useState<Record<string, unknown> | null>(null);
  const [consents, setConsents] = React.useState<Array<Record<string, unknown>>>([]);
  const [visibility, setVisibility] = React.useState("college_only");
  const [purpose, setPurpose] = React.useState("company_sharing");
  const [guardianRef, setGuardianRef] = React.useState("");
  const [delReason, setDelReason] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, c] = await Promise.all([studentApi.getProfile(), studentApi.listConsents()]);
      setProfile(p.data);
      setVisibility(String(p.data.profile_visibility || "college_only"));
      setConsents(c.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load privacy settings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveVisibility = async () => {
    setError(null);
    setMessage(null);
    try {
      await studentApi.updateProfile({ profile_visibility: visibility });
      setMessage(`Profile visibility updated to ${visibility}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update visibility");
    }
  };

  const handleGrantConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await studentApi.grantConsent({
        purpose,
        is_under_18_guardian_consent: purpose === "parental_consent",
        guardian_reference: guardianRef || null,
      });
      setGuardianRef("");
      setMessage(`Consent granted for ${purpose}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record consent");
    }
  };

  const handleExport = async () => {
    setError(null);
    try {
      const res = await studentApi.exportData();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "student_data_export.json";
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Personal data exported as JSON.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    }
  };

  const handleDeletionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await studentApi.requestDeletion(delReason);
      setDelReason("");
      setMessage("Data deletion request recorded for institutional retention review.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit deletion request");
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Student > Privacy & Consent"
          title="Privacy, Consent & Data Rights"
          description="Control profile sharing, revoke consents, export your data, and manage DPDP rights."
        />

        {error ? <ErrorState message={error} onRetry={loadAll} /> : null}
        {message ? <SuccessBanner message={message} /> : null}
        {loading ? <LoadingState label="Loading privacy controls..." /> : null}

        {!loading && profile ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Profile Sharing Visibility</CardTitle>
                <CardDescription>
                  {profile.is_under_18
                    ? "Under-18 student: verifiable parental consent is required before sharing with companies."
                    : "Choose who can view your verified placement profile."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="private">Private (Only Me)</option>
                  <option value="college_only">College T&P Only</option>
                  <option value="approved_companies">Approved Companies</option>
                </Select>
                <Button onClick={handleSaveVisibility}>Save</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Export & Deletion Rights</CardTitle>
                <CardDescription>Download your structured profile or request deletion</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="secondary" onClick={handleExport}>
                  Export My Profile Data (JSON)
                </Button>
                <form onSubmit={handleDeletionRequest} className="flex gap-2 border-t border-border pt-3">
                  <Input
                    placeholder="Reason for deletion request..."
                    value={delReason}
                    onChange={(e) => setDelReason(e.target.value)}
                    required
                    minLength={5}
                  />
                  <Button type="submit" variant="secondary">Request Deletion</Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Granular Consent Records</CardTitle>
                <CardDescription>Purpose-specific, revocable consent ledger</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleGrantConsent} className="flex flex-col gap-2 sm:flex-row">
                  <Select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                    <option value="company_sharing">Company Sharing</option>
                    <option value="repo_import">GitHub Repository Import</option>
                    <option value="platform_connection">Platform Connection</option>
                    <option value="ai_analysis">AI-Assisted Analysis</option>
                    <option value="parental_consent">Under-18 Parental/Guardian Consent</option>
                  </Select>
                  {purpose === "parental_consent" ? (
                    <Input
                      placeholder="Guardian verification reference"
                      value={guardianRef}
                      onChange={(e) => setGuardianRef(e.target.value)}
                      required
                    />
                  ) : null}
                  <Button type="submit">Grant Consent</Button>
                </form>

                {consents.length === 0 ? (
                  <EmptyState title="No consent records" description="Grant or review purpose-specific consents above." />
                ) : (
                  <div className="space-y-2 text-xs">
                    {consents.map((c) => (
                      <div key={String(c.id)} className="flex items-center justify-between rounded border border-border px-3 py-2">
                        <div>
                          <span className="font-semibold text-ink">{String(c.purpose)}</span>
                          <span className="ml-2 text-muted">v{String(c.policy_version)}</span>
                          {c.is_under_18_guardian_consent ? (
                            <Badge variant="info" className="ml-2">Guardian Verified</Badge>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={c.status === "granted" ? "success" : "danger"}>
                            {String(c.status)}
                          </Badge>
                          {c.status === "granted" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void studentApi.revokeConsent(String(c.id)).then(loadAll)}
                            >
                              Revoke
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </StudentShell>
  );
}
