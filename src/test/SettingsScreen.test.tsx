import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";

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
      version: "1.0.1",
      dbPath: "C:\\Users\\demo\\AppData\\Roaming\\com.dofocus.app\\do_focus.db",
      offlineOnly: true,
      platform: "windows",
      arch: "x86_64",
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

describe("SettingsScreen locked protocol & platform-native controls", () => {
  it("renders Windows autostart, sound controls, and read-only locked 90/20 protocol", async () => {
    render(<SettingsScreen />);
    await waitFor(() =>
      expect(screen.getByText("Launch DO Focus on Windows Startup")).toBeInTheDocument(),
    );

    expect(screen.getByText("DO Focus v1.0.1 · Windows x64")).toBeInTheDocument();
    expect(screen.getByText("Native Windows Toast")).toBeInTheDocument();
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

  it("adapts integration copy natively for macOS Apple Silicon (ARM64)", async () => {
    vi.mocked(api.getAppInfo).mockResolvedValueOnce({
      version: "1.0.1",
      dbPath: "/Users/demo/Library/Application Support/com.dofocus.desktop/do_focus.db",
      offlineOnly: true,
      platform: "macos",
      arch: "aarch64",
    });

    render(<SettingsScreen />);
    await waitFor(() =>
      expect(screen.getByText("Launch DO Focus on Login")).toBeInTheDocument(),
    );
    expect(screen.getByText("DO Focus v1.0.1 · macOS ARM64")).toBeInTheDocument();
    expect(screen.getByText("Native macOS Notification")).toBeInTheDocument();
  });
});
