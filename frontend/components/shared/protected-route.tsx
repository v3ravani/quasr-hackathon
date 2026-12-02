"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ErrorState, LoadingState } from "@/components/shared/status-states";
import { useAuth } from "@/context/auth-context";

interface ProtectedRouteProps {
  allowedRoles: string[];
  children: React.ReactNode;
}

/**
 * Presentation-layer route guard for dashboard portals.
 *
 * Redirects unauthenticated visitors to `/login` and blocks users without an
 * allowed canonical role. Real authorization is always enforced on FastAPI.
 */
export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, loading } = useAuth();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <LoadingState label="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <LoadingState label="Redirecting to sign in..." />
      </div>
    );
  }

  const hasAllowedRole = user.roles.some((role) => allowedRoles.includes(role));
  if (!hasAllowedRole) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <ErrorState
          title="Access Denied"
          message="Your account does not have an authorized role for this dashboard."
        />
      </div>
    );
  }

  return <>{children}</>;
}
