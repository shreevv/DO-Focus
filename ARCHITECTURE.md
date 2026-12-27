# DO Focus — System Architecture

## 1. Architectural Overview

DO Focus is a local-first, offline-only native Windows desktop application built with **Tauri 2**, **React 18 + TypeScript + Tailwind CSS**, and a **Rust backend** embedding **SQLite** (via `rusqlite` with the `bundled` feature).

```text
React UI (WebView2)
  │  invoke() commands & event listeners ("timer:state-changed")
  ▼
Tauri 2 IPC Bridge (minimal capability permissions)
  │
  ▼
Rust Backend
  ├── Timer Engine (strict 90m / 20m UTC deadline state machine)
  ├── Audio Engine (rodio + bundled WAV assets via include_bytes!)
  ├── Notification Bridge (tauri-plugin-notification)
  ├── Windows Integration (autostart, window-state, single-instance)
  └── Database Layer (rusqlite + WAL + versioned migrations)
        │
        ▼
Local SQLite Database (%APPDATA%\com.dofocus.app\do_focus.db)
```

## 2. Non-Negotiable Timer Constants

Production durations are compile-time constants in Rust (`src-tauri/src/constants.rs`) and readonly display constants in TypeScript (`src/lib/constants.ts`):

- `FOCUS_DURATION_SECONDS: i64 = 5400` (exact 90 minutes)
- `NAP_DURATION_SECONDS: i64 = 1200` (exact 20 minutes)

Neither duration exists in the `preferences` table, and no IPC command or UI control can alter them.

### Development Testing Mode (Non-Production Only)
Accelerated timing is strictly gated behind `#[cfg(debug_assertions)]` and requires launching with the environment variable `DO_FOCUS_DEV_SCALE` (e.g., `DO_FOCUS_DEV_SCALE=180` makes 90m = 30s and 20m = 6.7s). Release binaries (`#[cfg(not(debug_assertions))]`) completely strip this code path and hardcode `1x` real wall-clock seconds. No user-facing UI exposes any duration or scale setting in normal operation.

## 3. Strict Timer State Machine

States:
1. `idle` — Ready to start a new 90-minute focus session (subject must be selected).
2. `focusing` — Locked 90-minute session running. Allowed actions: continue (no-op) or cancel (confirmation dialog required).
3. `napping` — Mandatory 20-minute rest running immediately after a completed focus session. No cancel, skip, pause, or extend actions exist.
   - A transient `completionBanner` payload is stored when transitioning from `focusing` → `napping` so the UI displays the polished **Session Completion** screen/overlay before the user continues viewing the active mandatory 20-minute nap countdown (the nap clock itself starts at the exact instant the 90-minute focus ended—never delayed or bypassed).
4. `idle` (with optional `napCompletedAt` notice) — Once the 20-minute nap deadline passes, the nap-complete sound & notification fire and the user may start another 90-minute session.

### Timestamp & Sleep/Wake Reliability
- Every active phase stores UTC Unix epoch milliseconds (`started_at_ms`, `ends_at_ms`) in SQLite (`active_timer` singleton row with `CHECK (id = 1)`).
- Remaining time is always computed strictly from `max(0, ends_at_ms - now_utc_ms)`.
- Minimizing the window, suspending/sleeping Windows, or closing/reopening DO Focus never pauses, resets, or inflates remaining time.
- **Recovery on launch (single `BEGIN IMMEDIATE` transaction):**
  - If `phase == 'focusing'` and `now >= ends_at_ms`:
    - Insert/finalize the session as `status = 'completed'`, `end_time = focus_ends_at_ms`, `actual_duration_seconds = 5400`.
    - Compute `nap_ends_at_ms = focus_ends_at_ms + NAP_DURATION_SECONDS * 1000`.
    - If `now < nap_ends_at_ms`, transition atomically to `phase = 'napping'` (`ends_at_ms = nap_ends_at_ms`) and set `show_completion_modal = 1`.
    - Else transition to `phase = 'idle'`, record `last_completed_session_id` and `nap_completed_while_closed = 1`.
  - If `phase == 'napping'` and `now >= ends_at_ms`:
    - Transition atomically to `phase = 'idle'` and trigger the nap-completion notice.

