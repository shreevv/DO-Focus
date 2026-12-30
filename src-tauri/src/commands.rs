use crate::audio;
use crate::db::{now_utc_ms, Database};
use crate::models::{
    AnalyticsPayload, CancelSessionResult, DashboardSummary, Preferences, PreferencesPatch,
    SessionRecord, SoundKind, SubjectRecord, SubjectWithStats, TimerSnapshot,
};
use crate::timer::{dispatch_events, emit_timer_snapshot, TimerScheduler};
use std::sync::Arc;
use tauri::{AppHandle, Manager, State};
#[cfg(not(target_os = "windows"))]
use tauri_plugin_autostart::ManagerExt;

pub struct AppState {
    pub db: Arc<Database>,
    pub scheduler: TimerScheduler,
}

#[tauri::command]
pub fn get_timer_state(app: AppHandle, state: State<'_, AppState>) -> Result<TimerSnapshot, String> {
    let now = now_utc_ms();
    let events = state.db.advance_timer_at(now).map_err(String::from)?;
    if events.focus_completed || events.nap_completed {
        dispatch_events(&app, &state.db, events);
        state.scheduler.notify_state_change();
    }
    state.db.get_timer_state().map_err(String::from)
}

#[tauri::command]
pub fn start_focus_session(
    app: AppHandle,
    state: State<'_, AppState>,
    subject_id: String,
) -> Result<TimerSnapshot, String> {
    let snap = state
        .db
        .start_focus_session_at(&subject_id, now_utc_ms())
        .map_err(String::from)?;
    emit_timer_snapshot(&app, &snap);
    state.scheduler.notify_state_change();
    Ok(snap)
}

#[tauri::command]
pub fn cancel_focus_session(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<CancelSessionResult, String> {
    let result = state
        .db
        .cancel_focus_session_at(now_utc_ms())
        .map_err(String::from)?;
    emit_timer_snapshot(&app, &result.timer);
    state.scheduler.notify_state_change();
    Ok(result)
}

#[tauri::command]
pub fn dismiss_completion_modal(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<TimerSnapshot, String> {
    let snap = state.db.dismiss_completion_modal().map_err(String::from)?;
    emit_timer_snapshot(&app, &snap);
    Ok(snap)
}

#[tauri::command]
pub fn dismiss_nap_notice(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<TimerSnapshot, String> {
    let snap = state.db.dismiss_nap_notice().map_err(String::from)?;
    emit_timer_snapshot(&app, &snap);
    Ok(snap)
}

#[tauri::command]
pub fn list_subjects(
    state: State<'_, AppState>,
    include_archived: Option<bool>,
) -> Result<Vec<SubjectWithStats>, String> {
    state
        .db
        .list_subjects(include_archived.unwrap_or(false))
        .map_err(String::from)
}

#[tauri::command]
pub fn create_subject(
    state: State<'_, AppState>,
    name: String,
    colour: String,
) -> Result<SubjectRecord, String> {
    state.db.create_subject(&name, &colour).map_err(String::from)
}

#[tauri::command]
pub fn rename_subject(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    name: String,
    colour: String,
) -> Result<SubjectRecord, String> {
    let updated = state
        .db
        .rename_subject(&id, &name, &colour)
        .map_err(String::from)?;
    if let Ok(snap) = state.db.get_timer_state() {
        emit_timer_snapshot(&app, &snap);
    }
    Ok(updated)
}

#[tauri::command]
pub fn delete_subject(state: State<'_, AppState>, id: String) -> Result<(), String> {
    state.db.delete_subject(&id).map_err(String::from)
}

#[tauri::command]
pub fn get_dashboard_summary(state: State<'_, AppState>) -> Result<DashboardSummary, String> {
    state.db.get_dashboard_summary().map_err(String::from)
}

#[tauri::command]
pub fn get_recent_sessions(
    state: State<'_, AppState>,
    limit: Option<i64>,
) -> Result<Vec<SessionRecord>, String> {
    state
        .db
        .get_recent_sessions(limit.unwrap_or(20))
        .map_err(String::from)
}

#[tauri::command]
pub fn get_analytics(
    state: State<'_, AppState>,
    range: Option<String>,
) -> Result<AnalyticsPayload, String> {
    state
        .db
        .get_analytics(range.as_deref().unwrap_or("week"))
        .map_err(String::from)
}

#[tauri::command]
pub fn get_preferences(
    #[cfg_attr(target_os = "windows", allow(unused_variables))] app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Preferences, String> {
    let mut prefs = state.db.get_preferences().map_err(String::from)?;
    #[cfg(target_os = "windows")]
    if let Ok(os_enabled) = crate::startup::is_enabled() {
        prefs.startup_enabled = os_enabled;
    }
    #[cfg(not(target_os = "windows"))]
    if let Ok(os_enabled) = app.autolaunch().is_enabled() {
        prefs.startup_enabled = os_enabled;
    }
    Ok(prefs)
}

#[tauri::command]
pub fn update_preferences(
    #[cfg_attr(target_os = "windows", allow(unused_variables))] app: AppHandle,
    state: State<'_, AppState>,
    patch: PreferencesPatch,
) -> Result<Preferences, String> {
    if let Some(enable) = patch.startup_enabled {
        #[cfg(target_os = "windows")]
        crate::startup::set_enabled(enable)?;

        #[cfg(not(target_os = "windows"))]
        {
            let manager = app.autolaunch();
            let res = if enable {
                manager.enable()
            } else {
                manager.disable()
            };
            if let Err(e) = res {
                return Err(format!("Failed to update startup setting: {e}"));
            }
        }
    }
    state.db.update_preferences(&patch).map_err(String::from)
}

#[tauri::command]
pub fn preview_sound(state: State<'_, AppState>, kind: SoundKind) -> Result<(), String> {
    let prefs = state.db.get_preferences().map_err(String::from)?;
    audio::play_chime_async(kind, prefs.sound_volume);
    Ok(())
}

#[tauri::command]
pub fn get_app_info(app: AppHandle) -> Result<serde_json::Value, String> {
    let version = app.package_info().version.to_string();
    let db_path = app
        .path()
        .app_data_dir()
        .map(|p| p.join("do_focus.db").to_string_lossy().to_string())
        .unwrap_or_default();
    Ok(serde_json::json!({
        "version": version,
        "dbPath": db_path,
        "offlineOnly": true,
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
    }))
}
