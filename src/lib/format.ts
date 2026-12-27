export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatHoursMinutes(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function formatMinutesSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatShortMinutes(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  if (mins === 0) return `${safe}s`;
  return `${mins}m`;
}

export function formatClockTime(epochMs: number): string {
  const d = new Date(epochMs);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatGreeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function formatDateHeader(date = new Date()): string {
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatRelativeSessionDate(epochMs: number, now = Date.now()): string {
  const d = new Date(epochMs);
  const n = new Date(now);
  const timeStr = formatClockTime(epochMs);

  const dayKey = (dt: Date) =>
    `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
  const yesterday = new Date(n);
  yesterday.setDate(n.getDate() - 1);

  if (dayKey(d) === dayKey(n)) return `Today · ${timeStr}`;
  if (dayKey(d) === dayKey(yesterday)) return `Yesterday · ${timeStr}`;
  const datePart = d.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${datePart} · ${timeStr}`;
}

export function formatStreak(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}