### Duplicate Prevention
- `active_timer` enforces `id = 1 CHECK (id = 1)`.
- Starting a focus session checks `phase == 'idle'` inside `BEGIN IMMEDIATE`, rejecting concurrent start attempts.
- `sessions.id` is a deterministic UUID v4 generated at session start and updated via `UPDATE ... WHERE id = ? AND status = 'active'` or finalized inside `active_timer` clearing—guaranteeing zero duplicate rows.

## 4. Battery & Performance Design

- **Backend Scheduler:** One dedicated lightweight OS thread parked indefinitely on `Condvar::wait` when `idle` (0 CPU wakeups). While `focusing` or `napping`, it waits via `Condvar::wait_timeout` capped at `min(remaining, 15s)` so OS sleep/wake transitions are detected promptly with near-zero wakeups (~4 wakeups/minute only while a timer is active).
- **Frontend Timer Display:** Subscribes to `timer:state-changed` Tauri events. Runs zero intervals when `idle`. When `focusing` or `napping` AND `!document.hidden`, schedules a single second-aligned `setTimeout` (no drifting `setInterval`, paused immediately on `visibilitychange` when minimized/hidden, re-synced immediately on `focus`/`visibilitychange`).
- **Rendering:** Timer tick updates live inside a narrow context/component boundary so navigation, charts, and history do not re-render every second. Non-home routes (`Subjects`, `Analytics`, `Settings`) are code-split via `React.lazy`.
- **Animations:** Respects `prefers-reduced-motion: reduce`; idle state uses zero looping animations; active ring pulse/transitions pause automatically when `document.hidden`.
- **Offline-Only:** Zero network calls, zero telemetry, zero remote fonts/CDN dependencies, zero remote audio. All fonts (bundled or system Segoe UI Variable / Inter local WOFF2 fallback), icons (`lucide-react`), and WAV chimes are bundled locally.

## 5. SQLite Database Schema

Enabled pragmas on every connection: `PRAGMA foreign_keys = ON;`, `PRAGMA journal_mode = WAL;`, `PRAGMA synchronous = NORMAL;`, `PRAGMA busy_timeout = 5000;`.

### `subjects`
| Column | Type | Constraints |
|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY` (UUID) |
| `name` | `TEXT` | `NOT NULL` (1..60 chars, trimmed, case-insensitive unique among active) |
| `colour` | `TEXT` | `NOT NULL` (validated `#RRGGBB`) |
| `created_at` | `INTEGER` | `NOT NULL` (UTC epoch ms) |
| `is_active` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))` |
| `deleted_at` | `INTEGER` | `NULL` |

### `sessions`
| Column | Type | Constraints |
|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY` (UUID) |
| `subject_id` | `TEXT` | `NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT` |
| `subject_name_snapshot` | `TEXT` | `NOT NULL` |
| `subject_colour_snapshot` | `TEXT` | `NOT NULL` |
| `start_time` | `INTEGER` | `NOT NULL` (UTC epoch ms) |
| `end_time` | `INTEGER` | `NOT NULL` (UTC epoch ms) |
| `actual_duration_seconds` | `INTEGER` | `NOT NULL CHECK (actual_duration_seconds >= 0)` |
| `status` | `TEXT` | `NOT NULL CHECK (status IN ('completed', 'cancelled'))` |
| `created_at` | `INTEGER` | `NOT NULL` (UTC epoch ms) |

Deleting a subject marks `is_active = 0, deleted_at = now`. Historical `sessions` remain completely intact and keep their original `subject_id`, name, and colour snapshots.

