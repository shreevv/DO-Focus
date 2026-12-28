import { useEffect, useState } from "react";
import { Bell, Database, Lock, Minus, Plus, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import type { AppInfo, Preferences, PreferencesPatch } from "@/lib/types";

interface SettingsScreenProps {
  onPreferencesChanged?: () => Promise<void>;
}

export default function SettingsScreen({ onPreferencesChanged }: SettingsScreenProps) {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([api.getPreferences(), api.getAppInfo()])
      .then(([p, i]) => {
        setPrefs(p);
        setInfo(i);
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  const applyPatch = async (patch: PreferencesPatch, feedback?: string) => {
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await api.updatePreferences(patch);
      setPrefs(updated);
      if (feedback) setStatusMsg(feedback);
      await onPreferencesChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePreview = async (kind: "focus" | "nap") => {
    try {
      await api.previewSound(kind);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const volumePct = Math.round((prefs?.soundVolume ?? 0.75) * 100);
  const isMac = info?.platform === "macos";
  const archLabel =
    info?.arch === "aarch64" ? "ARM64" : info?.arch === "x86_64" ? "x64" : info?.arch ?? "";
  const osName = isMac ? "macOS" : info?.platform === "linux" ? "Linux" : "Windows";
  const startupLabel = isMac ? "Launch DO Focus on Login" : "Launch DO Focus on Windows Startup";
  const notificationBadge = isMac
    ? "Native macOS Notification"
    : info?.platform === "linux"
      ? "Desktop Notification"
      : "Native Windows Toast";

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
        <div className="flex items-baseline gap-3">
          <h1 className="font-headline text-[22px] font-semibold tracking-[-0.015em] text-ink">
            Settings
          </h1>
          <span className="hidden text-[13px] text-ink-variant sm:inline">
            Desktop preferences &amp; locked protocol
          </span>
        </div>
        <span className="font-mono text-[12px] text-ink-variant">
          DO Focus v{info?.version ?? "1.0.1"}
          {archLabel ? ` · ${osName} ${archLabel}` : ""}
        </span>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-4 lg:px-8">
        <div className="mx-auto flex max-w-[920px] flex-col gap-3.5">
          {error && (
            <p className="rounded border border-error/40 bg-error-muted px-4 py-2 text-[12px] text-error">
              {error}
            </p>
          )}
          {statusMsg && (
            <p className="rounded border border-success/40 bg-success-muted px-4 py-2 text-[12px] text-success">
              {statusMsg}
            </p>
          )}

          {/* OS Integration */}
          <section className="overflow-hidden rounded-md border border-line bg-surface-card">
            <div className="border-b border-line bg-surface-low px-4 py-2">
              <h2 className="font-headline text-[13px] font-semibold text-ink">
                {osName} Integration
              </h2>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-ink">
                  {startupLabel}
                </span>
                <span className="text-[12px] text-ink-variant">
                  Lightweight offline startup. Window size and position are remembered automatically.
                </span>
              </div>
              <Switch
                aria-label={startupLabel}
                checked={prefs?.startupEnabled ?? false}
                disabled={!prefs}
                onCheckedChange={(checked) =>
                  void applyPatch(
                    { startupEnabled: checked },
                    checked
                      ? `DO Focus will launch automatically on ${isMac ? "login" : "Windows startup"}.`
                      : `${isMac ? "Launch on login" : "Windows startup launch"} disabled.`,
                  )
                }
              />
            </div>
          </section>

          {/* Sound & Notifications */}
          <section className="overflow-hidden rounded-md border border-line bg-surface-card">
            <div className="border-b border-line bg-surface-low px-4 py-2">
              <h2 className="font-headline text-[13px] font-semibold text-ink">
                Sound &amp; Notifications
              </h2>
            </div>
            <div className="divide-y divide-line">
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-ink">Enable completion sounds</span>
                  <span className="text-[12px] text-ink-variant">
                    Locally bundled chimes played by the native backend — works even when minimized.
                  </span>
                </div>
                <Switch
                  aria-label="Enable completion sounds"
                  checked={prefs?.soundEnabled ?? true}
                  disabled={!prefs}
                  onCheckedChange={(checked) => void applyPatch({ soundEnabled: checked })}
                />
              </div>

              <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 flex-col gap-2 max-w-[420px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                      <Volume2 className="h-4 w-4 text-ink-variant" strokeWidth={1.6} />
                      Chime volume
                    </span>
                    <span className="font-mono text-[12px] text-ink tabular-nums">{volumePct}%</span>
                  </div>
                  <Slider
                    aria-label="Chime volume"
                    min={0}
                    max={100}
                    step={5}
                    value={[volumePct]}
                    disabled={!prefs}
                    onValueChange={([v]) => {
                      if (prefs) setPrefs({ ...prefs, soundVolume: v / 100 });
                    }}
                    onValueCommit={([v]) => void applyPatch({ soundVolume: v / 100 })}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => void handlePreview("focus")}>
                    Preview focus chime
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => void handlePreview("nap")}>
                    Preview nap chime
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 text-[12px]">
                <span className="flex items-center gap-2 text-ink-variant">
                  <Bell className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} />
                  Desktop notifications
                </span>
                <span className="font-mono text-[11px] text-success">{notificationBadge}</span>
              </div>
            </div>
          </section>

          {/* Two-column compact row: Goals + Locked Protocol */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {/* Goals (Progress Indicators Only) */}
            <section className="overflow-hidden rounded-md border border-line bg-surface-card">
              <div className="border-b border-line bg-surface-low px-4 py-2">
                <h2 className="font-headline text-[13px] font-semibold text-ink">
                  Goals (Progress Indicators Only)
                </h2>
              </div>
              <div className="divide-y divide-line">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium text-ink">Daily target</span>
                    <span className="text-[11px] text-ink-variant">Scales progress bars only</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label="Decrease daily target"
                      disabled={!prefs || prefs.dailyGoalSessions <= 1}
                      onClick={() =>
                        prefs && void applyPatch({ dailyGoalSessions: prefs.dailyGoalSessions - 1 })
                      }
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-20 whitespace-nowrap text-center font-mono text-[12px] text-ink tabular-nums">
                      {prefs?.dailyGoalSessions ?? 2} blocks
                    </span>
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label="Increase daily target"
                      disabled={!prefs || prefs.dailyGoalSessions >= 8}
                      onClick={() =>
                        prefs && void applyPatch({ dailyGoalSessions: prefs.dailyGoalSessions + 1 })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium text-ink">Weekly target</span>
                    <span className="text-[11px] text-ink-variant">1 block = 90m completed</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label="Decrease weekly target"
                      disabled={!prefs || prefs.weeklyGoalSessions <= 1}
                      onClick={() =>
                        prefs && void applyPatch({ weeklyGoalSessions: prefs.weeklyGoalSessions - 1 })
                      }
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-20 whitespace-nowrap text-center font-mono text-[12px] text-ink tabular-nums">
                      {prefs?.weeklyGoalSessions ?? 10} blocks
                    </span>
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label="Increase weekly target"
                      disabled={!prefs || prefs.weeklyGoalSessions >= 40}
                      onClick={() =>
                        prefs && void applyPatch({ weeklyGoalSessions: prefs.weeklyGoalSessions + 1 })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </section>

            {/* Locked Focus Protocol (READ-ONLY) */}
            <section className="flex flex-col overflow-hidden rounded-md border border-line bg-surface-low">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="flex items-center gap-2 font-headline text-[13px] font-semibold text-ink">
                  <Lock className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
                  Focus Protocol (Locked)
                </span>
                <span className="rounded-sm border border-line bg-surface-card px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Read-Only
                </span>
              </div>
              <div className="divide-y divide-line text-[12px]">
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="text-ink-variant">Focus duration</span>
                  <span className="font-mono font-medium text-ink">90 minutes (fixed)</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="text-ink-variant">Mandatory nap</span>
                  <span className="font-mono font-medium text-ink">20 minutes (fixed)</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="text-ink-variant">Pause &amp; skip</span>
                  <span className="font-mono font-medium text-ink">Disabled</span>
                </div>
              </div>
              <div className="mt-auto border-t border-line px-4 py-2 text-[11px] text-ink-muted">
                Core protocol rules are permanent constants and cannot be modified.
              </div>
            </section>
          </div>

          {/* Data & About */}
          <section className="overflow-hidden rounded-md border border-line bg-surface-card">
            <div className="border-b border-line bg-surface-low px-4 py-2">
              <h2 className="font-headline text-[13px] font-semibold text-ink">Data &amp; About</h2>
            </div>
            <div className="divide-y divide-line text-[12px]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className="flex items-center gap-2 text-ink">
                  <Database className="h-3.5 w-3.5 text-success" strokeWidth={1.6} />
                  Local SQLite database
                </span>
                <span className="font-mono text-[11px] text-ink-variant">
                  Stored locally · Offline only
                </span>
              </div>
              {info?.dbPath && (
                <div className="px-4 py-2 font-mono text-[11px] text-ink-muted break-all">
                  {info.dbPath}
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-ink">Application version</span>
                <span className="font-mono text-[12px] text-ink-variant tabular-nums">
                  v{info?.version ?? "1.0.1"}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
