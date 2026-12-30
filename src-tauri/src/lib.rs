mod audio;
mod commands;
mod constants;
mod db;
mod error;
mod models;
mod startup;
mod timer;

use commands::AppState;
use db::Database;
use std::sync::Arc;
use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;
use timer::TimerScheduler;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve application data directory");
            let db_path = data_dir.join("do_focus.db");
            let db = Arc::new(Database::open(&db_path).expect("Failed to initialize SQLite database"));
            if let Ok(prefs) = db.get_preferences() {
                startup::ensure_registered(prefs.startup_enabled);
            }
            let scheduler = TimerScheduler::start(app.handle().clone(), Arc::clone(&db));

            app.manage(AppState { db, scheduler });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_timer_state,
            commands::start_focus_session,
            commands::cancel_focus_session,
            commands::dismiss_completion_modal,
            commands::dismiss_nap_notice,
            commands::list_subjects,
            commands::create_subject,
            commands::rename_subject,
            commands::delete_subject,
            commands::get_dashboard_summary,
            commands::get_recent_sessions,
            commands::get_analytics,
            commands::get_preferences,
            commands::update_preferences,
            commands::preview_sound,
            commands::get_app_info,
        ])
        .build(tauri::generate_context!())
        .expect("error while building DO Focus")
        .run(|app, event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = event {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (app, event);
        });
}