### `active_timer` (singleton state persistence)
| Column | Type | Constraints |
|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY CHECK (id = 1)` |
| `phase` | `TEXT` | `NOT NULL CHECK (phase IN ('idle', 'focusing', 'napping'))` |
| `session_id` | `TEXT` | `NULL` |
| `subject_id` | `TEXT` | `NULL REFERENCES subjects(id) ON DELETE RESTRICT` |
| `subject_name_snapshot` | `TEXT` | `NULL` |
| `subject_colour_snapshot` | `TEXT` | `NULL` |
| `started_at_ms` | `INTEGER` | `NULL` |
| `ends_at_ms` | `INTEGER` | `NULL` |
| `show_completion_modal` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `last_completed_session_id` | `TEXT` | `NULL` |
| `nap_completed_notice` | `INTEGER` | `NOT NULL DEFAULT 0` |

### `preferences` (singleton — NO duration columns)
| Column | Type | Constraints |
|---|---|---|
| `id` | `INTEGER` | `PRIMARY KEY CHECK (id = 1)` |
| `startup_enabled` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (startup_enabled IN (0, 1))` |
| `sound_enabled` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1))` |
| `sound_volume` | `REAL` | `NOT NULL DEFAULT 0.75 CHECK (sound_volume >= 0.0 AND sound_volume <= 1.0)` |
| `theme` | `TEXT` | `NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark'))` |
| `daily_goal_sessions` | `INTEGER` | `NOT NULL DEFAULT 2 CHECK (daily_goal_sessions BETWEEN 1 AND 8)` |
| `weekly_goal_sessions` | `INTEGER` | `NOT NULL DEFAULT 10 CHECK (weekly_goal_sessions BETWEEN 1 AND 40)` |

Note: `daily_goal_sessions` / `weekly_goal_sessions` only configure progress bars (optional goal targets) — never focus or nap durations.

## 6. Tauri IPC Commands

- `get_timer_state()` → `TimerSnapshot` (authoritative UTC timestamps, active subject, phase, dev scale indicator if debug build)
- `start_focus_session(subject_id: String)` → `TimerSnapshot`
- `cancel_focus_session()` → `{ timer: TimerSnapshot, cancelledSession: SessionRecord }`
- `dismiss_completion_modal()` → `TimerSnapshot`
- `dismiss_nap_notice()` → `TimerSnapshot`
- `list_subjects(include_stats?: bool)` → `SubjectWithStats[]`
- `create_subject(name: String, colour: String)` → `SubjectRecord`
- `rename_subject(id: String, name: String, colour: String)` → `SubjectRecord`
- `delete_subject(id: String)` → `()` (soft-delete; blocks if currently active focusing subject)
- `get_dashboard_summary()` → `DashboardSummary`
- `get_recent_sessions(limit: i64)` → `SessionRecord[]`
- `get_analytics(range: 'week' | 'month' | 'all')` → `AnalyticsPayload` (strictly separates completed vs cancelled metrics)
- `get_preferences()` → `Preferences`
- `update_preferences(patch)` → `Preferences` (also syncs OS autostart plugin on `startup_enabled` changes)
- `preview_sound(kind: 'focus' | 'nap')` → `()` (plays bundled local WAV via `rodio` at configured volume)

## 7. Security & Permissions

- Minimal Tauri 2 capabilities (`capabilities/default.json`): only `core:default`, `notification:default`, `autostart:allow-enable`, `autostart:allow-disable`, `autostart:allow-is-enabled`, `window-state:default`.
- No arbitrary filesystem scope (`fs` plugin not exposed to frontend).
- No shell execution exposed to frontend.
- No HTTP/network plugin exposed to frontend.
- Strict CSP in `tauri.conf.json`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' ipc: http://ipc.localhost;`.
- All SQLite queries use parameterized statements (`params![]`).
- Input validation in Rust for subject names, hex colors (`#RRGGBB`), volume range (`0.0..=1.0`), and session state transitions.

## 8. Audio Assets

Two distinct, warm, minimal harmonic chime WAV files (44.1 kHz, 16-bit PCM mono, synthesized cleanly via Python script and stored locally under `src-tauri/assets/audio/`):
1. `focus-complete.wav` — Calm descending/resolving three-tone resonant bell (~2.4s) signaling 90m focus completion.
2. `nap-complete.wav` — Gentle ascending warm double-chime (~2.0s) signaling the end of the mandatory 20m rest.

Bundled directly into the Rust binary via `include_bytes!` and played asynchronously with `rodio` so playback works reliably even when the window is minimized.
