import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HomeScreen } from "@/screens/HomeScreen";
import type { TimerViewState } from "@/hooks/useTimer";
import type { SubjectWithStats } from "@/lib/types";

const mockSubjects: SubjectWithStats[] = [
  {
    id: "subj-1",
    name: "Systems Architecture",
    colour: "#6B9AC4",
    createdAt: 0,
    isActive: true,
    deletedAt: null,
    completedSessions: 2,
    completedSeconds: 10800,
    todaySeconds: 5400,
    weekSeconds: 10800,
    cancelledSessions: 0,
  },
];

function makeTimer(overrides: Partial<TimerViewState> = {}): TimerViewState {
  return {
    snapshot: {
      phase: "idle",
      sessionId: null,
      subjectId: null,
      subjectName: null,
      subjectColour: null,
      startedAtMs: null,
      endsAtMs: null,
      serverNowMs: Date.now(),
      focusDurationSeconds: 5400,
      napDurationSeconds: 1200,
      focusWallDurationMs: 5400_000,
      napWallDurationMs: 1200_000,
      devScaleActive: false,
      showCompletionModal: false,
      lastCompletedSession: null,
      napCompletedNotice: false,
    },
    remainingSeconds: 5400,
    elapsedSeconds: 0,
    progress: 1,
    loading: false,
    error: null,
    refresh: vi.fn(),
    startFocus: vi.fn().mockResolvedValue(undefined),
    cancelFocus: vi.fn().mockResolvedValue(undefined),
    dismissCompletion: vi.fn().mockResolvedValue(undefined),
    dismissNapNotice: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("HomeScreen strict 90/20 protocol rules", () => {
  it("renders Ready to focus with 90:00 and no duration selector or pause button", () => {
    render(
      <HomeScreen
        timer={makeTimer()}
        subjects={mockSubjects}
        selectedSubjectId="subj-1"
        onSelectSubject={vi.fn()}
        summary={null}
        onNavigateSubjects={vi.fn()}
      />,
    );
    expect(screen.getByText("90:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start Focus/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("shows Cancel confirmation dialog during active focus and has no pause/resume", async () => {
    const cancelFocus = vi.fn().mockResolvedValue(undefined);
    const now = Date.now();
    render(
      <HomeScreen
        timer={makeTimer({
          snapshot: {
            phase: "focusing",
            sessionId: "s-1",
            subjectId: "subj-1",
            subjectName: "Systems Architecture",
            subjectColour: "#6B9AC4",
            startedAtMs: now - 1666_000,
            endsAtMs: now + 3734_000,
            serverNowMs: now,
            focusDurationSeconds: 5400,
            napDurationSeconds: 1200,
            focusWallDurationMs: 5400_000,
            napWallDurationMs: 1200_000,
            devScaleActive: false,
            showCompletionModal: false,
            lastCompletedSession: null,
            napCompletedNotice: false,
          },
          remainingSeconds: 3734,
          elapsedSeconds: 1666,
          progress: 0.69,
          cancelFocus,
        })}
        subjects={mockSubjects}
        selectedSubjectId="subj-1"
        onSelectSubject={vi.fn()}
        summary={null}
        onNavigateSubjects={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /resume/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Cancel Session/i }));
    expect(await screen.findByText(/Cancel active session\?/i)).toBeInTheDocument();
    expect(cancelFocus).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Confirm Cancel/i }));
    await waitFor(() => expect(cancelFocus).toHaveBeenCalledTimes(1));
  });

  it("exposes zero skip, pause, or cancel buttons during the mandatory 20-minute nap", () => {
    const now = Date.now();
    render(
      <HomeScreen
        timer={makeTimer({
          snapshot: {
            phase: "napping",
            sessionId: "s-1",
            subjectId: "subj-1",
            subjectName: "Systems Architecture",
            subjectColour: "#6B9AC4",
            startedAtMs: now - 328_000,
            endsAtMs: now + 872_000,
            serverNowMs: now,
            focusDurationSeconds: 5400,
            napDurationSeconds: 1200,
            focusWallDurationMs: 5400_000,
            napWallDurationMs: 1200_000,
            devScaleActive: false,
            showCompletionModal: false,
            lastCompletedSession: null,
            napCompletedNotice: false,
          },
          remainingSeconds: 872,
          elapsedSeconds: 328,
          progress: 0.72,
        })}
        subjects={mockSubjects}
        selectedSubjectId="subj-1"
        onSelectSubject={vi.fn()}
        summary={null}
        onNavigateSubjects={vi.fn()}
      />,
    );

    expect(screen.getByText("14:32")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /skip/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel/i })).not.toBeInTheDocument();
  });
});
