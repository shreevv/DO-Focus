import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    getPreferences: vi.fn().mockResolvedValue({
      startupEnabled: false,
      soundEnabled: true,
      soundVolume: 0.75,
      theme: "dark",
      dailyGoalSessions: 2,
      weeklyGoalSessions: 10,
    }),
    getAppInfo: vi.fn().mockResolvedValue({
      version: "1.0.0",
      dbPath: "C:\\Users\\demo\\AppData\\Roaming\\com.dofocus.app\\do_focus.db",
      offlineOnly: true,
    }),
    updatePreferences: vi.fn().mockImplementation(async (patch) => ({
      startupEnabled: false,
      soundEnabled: true,
      soundVolume: 0.75,
      theme: "dark",
      dailyGoalSessions: 2,
      weeklyGoalSessions: 10,
      ...patch,
    })),
    previewSound: vi.fn().mockResolvedValue(undefined),
  },
}));

import SettingsScreen from "@/screens/SettingsScreen";

describe("SettingsScreen locked protocol & controls", () => {
  it("renders autostart, sound controls, and read-only locked 90/20 protocol", async () => {
    render(<SettingsScreen />);
    await waitFor(() =>
      expect(screen.getByText("Launch DO Focus on Windows Startup")).toBeInTheDocument(),
    );

    expect(screen.getByText("Enable completion sounds")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Preview focus chime/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Preview nap chime/i })).toBeInTheDocument();

    // Protocol MUST remain read-only — never editable inputs for 90m or 20m.
    expect(screen.getByText("Focus Protocol (Locked)")).toBeInTheDocument();
    expect(screen.getByText("90 minutes (fixed)")).toBeInTheDocument();
    expect(screen.getByText("20 minutes (fixed)")).toBeInTheDocument();
    expect(screen.getByText("Disabled")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });
});
