import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    getAnalytics: vi.fn().mockResolvedValue({
      range: "week",
      totalCompletedSeconds: 5400 * 4,
      totalCompletedSessions: 4,
      todayCompletedSeconds: 5400,
      weeklyCompletedSeconds: 5400 * 4,
      monthlyCompletedSeconds: 5400 * 4,
      cancelledSessions: 2,
      cancelledFocusSeconds: 2040,
      currentStreakDays: 3,
      longestStreakDays: 5,
      dailySeries: [
        { date: "2026-12-27", label: "Sun", completedSessions: 1, completedHours: 1.5, completedSeconds: 5400, cancelledSessions: 0, cancelledMinutes: 0 },
      ],
      subjectDistribution: [
        { subjectId: "s1", name: "Systems Architecture", colour: "#6B9AC4", isActive: true, completedSessions: 4, completedSeconds: 21600, percentage: 100 },
      ],
      weeklyComparison: [
        { day: "Sun", thisWeekHours: 1.5, lastWeekHours: 0 },
      ],
      consistencyHeatmap: [
        { date: "2026-12-27", completedSessions: 1, level: 1 },
      ],
      activeDaysLast84: 3,
    }),
  },
}));

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 640, height: 240 }}>{children}</div>
    ),
  };
});

import AnalyticsScreen from "@/screens/AnalyticsScreen";

describe("AnalyticsScreen strict completed vs cancelled separation", () => {
  it("displays completed hours (6h 00m) separately from cancelled elapsed time (34m)", async () => {
    render(<AnalyticsScreen />);
    await waitFor(() => expect(screen.getByText("6h 00m")).toBeInTheDocument());

    expect(screen.getByText("Completed Hours")).toBeInTheDocument();
    expect(screen.getByText("Cancelled (Separate)")).toBeInTheDocument();
    expect(screen.getByText("34m elapsed")).toBeInTheDocument();
    expect(screen.getByText("3 days")).toBeInTheDocument();
    expect(screen.getByText("5 days")).toBeInTheDocument();
  });
});
