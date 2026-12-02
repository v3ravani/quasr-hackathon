import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ProtectedRoute } from "@/components/shared/protected-route";
import LoginPage from "@/app/(auth)/login/page";
import { apiFetch, setCsrfToken } from "@/services/api-client";

const replaceMock = vi.fn();
const pushMock = vi.fn();
const loginMock = vi.fn();
let mockAuthState = {
  user: null as null | {
    id: string;
    email: string;
    full_name: string;
    account_status: string;
    email_verified: boolean;
    roles: string[];
    assignments: [];
    permissions: [];
    csrf_token: string | null;
    last_login_at: string | null;
  },
  loading: false,
  login: loginMock,
  logout: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
}));

vi.mock("@/context/auth-context", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/context/auth-context")>();
  return {
    ...actual,
    useAuth: () => mockAuthState,
  };
});

describe("Stage 2 Authentication & Protected Routes", () => {
  beforeEach(() => {
    replaceMock.mockReset();
    pushMock.mockReset();
    loginMock.mockReset();
    setCsrfToken(null);
  });

  it("redirects unauthenticated users from ProtectedRoute to /login", async () => {
    mockAuthState = { ...mockAuthState, user: null, loading: false };
    render(
      <ProtectedRoute allowedRoles={["student"]}>
        <div>Protected Content</div>
      </ProtectedRoute>
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });

  it("blocks authenticated users lacking the required canonical role", () => {
    mockAuthState = {
      ...mockAuthState,
      loading: false,
      user: {
        id: "u1",
        email: "s@example.com",
        full_name: "Student",
        account_status: "active",
        email_verified: true,
        roles: ["student"],
        assignments: [],
        permissions: [],
        csrf_token: "csrf",
        last_login_at: null,
      },
    };
    render(
      <ProtectedRoute allowedRoles={["college_admin"]}>
        <div>College Admin Only</div>
      </ProtectedRoute>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Access Denied");
    expect(screen.queryByText("College Admin Only")).not.toBeInTheDocument();
  });

  it("renders protected content for authorized role", () => {
    mockAuthState = {
      ...mockAuthState,
      loading: false,
      user: {
        id: "u2",
        email: "tpo@example.com",
        full_name: "TPO User",
        account_status: "active",
        email_verified: true,
        roles: ["tpo"],
        assignments: [],
        permissions: [],
        csrf_token: "csrf",
        last_login_at: null,
      },
    };
    render(
      <ProtectedRoute allowedRoles={["college_admin", "tpo"]}>
        <div>College Portal</div>
      </ProtectedRoute>
    );

    expect(screen.getByText("College Portal")).toBeInTheDocument();
  });

  it("submits LoginPage form and redirects to role dashboard", async () => {
    loginMock.mockResolvedValue({
      id: "u1",
      email: "s@example.com",
      full_name: "Student",
      account_status: "active",
      email_verified: true,
      roles: ["student"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf",
      last_login_at: null,
    });

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "s@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "s@example.com",
        password: "StrongPass123!",
      });
      expect(pushMock).toHaveBeenCalledWith("/student");
    });
  });

  it("attaches X-CSRF-Token on POST requests with credentials: include", async () => {
    setCsrfToken("csrf-secret-xyz");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: "ok", data: { logged_out: true } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/auth/logout", { method: "POST" });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/auth/logout"),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: expect.objectContaining({
          "X-CSRF-Token": "csrf-secret-xyz",
        }),
      })
    );
    vi.unstubAllGlobals();
  });

  it("logs in via one-click demo buttons for Student, College, and Company", async () => {
    loginMock.mockResolvedValueOnce({
      id: "d1",
      email: "student.demo@techu.edu",
      full_name: "Rahul Jain",
      account_status: "active",
      email_verified: true,
      roles: ["student"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf",
      last_login_at: null,
    });
    loginMock.mockResolvedValueOnce({
      id: "d2",
      email: "college.demo@techu.edu",
      full_name: "Dr. Meera Nair (T&P)",
      account_status: "active",
      email_verified: true,
      roles: ["tpo"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf",
      last_login_at: null,
    });
    loginMock.mockResolvedValueOnce({
      id: "d3",
      email: "company.demo@cloudscale.io",
      full_name: "Arjun Mehta (Recruiter)",
      account_status: "active",
      email_verified: true,
      roles: ["recruiter"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf",
      last_login_at: null,
    });

    const { container } = render(<LoginPage />);
    const view = within(container);

    fireEvent.click(view.getByRole("button", { name: /Login as Student/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "student.demo@techu.edu",
        password: "DemoPassword123!",
      });
      expect(pushMock).toHaveBeenCalledWith("/student");
    });

    fireEvent.click(view.getByRole("button", { name: /Login as College/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "college.demo@techu.edu",
        password: "DemoPassword123!",
      });
      expect(pushMock).toHaveBeenCalledWith("/college");
    });

    fireEvent.click(view.getByRole("button", { name: /Login as Company/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "company.demo@cloudscale.io",
        password: "DemoPassword123!",
      });
      expect(pushMock).toHaveBeenCalledWith("/company");
    });
  });
});
