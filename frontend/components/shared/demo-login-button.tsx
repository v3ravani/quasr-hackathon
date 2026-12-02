"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDefaultDashboardPath, useAuth } from "@/context/auth-context";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/services/demo-accounts";

export function DemoLoginButton({ portalId }: { portalId: DemoAccount["id"] }) {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const account = DEMO_ACCOUNTS.find((item) => item.id === portalId);
  if (!account) return null;

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await login({ email: account.email, password: account.password });
      router.push(getDefaultDashboardPath(user));
    } catch {
      setError("Demo login failed. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1">
      <Button
        type="button"
        size="sm"
        onClick={handleDemoLogin}
        disabled={loading}
        className="gap-1.5"
      >
        <LogIn className="h-3.5 w-3.5" />
        {loading ? "Signing in..." : account.label}
      </Button>
      {error ? <p className="text-[11px] text-danger">{error}</p> : null}
    </div>
  );
}
