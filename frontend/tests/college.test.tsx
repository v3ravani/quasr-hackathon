import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import CollegeDashboardPage from "@/app/college/page";
import CollegeAiQueuePage from "@/app/college/ai-queue/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/college",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/context/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: "tpo1",
      email: "college.demo@techu.edu",
      full_name: "Dr. Meera Nair (T&P)",
      account_status: "active",
      email_verified: true,
      roles: ["tpo"],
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

const reviewAiItemMock = vi.fn().mockResolvedValue({ success: true, message: "ok", data: {} });

vi.mock("@/services/college-api", () => ({
  collegeApi: {
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      message: "ok",
      data: { id: "c1", name: "Tech University", code: "TECHU", email: "tpo@techu.edu", status: "active" },
    }),
    listStudents: vi.fn().mockResolvedValue({
      success: true,
      message: "ok",
      data: [
        { id: "s1", user_id: "u1", college_id: "c1", department_id: null, batch_id: null, student_number: "CS01", location: "BLR" },
      ],
    }),
    getAnalyticsOverview: vi.fn().mockRejectedValue(new Error("404")),
    listInterventions: vi.fn().mockRejectedValue(new Error("404")),
    listDrives: vi.fn().mockRejectedValue(new Error("404")),
    listAiQueue: vi.fn().mockResolvedValue({
      success: true,
      message: "ok",
      data: [
        {
          id: "ai1",
          title: "Docker Workshop Recommendation",
          agent_type: "Industry Skill-Gap Profiler",
          priority: "High",
          explanation: "40% JD demand vs 10% verified coverage.",
          review_status: "pending_review",
        },
      ],
    }),
    reviewAiItem: (...args: unknown[]) => reviewAiItemMock(...args),
  },
}));

describe("Stage 4 College Dashboard Pages", () => {
  it("renders CollegeDashboardPage with live college profile and enrolled student count", async () => {
    render(<CollegeDashboardPage />);
    await waitFor(() => {
      expect(screen.getByText("Good morning, Placement Team")).toBeInTheDocument();
      expect(screen.getByText(/Tech University \(TECHU\)/)).toBeInTheDocument();
      expect(screen.getByText("Students Enrolled")).toBeInTheDocument();
    });
  });

  it("renders CollegeAiQueuePage and submits approval decision", async () => {
    const { container } = render(<CollegeAiQueuePage />);
    const view = within(container);
    await waitFor(() => {
      expect(view.getByText("Docker Workshop Recommendation")).toBeInTheDocument();
    });
    fireEvent.click(view.getByRole("button", { name: "Approve" }));
    await waitFor(() => {
      expect(reviewAiItemMock).toHaveBeenCalledWith("ai1", { decision: "approved" });
    });
  });
});
