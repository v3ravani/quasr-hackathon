"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/shared/status-states";
import { getDefaultDashboardPath, useAuth } from "@/context/auth-context";
import { ApiClientError } from "@/services/api-client";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/services/demo-accounts";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [demoLoadingId, setDemoLoadingId] = React.useState<DemoAccount["id"] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: targetEmail, password: targetPassword });
      router.push(getDefaultDashboardPath(user));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
      setDemoLoadingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoLogin = async (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    setDemoLoadingId(account.id);
    await performLogin(account.email, account.password);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-b from-white via-[#F8FAFF] to-[#F7F9FC] p-4 sm:p-6">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <GraduationCap className="h-5 w-5" />
        </span>
        <span className="text-base font-bold tracking-tight text-ink">
          Agentic Placement Intelligence
        </span>
      </Link>

      <Card className="animate-fade-up w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Access your Student, College, or Company placement workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <ErrorState title="Sign-in failed" message={error} /> : null}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-ink">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@institution.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-medium text-ink">
                Password
              </label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && !demoLoadingId ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="space-y-2.5 rounded-lg border border-border bg-subtle/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Prototype Quick Access (Demo)</span>
              </div>
              <span className="text-[11px] text-muted">One-click login</span>
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(account)}
                  className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-left text-xs transition-colors hover:border-accent hover:bg-accent-soft/40 disabled:opacity-50"
                >
                  <div>
                    <p className="font-semibold text-ink">{account.label}</p>
                    <p className="text-[11px] text-muted">{account.email}</p>
                  </div>
                  <span className="rounded bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                    {demoLoadingId === account.id ? "Signing in..." : account.dashboardPath}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted">
              Demo password for all 3 accounts: <code className="font-mono text-ink">DemoPassword123!</code>
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs text-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span>Protected by FastAPI HTTP-only cookie sessions and CSRF validation.</span>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
            <Link href="/" className="font-medium text-ink-secondary hover:text-ink">
              Back to Home
            </Link>
            <Link href="/register" className="font-medium text-accent hover:underline">
              Create Account
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
