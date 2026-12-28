export type TimerPhase = "idle" | "focusing" | "napping";
export type NavRoute = "home" | "subjects" | "analytics" | "settings";
export type AnalyticsRange = "week" | "month" | "all";
export type SoundKind = "focus" | "nap";

export interface SubjectRecord {
  id: string;
  name: string;
  colour: string;
  createdAt: number;
  isActive: boolean;
  deletedAt: number | null;
}

export interface SubjectWithStats extends SubjectRecord {
  completedSessions: number;
  completedSeconds: number;
  todaySeconds: number;
  weekSeconds: number;
  cancelledSessions: number;
}

export interface SessionRecord {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectColour: string;
  startTime: number;
  endTime: number;
  actualDurationSeconds: number;
  status: "completed" | "cancelled";
  createdAt: number;
}

export interface TimerSnapshot {
  phase: TimerPhase;
  sessionId: string | null;
  subjectId: string | null;
  subjectName: string | null;
  subjectColour: string | null;
  startedAtMs: number | null;
  endsAtMs: number | null;
  serverNowMs: number;
  focusDurationSeconds: number;
  napDurationSeconds: number;
  focusWallDurationMs: number;
  napWallDurationMs: number;
  devScaleActive: boolean;
  showCompletionModal: boolean;
  lastCompletedSession: SessionRecord | null;
  napCompletedNotice: boolean;
}

export interface CancelSessionResult {
  timer: TimerSnapshot;
  cancelledSession: SessionRecord;
}

export interface Preferences {
  startupEnabled: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  theme: string;
  dailyGoalSessions: number;
  weeklyGoalSessions: number;
}

export interface PreferencesPatch {
  startupEnabled?: boolean;
  soundEnabled?: boolean;
  soundVolume?: number;
  dailyGoalSessions?: number;
  weeklyGoalSessions?: number;
}

export interface SubjectBreakdownItem {
  subjectId: string;
  name: string;
  colour: string;
  isActive: boolean;
  completedSessions: number;
  completedSeconds: number;
  percentage: number;
}

export interface DashboardSummary {
  todayCompletedSeconds: number;
  todayCompletedSessions: number;
  weeklyCompletedSeconds: number;
  weeklyCompletedSessions: number;
  totalCompletedSeconds: number;
  totalCompletedSessions: number;
  currentStreakDays: number;
  longestStreakDays: number;
  dailyGoalSessions: number;
  weeklyGoalSessions: number;
  weeklySubjectBreakdown: SubjectBreakdownItem[];
  recentSessions: SessionRecord[];
}

export interface DailyPoint {
  date: string;
  label: string;
  completedSessions: number;
  completedHours: number;
  completedSeconds: number;
  cancelledSessions: number;
  cancelledMinutes: number;
}

export interface WeeklyComparisonPoint {
  day: string;
  thisWeekHours: number;
  lastWeekHours: number;
}

export interface HeatmapCell {
  date: string;
  completedSessions: number;
  level: number;
}

export interface AnalyticsPayload {
  range: AnalyticsRange;
  totalCompletedSeconds: number;
  totalCompletedSessions: number;
  todayCompletedSeconds: number;
  weeklyCompletedSeconds: number;
  monthlyCompletedSeconds: number;
  cancelledSessions: number;
  cancelledFocusSeconds: number;
  currentStreakDays: number;
  longestStreakDays: number;
  dailySeries: DailyPoint[];
  subjectDistribution: SubjectBreakdownItem[];
  weeklyComparison: WeeklyComparisonPoint[];
  consistencyHeatmap: HeatmapCell[];
  activeDaysLast84: number;
}

export interface AppInfo {
  version: string;
  dbPath: string;
  offlineOnly: boolean;
  platform?: string;
  arch?: string;
}
