"use client";

import * as React from "react";
import {
  ApiClientError,
  fetchCurrentUser,
  loginUser,
  logoutUser,
} from "@/services/api-client";
import type { AuthUser, LoginPayload } from "@/types/api";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

const COLLEGE_ROLES = new Set([
  "college_admin",
  "tpo",
  "placement_coordinator",
  "faculty",
  "college_viewer",
]);

const COMPANY_ROLES = new Set([
  "company_admin",
  "recruitment_manager",
  "recruiter",
  "hiring_manager",
  "interviewer",
  "company_viewer",
]);

/**
 * Determine the default dashboard path for an authenticated user based on
 * their active canonical roles.
 */
export function getDefaultDashboardPath(user: AuthUser): string {
  if (user.roles.includes("student")) return "/student";
  if (user.roles.some((r) => COLLEGE_ROLES.has(r))) return "/college";
  if (user.roles.some((r) => COMPANY_ROLES.has(r))) return "/company";
  return "/";
}

/**
 * Provides in-memory authentication state backed by FastAPI HTTP-only cookies.
 * Never persists credentials or tokens in localStorage or sessionStorage.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);

  const refreshUser = React.useCallback(async () => {
    setLoading(true);
    try {
      const current = await fetchCurrentUser();
      setUser(current);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setUser(null);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = React.useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const authenticated = await loginUser(payload);
    setUser(authenticated);
    return authenticated;
  }, []);

  const logout = React.useCallback(async (): Promise<void> => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = React.useMemo(
    () => ({ user, loading, login, logout, refreshUser }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
