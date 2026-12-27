use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TimerPhase {
    Idle,
    Focusing,
    Napping,
}

impl TimerPhase {
    pub fn from_db(value: &str) -> Self {
        match value {
            "focusing" => TimerPhase::Focusing,
            "napping" => TimerPhase::Napping,
            _ => TimerPhase::Idle,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubjectRecord {
    pub id: String,
    pub name: String,
    pub colour: String,
    pub created_at: i64,
    pub is_active: bool,
    pub deleted_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubjectWithStats {
    pub id: String,
    pub name: String,
    pub colour: String,
    pub created_at: i64,
    pub is_active: bool,
    pub deleted_at: Option<i64>,
    pub completed_sessions: i64,
    pub completed_seconds: i64,
    pub today_seconds: i64,
    pub week_seconds: i64,
    pub cancelled_sessions: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionRecord {
    pub id: String,
    pub subject_id: String,
    pub subject_name: String,
    pub subject_colour: String,
    pub start_time: i64,
    pub end_time: i64,
    pub actual_duration_seconds: i64,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimerSnapshot {
    pub phase: TimerPhase,
    pub session_id: Option<String>,
    pub subject_id: Option<String>,
    pub subject_name: Option<String>,
    pub subject_colour: Option<String>,
    pub started_at_ms: Option<i64>,
    pub ends_at_ms: Option<i64>,
    pub server_now_ms: i64,
    pub focus_duration_seconds: i64,
    pub nap_duration_seconds: i64,
    pub focus_wall_duration_ms: i64,
    pub nap_wall_duration_ms: i64,
    pub dev_scale_active: bool,
    pub show_completion_modal: bool,
    pub last_completed_session: Option<SessionRecord>,
    pub nap_completed_notice: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CancelSessionResult {
    pub timer: TimerSnapshot,
    pub cancelled_session: SessionRecord,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preferences {
    pub startup_enabled: bool,
    pub sound_enabled: bool,
    pub sound_volume: f64,
    pub theme: String,
    pub daily_goal_sessions: i64,
    pub weekly_goal_sessions: i64,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreferencesPatch {
    pub startup_enabled: Option<bool>,
    pub sound_enabled: Option<bool>,
    pub sound_volume: Option<f64>,
    pub daily_goal_sessions: Option<i64>,
    pub weekly_goal_sessions: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubjectBreakdownItem {
    pub subject_id: String,
    pub name: String,
    pub colour: String,
    pub is_active: bool,
    pub completed_sessions: i64,
    pub completed_seconds: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardSummary {
    pub today_completed_seconds: i64,
    pub today_completed_sessions: i64,
    pub weekly_completed_seconds: i64,
    pub weekly_completed_sessions: i64,
    pub total_completed_seconds: i64,
    pub total_completed_sessions: i64,
    pub current_streak_days: i64,
    pub longest_streak_days: i64,
    pub daily_goal_sessions: i64,
    pub weekly_goal_sessions: i64,
    pub weekly_subject_breakdown: Vec<SubjectBreakdownItem>,
    pub recent_sessions: Vec<SessionRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyPoint {
    pub date: String,
    pub label: String,
    pub completed_sessions: i64,
    pub completed_hours: f64,
    pub completed_seconds: i64,
    pub cancelled_sessions: i64,
    pub cancelled_minutes: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WeeklyComparisonPoint {
    pub day: String,
    pub this_week_hours: f64,
    pub last_week_hours: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeatmapCell {
    pub date: String,
    pub completed_sessions: i64,
    pub level: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyticsPayload {
    pub range: String,
    pub total_completed_seconds: i64,
    pub total_completed_sessions: i64,
    pub today_completed_seconds: i64,
    pub weekly_completed_seconds: i64,
    pub monthly_completed_seconds: i64,
    pub cancelled_sessions: i64,
    pub cancelled_focus_seconds: i64,
    pub current_streak_days: i64,
    pub longest_streak_days: i64,
    pub daily_series: Vec<DailyPoint>,
    pub subject_distribution: Vec<SubjectBreakdownItem>,
    pub weekly_comparison: Vec<WeeklyComparisonPoint>,
    pub consistency_heatmap: Vec<HeatmapCell>,
    pub active_days_last_84: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SoundKind {
    Focus,
    Nap,
}
