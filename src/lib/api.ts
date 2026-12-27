import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AnalyticsPayload,
  AnalyticsRange,
  AppInfo,
  CancelSessionResult,
  DashboardSummary,
  Preferences,
  PreferencesPatch,
  SessionRecord,
  SoundKind,
  SubjectRecord,
  SubjectWithStats,
  TimerSnapshot,
} from "./types";

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in window &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

function assertTauri(): void {
  if (!isTauriRuntime()) {
    throw new Error("DO Focus native backend is unavailable outside the desktop runtime.");
  }
}

export const api = {
  getTimerState(): Promise<TimerSnapshot> {
    assertTauri();
    return invoke<TimerSnapshot>("get_timer_state");
  },

  startFocusSession(subjectId: string): Promise<TimerSnapshot> {
    assertTauri();
    return invoke<TimerSnapshot>("start_focus_session", { subjectId });
  },

  cancelFocusSession(): Promise<CancelSessionResult> {
    assertTauri();
    return invoke<CancelSessionResult>("cancel_focus_session");
  },

  dismissCompletionModal(): Promise<TimerSnapshot> {
    assertTauri();
    return invoke<TimerSnapshot>("dismiss_completion_modal");
  },

  dismissNapNotice(): Promise<TimerSnapshot> {
    assertTauri();
    return invoke<TimerSnapshot>("dismiss_nap_notice");
  },

  listSubjects(includeArchived = false): Promise<SubjectWithStats[]> {
    assertTauri();
    return invoke<SubjectWithStats[]>("list_subjects", { includeArchived });
  },

  createSubject(name: string, colour: string): Promise<SubjectRecord> {
    assertTauri();
    return invoke<SubjectRecord>("create_subject", { name, colour });
  },

  renameSubject(id: string, name: string, colour: string): Promise<SubjectRecord> {
    assertTauri();
    return invoke<SubjectRecord>("rename_subject", { id, name, colour });
  },

  deleteSubject(id: string): Promise<void> {
    assertTauri();
    return invoke<void>("delete_subject", { id });
  },

  getDashboardSummary(): Promise<DashboardSummary> {
    assertTauri();
    return invoke<DashboardSummary>("get_dashboard_summary");
  },

  getRecentSessions(limit = 20): Promise<SessionRecord[]> {
    assertTauri();
    return invoke<SessionRecord[]>("get_recent_sessions", { limit });
  },

  getAnalytics(range: AnalyticsRange): Promise<AnalyticsPayload> {
    assertTauri();
    return invoke<AnalyticsPayload>("get_analytics", { range });
  },

  getPreferences(): Promise<Preferences> {
    assertTauri();
    return invoke<Preferences>("get_preferences");
  },

  updatePreferences(patch: PreferencesPatch): Promise<Preferences> {
    assertTauri();
    return invoke<Preferences>("update_preferences", { patch });
  },

  previewSound(kind: SoundKind): Promise<void> {
    assertTauri();
    return invoke<void>("preview_sound", { kind });
  },

  getAppInfo(): Promise<AppInfo> {
    assertTauri();
    return invoke<AppInfo>("get_app_info");
  },

  async onTimerStateChanged(handler: (snapshot: TimerSnapshot) => void): Promise<UnlistenFn> {
    if (!isTauriRuntime()) return () => {};
    return listen<TimerSnapshot>("timer:state-changed", (event) => handler(event.payload));
  },
};
