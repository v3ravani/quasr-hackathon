import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import StudentOverviewPage from "@/app/student/page";
import StudentSkillsPage from "@/app/student/skills/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/student",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/context/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: "u1",
      email: "rahul@techu.edu",
      full_name: "Rahul Jain",
      account_status: "active",
      email_verified: true,
      roles: ["student"],
      assignments: [],
      permissions: [],
      csrf_token: "csrf",
      last_login_at: null,
    },
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

vi.mock("@/services/student-api", () => ({
  studentApi: {
    getOverview: vi.fn().mockResolvedValue({
      success: true,
      message: "ok",
      data: {
        student: { full_name: "Rahul Jain", college_name: "Tech University", student_number: "CS01" },
        completeness: { percentage: 66.7 },
        counts: {
          projects: 3,
          certificates: 1,
          internships: 1,
          verified_skills: 2,
          claimed_skills: 1,
          expired_skills: 0,
          published_drives: 1,
        },
        github: { connected: false, status: "disconnected" },
        learning: { has_active_path: false },
      },
    }),
    getTargetCompanies: vi.fn().mockResolvedValue({ success: true, message: "ok", data: [] }),
    listDrives: vi.fn().mockResolvedValue({ success: true, message: "ok", data: [] }),
    listAssessmentAttempts: vi.fn().mockResolvedValue({ success: true, message: "ok", data: [] }),
    listSkills: vi.fn().mockResolvedValue({
      success: true,
      message: "ok",
      data: [
        {
          id: "sk1",
          name: "Python",
          category: "Programming Languages",
          status: "verified",
          evidence_count: 2,
        },
      ],
    }),
  },
}));

describe("Stage 3 Student Dashboard Pages", () => {
  it("renders StudentOverviewPage with real backend metrics", async () => {
    render(<StudentOverviewPage />);
    await waitFor(() => {
      expect(screen.getByText("Welcome back, Rahul Jain")).toBeInTheDocument();
      expect(screen.getAllByText("66.7%").length).toBeGreaterThan(0);
      expect(screen.getByText("Skills Overview")).toBeInTheDocument();
    });
  });

  it("renders StudentSkillsPage with verified skill row", async () => {
    render(<StudentSkillsPage />);
    await waitFor(() => {
      expect(screen.getByText("Python")).toBeInTheDocument();
      expect(screen.getByText("verified")).toBeInTheDocument();
    });
  });
});
