import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatHoursMinutes,
  formatMinutesSeconds,
  formatShortMinutes,
  formatStreak,
} from "@/lib/format";
import { FOCUS_DURATION_SECONDS, NAP_DURATION_SECONDS } from "@/lib/constants";

describe("DO Focus protocol constants & formatters", () => {
  it("locks exact 90-minute focus and 20-minute nap constants", () => {
    expect(FOCUS_DURATION_SECONDS).toBe(5400);
    expect(NAP_DURATION_SECONDS).toBe(1200);
  });

  it("formats countdown clock values with zero padding", () => {
    expect(formatCountdown(5400)).toBe("90:00");
    expect(formatCountdown(1200)).toBe("20:00");
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(-5)).toBe("00:00");
  });

  it("formats hours and minutes cleanly", () => {
    expect(formatHoursMinutes(0)).toBe("0h 00m");
    expect(formatHoursMinutes(5400)).toBe("1h 30m");
    expect(formatHoursMinutes(10800)).toBe("3h 00m");
  });

  it("formats elapsed durations and streaks accurately", () => {
    expect(formatMinutesSeconds(1666)).toBe("27m 46s");
    expect(formatMinutesSeconds(42)).toBe("42s");
    expect(formatShortMinutes(2040)).toBe("34m");
    expect(formatStreak(1)).toBe("1 day");
    expect(formatStreak(7)).toBe("7 days");
  });
});
