use crate::audio;
use crate::db::{now_utc_ms, AdvanceEvents, Database};
use crate::models::{SoundKind, TimerPhase, TimerSnapshot};
use std::sync::{Arc, Condvar, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tauri_plugin_notification::NotificationExt;

const MAX_ACTIVE_WAIT: Duration = Duration::from_secs(15);

/// Battery-conscious, event-driven background scheduler.
/// - While `idle`: parked indefinitely on `Condvar::wait` (zero CPU wakeups).
/// - While `focusing` / `napping`: waits until `min(remaining, 15s)` so OS sleep/wake
///   transitions complete promptly with negligible CPU usage (~4 wakeups/min max).
pub struct TimerScheduler {
    signal: Arc<(Mutex<u64>, Condvar)>,
}

impl TimerScheduler {
    pub fn start(app: AppHandle, db: Arc<Database>) -> Self {
        let signal = Arc::new((Mutex::new(0u64), Condvar::new()));
        let worker_signal = Arc::clone(&signal);

        std::thread::Builder::new()
            .name("do-focus-timer".into())
            .spawn(move || loop {
                let (lock, cvar) = &*worker_signal;
                let observed_gen = {
                    let g = lock.lock().unwrap_or_else(|e| e.into_inner());
                    *g
                };

                let now = now_utc_ms();
                if let Ok(events) = db.advance_timer_at(now) {
                    if events.focus_completed || events.nap_completed || events.snapshot.is_some() {
                        dispatch_events(&app, &db, events);
                    }
                }

                let wait_duration = match db.get_timer_state() {
                    Ok(snap) => match (snap.phase, snap.ends_at_ms) {
                        (TimerPhase::Idle, _) => None,
                        (_, Some(end_ms)) => {
                            let rem_ms = (end_ms - now_utc_ms()).max(50);
                            Some(Duration::from_millis(rem_ms as u64).min(MAX_ACTIVE_WAIT))
                        }
                        (_, None) => None,
                    },
                    Err(_) => Some(Duration::from_secs(5)),
                };

                let guard = lock.lock().unwrap_or_else(|e| e.into_inner());
                if *guard != observed_gen {
                    continue;
                }
                match wait_duration {
                    None => {
                        drop(cvar.wait(guard));
                    }
                    Some(dur) => {
                        drop(cvar.wait_timeout(guard, dur));
                    }
                }
            })
            .expect("Failed to spawn timer scheduler thread");

        Self { signal }
    }

    pub fn notify_state_change(&self) {
        let (lock, cvar) = &*self.signal;
        if let Ok(mut g) = lock.lock() {
            *g = g.wrapping_add(1);
            cvar.notify_all();
        }
    }
}

pub fn emit_timer_snapshot(app: &AppHandle, snapshot: &TimerSnapshot) {
    let _ = app.emit("timer:state-changed", snapshot);
}

pub fn dispatch_events(app: &AppHandle, db: &Database, events: AdvanceEvents) {
    if let Ok(prefs) = db.get_preferences() {
        if events.focus_completed {
            if prefs.sound_enabled {
                audio::play_chime_async(SoundKind::Focus, prefs.sound_volume);
            }
            let subj = events
                .completed_subject_name
                .as_deref()
                .unwrap_or("your subject");
            let body = if events.nap_completed {
                format!("Completed 90 minutes on {subj}. Your mandatory 20-minute rest also elapsed.")
            } else {
                format!("Completed 90 minutes on {subj}. Your mandatory 20-minute nap has started.")
            };
            let _ = app
                .notification()
                .builder()
                .title("DO Focus — Session Completed")
                .body(body)
                .show();
        } else if events.nap_completed {
            if prefs.sound_enabled {
                audio::play_chime_async(SoundKind::Nap, prefs.sound_volume);
            }
            let _ = app
                .notification()
                .builder()
                .title("DO Focus — Rest Complete")
                .body("Your mandatory 20-minute nap is over. You are ready for the next 90-minute focus block.")
                .show();
        }
    }

    if let Some(snap) = events.snapshot {
        emit_timer_snapshot(app, &snap);
    }
}
