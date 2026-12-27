/// Non-negotiable production protocol constants.
/// These values are NEVER stored in the database or editable by the user.
pub const FOCUS_DURATION_SECONDS: i64 = 90 * 60; // 5400 seconds — exact 90 minutes
pub const NAP_DURATION_SECONDS: i64 = 20 * 60;   // 1200 seconds — exact 20 minutes

pub const MIN_SUBJECT_NAME_LEN: usize = 1;
pub const MAX_SUBJECT_NAME_LEN: usize = 60;

/// Returns the wall-clock duration in milliseconds for a 90-minute focus session.
/// In release builds, this is strictly `FOCUS_DURATION_SECONDS * 1000`.
/// In debug builds ONLY, setting `DO_FOCUS_DEV_SCALE` (e.g. `180` -> 30s) accelerates testing.
pub fn focus_wall_duration_ms() -> i64 {
    let scale = dev_timer_scale();
    ((FOCUS_DURATION_SECONDS * 1000) / scale).max(1_000)
}

/// Returns the wall-clock duration in milliseconds for a 20-minute mandatory nap.
/// In release builds, this is strictly `NAP_DURATION_SECONDS * 1000`.
pub fn nap_wall_duration_ms() -> i64 {
    let scale = dev_timer_scale();
    ((NAP_DURATION_SECONDS * 1000) / scale).max(1_000)
}

/// Returns the dev timer scale factor. Always `1` in release builds.
#[cfg(debug_assertions)]
pub fn dev_timer_scale() -> i64 {
    std::env::var("DO_FOCUS_DEV_SCALE")
        .ok()
        .and_then(|v| v.trim().parse::<i64>().ok())
        .filter(|&s| s >= 1 && s <= 3600)
        .unwrap_or(1)
}

#[cfg(not(debug_assertions))]
#[inline]
pub fn dev_timer_scale() -> i64 {
    1
}

/// Returns whether accelerated dev testing mode is active (always false in release).
pub fn is_dev_scale_active() -> bool {
    cfg!(debug_assertions) && dev_timer_scale() > 1
}

/// Computes elapsed real-protocol seconds given wall-clock start and end timestamps.
pub fn elapsed_protocol_seconds(started_at_ms: i64, now_ms: i64, max_seconds: i64) -> i64 {
    let wall_elapsed_ms = (now_ms - started_at_ms).max(0);
    let scaled_ms = wall_elapsed_ms.saturating_mul(dev_timer_scale());
    (scaled_ms / 1000).clamp(0, max_seconds)
}
