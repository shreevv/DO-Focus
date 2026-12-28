use crate::constants::{
    elapsed_protocol_seconds, focus_wall_duration_ms, is_dev_scale_active, nap_wall_duration_ms,
    dev_timer_scale, FOCUS_DURATION_SECONDS, MAX_SUBJECT_NAME_LEN, MIN_SUBJECT_NAME_LEN,
    NAP_DURATION_SECONDS,
};
use crate::error::{AppError, AppResult};
use crate::models::{
    AnalyticsPayload, CancelSessionResult, DailyPoint, DashboardSummary, HeatmapCell,
    Preferences, PreferencesPatch, SessionRecord, SubjectBreakdownItem, SubjectRecord,
    SubjectWithStats, TimerPhase, TimerSnapshot, WeeklyComparisonPoint,
};
use chrono::{DateTime, Datelike, Duration, Local, NaiveDate, TimeZone, Utc};
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

pub struct Database {
    conn: Mutex<Connection>,
}

/// Events emitted by atomic timer recovery/advance checks so the scheduler can play chimes/notifications.
#[derive(Debug, Default)]
pub struct AdvanceEvents {
    pub focus_completed: bool,
    pub nap_completed: bool,
    pub completed_subject_name: Option<String>,
    pub snapshot: Option<TimerSnapshot>,
}

pub fn now_utc_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn utc_ms_to_local_date(ms: i64) -> NaiveDate {
    let dt: DateTime<Utc> = Utc
        .timestamp_millis_opt(ms)
        .single()
        .unwrap_or_else(Utc::now);
    dt.with_timezone(&Local).date_naive()
}

fn local_today() -> NaiveDate {
    Local::now().date_naive()
}

fn validate_subject_name(raw: &str) -> AppResult<String> {
    let trimmed = raw.trim();
    let len = trimmed.chars().count();
    if len < MIN_SUBJECT_NAME_LEN || len > MAX_SUBJECT_NAME_LEN {
        return Err(AppError::Validation(format!(
            "Subject name must be between {MIN_SUBJECT_NAME_LEN} and {MAX_SUBJECT_NAME_LEN} characters."
        )));
    }
    Ok(trimmed.to_string())
}

fn validate_colour(raw: &str) -> AppResult<String> {
    let trimmed = raw.trim().to_uppercase();
    let valid = trimmed.len() == 7
        && trimmed.starts_with('#')
        && trimmed.chars().skip(1).all(|c| c.is_ascii_hexdigit());
    if !valid {
        return Err(AppError::Validation(
            "Colour must be a valid hex code like #6B9AC4.".into(),
        ));
    }
    Ok(trimmed)
}

fn compute_streaks(completed_dates: &HashSet<NaiveDate>, today: NaiveDate) -> (i64, i64) {
    if completed_dates.is_empty() {
        return (0, 0);
    }

    // Current streak remains alive if the user completed a session today OR yesterday.
    let mut current = 0i64;
    let anchor = if completed_dates.contains(&today) {
        Some(today)
    } else if completed_dates.contains(&(today - Duration::days(1))) {
        Some(today - Duration::days(1))
    } else {
        None
    };

    if let Some(mut day) = anchor {
        while completed_dates.contains(&day) {
            current += 1;
            day -= Duration::days(1);
        }
    }

    // Longest streak across all historical completed dates.
    let mut sorted: Vec<NaiveDate> = completed_dates.iter().copied().collect();
    sorted.sort();
    let mut longest = 0i64;
    let mut run = 0i64;
    let mut prev: Option<NaiveDate> = None;
    for d in sorted {
        if let Some(p) = prev {
            if d == p + Duration::days(1) {
                run += 1;
            } else {
                run = 1;
            }
        } else {
            run = 1;
        }
        if run > longest {
            longest = run;
        }
        prev = Some(d);
    }

    (current, longest)
}

impl Database {
    pub fn open(path: &Path) -> AppResult<Self> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| AppError::System(format!("Failed to create app data dir: {e}")))?;
        }
        let conn = Connection::open(path)?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_and_migrate()?;
        Ok(db)
    }

    #[cfg(test)]
    pub fn open_in_memory() -> AppResult<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_and_migrate()?;
        Ok(db)
    }

    fn init_and_migrate(&self) -> AppResult<()> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        conn.execute_batch(
            "
            PRAGMA foreign_keys = ON;
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA busy_timeout = 5000;
            PRAGMA temp_store = MEMORY;
            PRAGMA cache_size = -2000;
            ",
        )?;

        let version: i64 = conn.query_row("PRAGMA user_version;", [], |row| row.get(0))?;
        if version < 1 {
            conn.execute_batch(
                "
                BEGIN;

                CREATE TABLE IF NOT EXISTS subjects (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    colour TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
                    deleted_at INTEGER
                );

                CREATE UNIQUE INDEX IF NOT EXISTS idx_subjects_active_name
                    ON subjects (LOWER(name))
                    WHERE is_active = 1;

                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY,
                    subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
                    subject_name_snapshot TEXT NOT NULL,
                    subject_colour_snapshot TEXT NOT NULL,
                    start_time INTEGER NOT NULL,
                    end_time INTEGER NOT NULL,
                    actual_duration_seconds INTEGER NOT NULL CHECK (actual_duration_seconds >= 0),
                    status TEXT NOT NULL CHECK (status IN ('completed', 'cancelled')),
                    created_at INTEGER NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_sessions_start_time ON sessions (start_time DESC);
                CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions (status);
                CREATE INDEX IF NOT EXISTS idx_sessions_subject_id ON sessions (subject_id);

                CREATE TABLE IF NOT EXISTS active_timer (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    phase TEXT NOT NULL CHECK (phase IN ('idle', 'focusing', 'napping')),
                    session_id TEXT,
                    subject_id TEXT REFERENCES subjects(id) ON DELETE RESTRICT,
                    subject_name_snapshot TEXT,
                    subject_colour_snapshot TEXT,
                    started_at_ms INTEGER,
                    ends_at_ms INTEGER,
                    show_completion_modal INTEGER NOT NULL DEFAULT 0 CHECK (show_completion_modal IN (0, 1)),
                    last_completed_session_id TEXT,
                    nap_completed_notice INTEGER NOT NULL DEFAULT 0 CHECK (nap_completed_notice IN (0, 1))
                );

                INSERT OR IGNORE INTO active_timer (id, phase) VALUES (1, 'idle');

                CREATE TABLE IF NOT EXISTS preferences (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    startup_enabled INTEGER NOT NULL DEFAULT 0 CHECK (startup_enabled IN (0, 1)),
                    sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
                    sound_volume REAL NOT NULL DEFAULT 0.75 CHECK (sound_volume >= 0.0 AND sound_volume <= 1.0),
                    theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark')),
                    daily_goal_sessions INTEGER NOT NULL DEFAULT 2 CHECK (daily_goal_sessions BETWEEN 1 AND 8),
                    weekly_goal_sessions INTEGER NOT NULL DEFAULT 10 CHECK (weekly_goal_sessions BETWEEN 1 AND 40)
                );

                INSERT OR IGNORE INTO preferences (id) VALUES (1);

                PRAGMA user_version = 1;
                COMMIT;
                ",
            )?;

            // Seed starter subjects on brand-new database only (zero fake session history).
            let count: i64 = conn.query_row("SELECT COUNT(*) FROM subjects;", [], |r| r.get(0))?;
            if count == 0 {
                let now = now_utc_ms();
                let defaults = [
                    ("Systems Architecture", "#6B9AC4"),
                    ("Rust Engineering", "#C48B6B"),
                    ("Mathematics", "#8B95C9"),
                    ("Deep Reading", "#73A580"),
                ];
                for (name, colour) in defaults {
                    conn.execute(
                        "INSERT INTO subjects (id, name, colour, created_at, is_active) VALUES (?1, ?2, ?3, ?4, 1)",
                        params![Uuid::new_v4().to_string(), name, colour, now],
                    )?;
                }
            }
        }
        Ok(())
    }

    fn read_session_by_id(conn: &Connection, id: &str) -> AppResult<Option<SessionRecord>> {
        conn.query_row(
            "SELECT id, subject_id, subject_name_snapshot, subject_colour_snapshot, start_time, end_time, actual_duration_seconds, status, created_at
             FROM sessions WHERE id = ?1",
            params![id],
            |row| {
                Ok(SessionRecord {
                    id: row.get(0)?,
                    subject_id: row.get(1)?,
                    subject_name: row.get(2)?,
                    subject_colour: row.get(3)?,
                    start_time: row.get(4)?,
                    end_time: row.get(5)?,
                    actual_duration_seconds: row.get(6)?,
                    status: row.get(7)?,
                    created_at: row.get(8)?,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    }

    fn build_timer_snapshot(conn: &Connection, now_ms: i64) -> AppResult<TimerSnapshot> {
        let row: (
            String,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<i64>,
            Option<i64>,
            i64,
            Option<String>,
            i64,
        ) = conn.query_row(
            "SELECT phase, session_id, subject_id, subject_name_snapshot, subject_colour_snapshot,
                    started_at_ms, ends_at_ms, show_completion_modal, last_completed_session_id, nap_completed_notice
             FROM active_timer WHERE id = 1",
            [],
            |r| {
                Ok((
                    r.get(0)?,
                    r.get(1)?,
                    r.get(2)?,
                    r.get(3)?,
                    r.get(4)?,
                    r.get(5)?,
                    r.get(6)?,
                    r.get(7)?,
                    r.get(8)?,
                    r.get(9)?,
                ))
            },
        )?;

        let last_completed = match row.8.as_deref() {
            Some(id) => Self::read_session_by_id(conn, id)?,
            None => None,
        };

        Ok(TimerSnapshot {
            phase: TimerPhase::from_db(&row.0),
            session_id: row.1,
            subject_id: row.2,
            subject_name: row.3,
            subject_colour: row.4,
            started_at_ms: row.5,
            ends_at_ms: row.6,
            server_now_ms: now_ms,
            focus_duration_seconds: FOCUS_DURATION_SECONDS,
            nap_duration_seconds: NAP_DURATION_SECONDS,
            focus_wall_duration_ms: focus_wall_duration_ms(),
            nap_wall_duration_ms: nap_wall_duration_ms(),
            dev_scale_active: is_dev_scale_active(),
            show_completion_modal: row.7 == 1,
            last_completed_session: last_completed,
            nap_completed_notice: row.9 == 1,
        })
    }

    /// Advances the timer state machine strictly based on `now_ms` UTC epoch timestamps.
    /// Safe and idempotent across restarts, sleep/wake cycles, and concurrent calls.
    pub fn advance_timer_at(&self, now_ms: i64) -> AppResult<AdvanceEvents> {
        let mut conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let mut events = AdvanceEvents::default();

        let (
            phase_str,
            session_id,
            subject_id,
            subject_name,
            subject_colour,
            started_at_ms,
            ends_at_ms,
        ): (
            String,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<i64>,
            Option<i64>,
        ) = tx.query_row(
            "SELECT phase, session_id, subject_id, subject_name_snapshot, subject_colour_snapshot, started_at_ms, ends_at_ms
             FROM active_timer WHERE id = 1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?, r.get(6)?)),
        )?;

        let phase = TimerPhase::from_db(&phase_str);
        match phase {
            TimerPhase::Focusing => {
                if let (Some(sess_id), Some(subj_id), Some(subj_name), Some(subj_col), Some(start_ms), Some(end_ms)) =
                    (session_id, subject_id, subject_name, subject_colour, started_at_ms, ends_at_ms)
                {
                    if now_ms >= end_ms {
                        // Record completed 90-minute session idempotently (exactly 5400s).
                        tx.execute(
                            "INSERT OR IGNORE INTO sessions
                             (id, subject_id, subject_name_snapshot, subject_colour_snapshot, start_time, end_time, actual_duration_seconds, status, created_at)
                             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'completed', ?8)",
                            params![
                                sess_id,
                                subj_id,
                                subj_name,
                                subj_col,
                                start_ms,
                                end_ms,
                                FOCUS_DURATION_SECONDS,
                                now_ms
                            ],
                        )?;

                        let nap_start_ms = end_ms;
                        let nap_end_ms = nap_start_ms + nap_wall_duration_ms();
                        events.focus_completed = true;
                        events.completed_subject_name = Some(subj_name.clone());

                        if now_ms < nap_end_ms {
                            // Transition immediately into the mandatory 20-minute nap.
                            tx.execute(
                                "UPDATE active_timer SET
                                    phase = 'napping',
                                    session_id = ?1,
                                    subject_id = ?2,
                                    subject_name_snapshot = ?3,
                                    subject_colour_snapshot = ?4,
                                    started_at_ms = ?5,
                                    ends_at_ms = ?6,
                                    show_completion_modal = 1,
                                    last_completed_session_id = ?1,
                                    nap_completed_notice = 0
                                 WHERE id = 1",
                                params![sess_id, subj_id, subj_name, subj_col, nap_start_ms, nap_end_ms],
                            )?;
                        } else {
                            // App was closed longer than focus + nap combined.
                            events.nap_completed = true;
                            tx.execute(
                                "UPDATE active_timer SET
                                    phase = 'idle',
                                    session_id = NULL,
                                    subject_id = NULL,
                                    subject_name_snapshot = NULL,
                                    subject_colour_snapshot = NULL,
                                    started_at_ms = NULL,
                                    ends_at_ms = NULL,
                                    show_completion_modal = 1,
                                    last_completed_session_id = ?1,
                                    nap_completed_notice = 1
                                 WHERE id = 1",
                                params![sess_id],
                            )?;
                        }
                        events.snapshot = Some(Self::build_timer_snapshot(&tx, now_ms)?);
                    }
                } else {
                    // Recover corrupt partial row back to idle safely.
                    tx.execute(
                        "UPDATE active_timer SET phase = 'idle', session_id = NULL, subject_id = NULL,
                         subject_name_snapshot = NULL, subject_colour_snapshot = NULL, started_at_ms = NULL, ends_at_ms = NULL
                         WHERE id = 1",
                        [],
                    )?;
                    events.snapshot = Some(Self::build_timer_snapshot(&tx, now_ms)?);
                }
            }
            TimerPhase::Napping => {
                if let Some(end_ms) = ends_at_ms {
                    if now_ms >= end_ms {
                        events.nap_completed = true;
                        tx.execute(
                            "UPDATE active_timer SET
                                phase = 'idle',
                                session_id = NULL,
                                subject_id = NULL,
                                subject_name_snapshot = NULL,
                                subject_colour_snapshot = NULL,
                                started_at_ms = NULL,
                                ends_at_ms = NULL,
                                nap_completed_notice = 1
                             WHERE id = 1",
                            [],
                        )?;
                        events.snapshot = Some(Self::build_timer_snapshot(&tx, now_ms)?);
                    }
                } else {
                    tx.execute(
                        "UPDATE active_timer SET phase = 'idle', session_id = NULL, subject_id = NULL,
                         subject_name_snapshot = NULL, subject_colour_snapshot = NULL, started_at_ms = NULL, ends_at_ms = NULL
                         WHERE id = 1",
                        [],
                    )?;
                    events.snapshot = Some(Self::build_timer_snapshot(&tx, now_ms)?);
                }
            }
            TimerPhase::Idle => {}
        }

        tx.commit()?;
        Ok(events)
    }

    pub fn get_timer_state(&self) -> AppResult<TimerSnapshot> {
        let now = now_utc_ms();
        let _ = self.advance_timer_at(now)?;
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        Self::build_timer_snapshot(&conn, now)
    }

    pub fn start_focus_session_at(&self, subject_id: &str, now_ms: i64) -> AppResult<TimerSnapshot> {
        // Ensure any overdue state is finalized before attempting to start.
        let _ = self.advance_timer_at(now_ms)?;

        let mut conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

        let current_phase: String =
            tx.query_row("SELECT phase FROM active_timer WHERE id = 1", [], |r| r.get(0))?;
        match TimerPhase::from_db(&current_phase) {
            TimerPhase::Focusing => {
                return Err(AppError::InvalidState(
                    "A 90-minute focus session is already in progress.".into(),
                ));
            }
            TimerPhase::Napping => {
                return Err(AppError::InvalidState(
                    "Mandatory 20-minute rest must complete before starting another focus session."
                        .into(),
                ));
            }
            TimerPhase::Idle => {}
        }

        let subject: Option<(String, String, i64)> = tx
            .query_row(
                "SELECT name, colour, is_active FROM subjects WHERE id = ?1",
                params![subject_id],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .optional()?;

        let (name, colour, is_active) =
            subject.ok_or_else(|| AppError::NotFound("Selected subject was not found.".into()))?;
        if is_active != 1 {
            return Err(AppError::Validation(
                "Cannot start a session with an archived subject.".into(),
            ));
        }

        let session_id = Uuid::new_v4().to_string();
        let ends_at_ms = now_ms + focus_wall_duration_ms();

        tx.execute(
            "UPDATE active_timer SET
                phase = 'focusing',
                session_id = ?1,
                subject_id = ?2,
                subject_name_snapshot = ?3,
                subject_colour_snapshot = ?4,
                started_at_ms = ?5,
                ends_at_ms = ?6,
                show_completion_modal = 0,
                nap_completed_notice = 0
             WHERE id = 1",
            params![session_id, subject_id, name, colour, now_ms, ends_at_ms],
        )?;

        let snap = Self::build_timer_snapshot(&tx, now_ms)?;
        tx.commit()?;
        Ok(snap)
    }

    pub fn cancel_focus_session_at(&self, now_ms: i64) -> AppResult<CancelSessionResult> {
        // If focus already crossed its deadline, finalize completion instead of cancelling!
        let adv = self.advance_timer_at(now_ms)?;
        if adv.focus_completed {
            return Err(AppError::InvalidState(
                "Focus session already reached 90 minutes and is completed.".into(),
            ));
        }

        let mut conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

        let row: (
            String,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<String>,
            Option<i64>,
        ) = tx.query_row(
            "SELECT phase, session_id, subject_id, subject_name_snapshot, subject_colour_snapshot, started_at_ms
             FROM active_timer WHERE id = 1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?)),
        )?;

        match TimerPhase::from_db(&row.0) {
            TimerPhase::Focusing => {}
            TimerPhase::Napping => {
                return Err(AppError::InvalidState(
                    "The mandatory 20-minute nap cannot be cancelled or skipped.".into(),
                ));
            }
            TimerPhase::Idle => {
                return Err(AppError::InvalidState(
                    "No active focus session to cancel.".into(),
                ));
            }
        }

        let (Some(sess_id), Some(subj_id), Some(subj_name), Some(subj_col), Some(start_ms)) =
            (row.1, row.2, row.3, row.4, row.5)
        else {
            return Err(AppError::InvalidState(
                "Active focus session state is incomplete.".into(),
            ));
        };

        let elapsed_secs =
            elapsed_protocol_seconds(start_ms, now_ms, FOCUS_DURATION_SECONDS - 1);

        tx.execute(
            "INSERT OR IGNORE INTO sessions
             (id, subject_id, subject_name_snapshot, subject_colour_snapshot, start_time, end_time, actual_duration_seconds, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'cancelled', ?8)",
            params![
                sess_id,
                subj_id,
                subj_name,
                subj_col,
                start_ms,
                now_ms.max(start_ms),
                elapsed_secs,
                now_ms
            ],
        )?;

        tx.execute(
            "UPDATE active_timer SET
                phase = 'idle',
                session_id = NULL,
                subject_id = NULL,
                subject_name_snapshot = NULL,
                subject_colour_snapshot = NULL,
                started_at_ms = NULL,
                ends_at_ms = NULL,
                show_completion_modal = 0
             WHERE id = 1",
            [],
        )?;

        let cancelled = SessionRecord {
            id: sess_id,
            subject_id: subj_id,
            subject_name: subj_name,
            subject_colour: subj_col,
            start_time: start_ms,
            end_time: now_ms.max(start_ms),
            actual_duration_seconds: elapsed_secs,
            status: "cancelled".into(),
            created_at: now_ms,
        };

        let timer = Self::build_timer_snapshot(&tx, now_ms)?;
        tx.commit()?;
        Ok(CancelSessionResult {
            timer,
            cancelled_session: cancelled,
        })
    }

    pub fn dismiss_completion_modal(&self) -> AppResult<TimerSnapshot> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        conn.execute("UPDATE active_timer SET show_completion_modal = 0 WHERE id = 1", [])?;
        Self::build_timer_snapshot(&conn, now_utc_ms())
    }

    pub fn dismiss_nap_notice(&self) -> AppResult<TimerSnapshot> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        conn.execute("UPDATE active_timer SET nap_completed_notice = 0 WHERE id = 1", [])?;
        Self::build_timer_snapshot(&conn, now_utc_ms())
    }

    // ---------------- Subjects ----------------

    pub fn create_subject(&self, raw_name: &str, raw_colour: &str) -> AppResult<SubjectRecord> {
        let name = validate_subject_name(raw_name)?;
        let colour = validate_colour(raw_colour)?;
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;

        let dup: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM subjects WHERE is_active = 1 AND LOWER(name) = LOWER(?1))",
            params![name],
            |r| r.get(0),
        )?;
        if dup {
            return Err(AppError::Validation(format!(
                "A subject named \"{name}\" already exists."
            )));
        }

        let id = Uuid::new_v4().to_string();
        let now = now_utc_ms();
        conn.execute(
            "INSERT INTO subjects (id, name, colour, created_at, is_active) VALUES (?1, ?2, ?3, ?4, 1)",
            params![id, name, colour, now],
        )?;
        Ok(SubjectRecord {
            id,
            name,
            colour,
            created_at: now,
            is_active: true,
            deleted_at: None,
        })
    }

    pub fn rename_subject(&self, id: &str, raw_name: &str, raw_colour: &str) -> AppResult<SubjectRecord> {
        let name = validate_subject_name(raw_name)?;
        let colour = validate_colour(raw_colour)?;
        let mut conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

        let existing: Option<(i64, i64)> = tx
            .query_row(
                "SELECT created_at, is_active FROM subjects WHERE id = ?1",
                params![id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()?;
        let (created_at, is_active) =
            existing.ok_or_else(|| AppError::NotFound("Subject not found.".into()))?;
        if is_active != 1 {
            return Err(AppError::Validation(
                "Archived subjects cannot be modified.".into(),
            ));
        }

        let dup: bool = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM subjects WHERE is_active = 1 AND LOWER(name) = LOWER(?1) AND id != ?2)",
            params![name, id],
            |r| r.get(0),
        )?;
        if dup {
            return Err(AppError::Validation(format!(
                "Another subject named \"{name}\" already exists."
            )));
        }

        tx.execute(
            "UPDATE subjects SET name = ?1, colour = ?2 WHERE id = ?3",
            params![name, colour, id],
        )?;
        // Keep active_timer display name/colour consistent if user renames during an active session.
        tx.execute(
            "UPDATE active_timer SET subject_name_snapshot = ?1, subject_colour_snapshot = ?2
             WHERE id = 1 AND subject_id = ?3",
            params![name, colour, id],
        )?;
        tx.commit()?;

        Ok(SubjectRecord {
            id: id.to_string(),
            name,
            colour,
            created_at,
            is_active: true,
            deleted_at: None,
        })
    }

    /// Soft-deletes a subject so ALL historical session records remain completely preserved.
    pub fn delete_subject(&self, id: &str) -> AppResult<()> {
        let mut conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

        let active_match: bool = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM active_timer WHERE id = 1 AND phase = 'focusing' AND subject_id = ?1)",
            params![id],
            |r| r.get(0),
        )?;
        if active_match {
            return Err(AppError::InvalidState(
                "Cannot delete the subject of an active focus session.".into(),
            ));
        }

        let changed = tx.execute(
            "UPDATE subjects SET is_active = 0, deleted_at = ?1 WHERE id = ?2 AND is_active = 1",
            params![now_utc_ms(), id],
        )?;
        if changed == 0 {
            return Err(AppError::NotFound("Subject not found or already archived.".into()));
        }
        tx.commit()?;
        Ok(())
    }

    pub fn list_subjects(&self, include_archived: bool) -> AppResult<Vec<SubjectWithStats>> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let today = local_today();
        let week_start = today - Duration::days(today.weekday().num_days_from_monday() as i64);

        let sql = if include_archived {
            "SELECT id, name, colour, created_at, is_active, deleted_at FROM subjects ORDER BY is_active DESC, LOWER(name) ASC"
        } else {
            "SELECT id, name, colour, created_at, is_active, deleted_at FROM subjects WHERE is_active = 1 ORDER BY LOWER(name) ASC"
        };

        let mut stmt = conn.prepare(sql)?;
        let rows = stmt
            .query_map([], |r| {
                Ok(SubjectRecord {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    colour: r.get(2)?,
                    created_at: r.get(3)?,
                    is_active: r.get::<_, i64>(4)? == 1,
                    deleted_at: r.get(5)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;

        let mut s_stmt = conn.prepare(
            "SELECT subject_id, start_time, actual_duration_seconds, status FROM sessions",
        )?;
        let mut stats: HashMap<String, (i64, i64, i64, i64, i64)> = HashMap::new();
        let s_rows = s_stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, i64>(1)?,
                r.get::<_, i64>(2)?,
                r.get::<_, String>(3)?,
            ))
        })?;
        for item in s_rows {
            let (subj_id, start_ms, dur, status) = item?;
            let entry = stats.entry(subj_id).or_insert((0, 0, 0, 0, 0));
            if status == "completed" {
                let d = utc_ms_to_local_date(start_ms);
                entry.0 += 1;
                entry.1 += FOCUS_DURATION_SECONDS;
                if d == today {
                    entry.2 += FOCUS_DURATION_SECONDS;
                }
                if d >= week_start && d <= today {
                    entry.3 += FOCUS_DURATION_SECONDS;
                }
            } else {
                let _ = dur;
                entry.4 += 1;
            }
        }

        Ok(rows
            .into_iter()
            .map(|s| {
                let (cs, csec, tsec, wsec, canc) = stats.get(&s.id).copied().unwrap_or((0, 0, 0, 0, 0));
                SubjectWithStats {
                    id: s.id,
                    name: s.name,
                    colour: s.colour,
                    created_at: s.created_at,
                    is_active: s.is_active,
                    deleted_at: s.deleted_at,
                    completed_sessions: cs,
                    completed_seconds: csec,
                    today_seconds: tsec,
                    week_seconds: wsec,
                    cancelled_sessions: canc,
                }
            })
            .collect())
    }

    // ---------------- Preferences ----------------

    pub fn get_preferences(&self) -> AppResult<Preferences> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        conn.query_row(
            "SELECT startup_enabled, sound_enabled, sound_volume, theme, daily_goal_sessions, weekly_goal_sessions
             FROM preferences WHERE id = 1",
            [],
            |r| {
                Ok(Preferences {
                    startup_enabled: r.get::<_, i64>(0)? == 1,
                    sound_enabled: r.get::<_, i64>(1)? == 1,
                    sound_volume: r.get(2)?,
                    theme: r.get(3)?,
                    daily_goal_sessions: r.get(4)?,
                    weekly_goal_sessions: r.get(5)?,
                })
            },
        )
        .map_err(Into::into)
    }

    pub fn update_preferences(&self, patch: &PreferencesPatch) -> AppResult<Preferences> {
        let current = self.get_preferences()?;
        let startup_enabled = patch.startup_enabled.unwrap_or(current.startup_enabled);
        let sound_enabled = patch.sound_enabled.unwrap_or(current.sound_enabled);
        let sound_volume = patch.sound_volume.unwrap_or(current.sound_volume);
        if !(0.0..=1.0).contains(&sound_volume) || sound_volume.is_nan() {
            return Err(AppError::Validation(
                "Sound volume must be between 0.0 and 1.0.".into(),
            ));
        }
        let daily_goal = patch.daily_goal_sessions.unwrap_or(current.daily_goal_sessions);
        if !(1..=8).contains(&daily_goal) {
            return Err(AppError::Validation(
                "Daily target must be between 1 and 8 sessions.".into(),
            ));
        }
        let weekly_goal = patch.weekly_goal_sessions.unwrap_or(current.weekly_goal_sessions);
        if !(1..=40).contains(&weekly_goal) {
            return Err(AppError::Validation(
                "Weekly target must be between 1 and 40 sessions.".into(),
            ));
        }

        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        conn.execute(
            "UPDATE preferences SET startup_enabled = ?1, sound_enabled = ?2, sound_volume = ?3, daily_goal_sessions = ?4, weekly_goal_sessions = ?5 WHERE id = 1",
            params![
                if startup_enabled { 1 } else { 0 },
                if sound_enabled { 1 } else { 0 },
                sound_volume,
                daily_goal,
                weekly_goal
            ],
        )?;
        Ok(Preferences {
            startup_enabled,
            sound_enabled,
            sound_volume,
            theme: "dark".into(),
            daily_goal_sessions: daily_goal,
            weekly_goal_sessions: weekly_goal,
        })
    }

    // ---------------- Sessions & Analytics ----------------

    pub fn get_recent_sessions(&self, limit: i64) -> AppResult<Vec<SessionRecord>> {
        let clamped = limit.clamp(1, 200);
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let mut stmt = conn.prepare(
            "SELECT id, subject_id, subject_name_snapshot, subject_colour_snapshot, start_time, end_time, actual_duration_seconds, status, created_at
             FROM sessions ORDER BY start_time DESC LIMIT ?1",
        )?;
        let rows = stmt
            .query_map(params![clamped], |r| {
                Ok(SessionRecord {
                    id: r.get(0)?,
                    subject_id: r.get(1)?,
                    subject_name: r.get(2)?,
                    subject_colour: r.get(3)?,
                    start_time: r.get(4)?,
                    end_time: r.get(5)?,
                    actual_duration_seconds: r.get(6)?,
                    status: r.get(7)?,
                    created_at: r.get(8)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        Ok(rows)
    }

    pub fn get_dashboard_summary(&self) -> AppResult<DashboardSummary> {
        let prefs = self.get_preferences()?;
        let recent_sessions = self.get_recent_sessions(6)?;
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;

        let today = local_today();
        let week_start = today - Duration::days(today.weekday().num_days_from_monday() as i64);

        let mut stmt = conn.prepare(
            "SELECT s.subject_id, s.subject_name_snapshot, s.subject_colour_snapshot, s.start_time, COALESCE(sub.is_active, 0)
             FROM sessions s
             LEFT JOIN subjects sub ON sub.id = s.subject_id
             WHERE s.status = 'completed'",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i64>(3)?,
                r.get::<_, i64>(4)? == 1,
            ))
        })?;

        let mut today_sessions = 0i64;
        let mut weekly_sessions = 0i64;
        let mut total_sessions = 0i64;
        let mut completed_dates = HashSet::new();
        let mut weekly_by_subject: HashMap<String, (String, String, bool, i64)> = HashMap::new();

        for row in rows {
            let (subj_id, name, colour, start_ms, is_active) = row?;
            let d = utc_ms_to_local_date(start_ms);
            total_sessions += 1;
            completed_dates.insert(d);
            if d == today {
                today_sessions += 1;
            }
            if d >= week_start && d <= today {
                weekly_sessions += 1;
                let entry = weekly_by_subject
                    .entry(subj_id)
                    .or_insert((name, colour, is_active, 0));
                entry.3 += 1;
            }
        }

        let (current_streak, longest_streak) = compute_streaks(&completed_dates, today);
        let weekly_total_sec = weekly_sessions * FOCUS_DURATION_SECONDS;

        let mut breakdown: Vec<SubjectBreakdownItem> = weekly_by_subject
            .into_iter()
            .map(|(subject_id, (name, colour, is_active, count))| {
                let completed_seconds = count * FOCUS_DURATION_SECONDS;
                let pct = if weekly_total_sec > 0 {
                    (completed_seconds as f64 / weekly_total_sec as f64) * 100.0
                } else {
                    0.0
                };
                SubjectBreakdownItem {
                    subject_id,
                    name,
                    colour,
                    is_active,
                    completed_sessions: count,
                    completed_seconds,
                    percentage: (pct * 10.0).round() / 10.0,
                }
            })
            .collect();
        breakdown.sort_by(|a, b| b.completed_seconds.cmp(&a.completed_seconds));

        Ok(DashboardSummary {
            today_completed_seconds: today_sessions * FOCUS_DURATION_SECONDS,
            today_completed_sessions: today_sessions,
            weekly_completed_seconds: weekly_total_sec,
            weekly_completed_sessions: weekly_sessions,
            total_completed_seconds: total_sessions * FOCUS_DURATION_SECONDS,
            total_completed_sessions: total_sessions,
            current_streak_days: current_streak,
            longest_streak_days: longest_streak,
            daily_goal_sessions: prefs.daily_goal_sessions,
            weekly_goal_sessions: prefs.weekly_goal_sessions,
            weekly_subject_breakdown: breakdown,
            recent_sessions,
        })
    }

    pub fn get_analytics(&self, range: &str) -> AppResult<AnalyticsPayload> {
        let normalized_range = match range {
            "week" | "month" | "all" => range,
            _ => "week",
        };
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::System("Database mutex poisoned".into()))?;
        let today = local_today();
        let week_start = today - Duration::days(today.weekday().num_days_from_monday() as i64);
        let last_week_start = week_start - Duration::days(7);
        let month_start = today - Duration::days(29);
        let range_start: Option<NaiveDate> = match normalized_range {
            "week" => Some(today - Duration::days(6)),
            "month" => Some(month_start),
            _ => None,
        };

        let mut stmt = conn.prepare(
            "SELECT s.subject_id, s.subject_name_snapshot, s.subject_colour_snapshot, s.start_time,
                    s.actual_duration_seconds, s.status, COALESCE(sub.is_active, 0)
             FROM sessions s
             LEFT JOIN subjects sub ON sub.id = s.subject_id",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, String>(2)?,
                    r.get::<_, i64>(3)?,
                    r.get::<_, i64>(4)?,
                    r.get::<_, String>(5)?,
                    r.get::<_, i64>(6)? == 1,
                ))
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;

        let mut all_completed_dates = HashSet::new();
        let mut today_completed = 0i64;
        let mut weekly_completed = 0i64;
        let mut monthly_completed = 0i64;
        let mut range_completed = 0i64;
        let mut range_cancelled = 0i64;
        let mut range_cancelled_sec = 0i64;

        let mut completed_by_day: HashMap<NaiveDate, i64> = HashMap::new();
        let mut cancelled_by_day: HashMap<NaiveDate, (i64, i64)> = HashMap::new();
        let mut subject_map: HashMap<String, (String, String, bool, i64)> = HashMap::new();

        for (subj_id, name, colour, start_ms, actual_sec, status, is_active) in rows {
            let d = utc_ms_to_local_date(start_ms);
            let in_range = range_start.map_or(true, |rs| d >= rs && d <= today);
            if status == "completed" {
                all_completed_dates.insert(d);
                *completed_by_day.entry(d).or_insert(0) += 1;
                if d == today {
                    today_completed += 1;
                }
                if d >= week_start && d <= today {
                    weekly_completed += 1;
                }
                if d >= month_start && d <= today {
                    monthly_completed += 1;
                }
                if in_range {
                    range_completed += 1;
                    let entry = subject_map
                        .entry(subj_id)
                        .or_insert((name, colour, is_active, 0));
                    entry.3 += 1;
                }
            } else {
                let entry = cancelled_by_day.entry(d).or_insert((0, 0));
                entry.0 += 1;
                entry.1 += actual_sec.clamp(0, FOCUS_DURATION_SECONDS - 1);
                if in_range {
                    range_cancelled += 1;
                    range_cancelled_sec += actual_sec.clamp(0, FOCUS_DURATION_SECONDS - 1);
                }
            }
        }

        let (current_streak, longest_streak) = compute_streaks(&all_completed_dates, today);

        // Daily series
        let num_days = match normalized_range {
            "week" => 7,
            "month" => 30,
            _ => {
                if let Some(min_d) = completed_by_day.keys().chain(cancelled_by_day.keys()).min() {
                    ((today - *min_d).num_days() + 1).clamp(7, 90)
                } else {
                    14
                }
            }
        };
        let mut daily_series = Vec::with_capacity(num_days as usize);
        for offset in (0..num_days).rev() {
            let d = today - Duration::days(offset);
            let cs = completed_by_day.get(&d).copied().unwrap_or(0);
            let csec = cs * FOCUS_DURATION_SECONDS;
            let (canc_n, canc_s) = cancelled_by_day.get(&d).copied().unwrap_or((0, 0));
            let label = if num_days <= 7 {
                d.format("%a").to_string()
            } else {
                d.format("%b %d").to_string()
            };
            daily_series.push(DailyPoint {
                date: d.format("%Y-%m-%d").to_string(),
                label,
                completed_sessions: cs,
                completed_hours: ((csec as f64 / 3600.0) * 100.0).round() / 100.0,
                completed_seconds: csec,
                cancelled_sessions: canc_n,
                cancelled_minutes: ((canc_s as f64 / 60.0) * 10.0).round() / 10.0,
            });
        }

        // Subject distribution (completed sessions only!)
        let range_completed_sec = range_completed * FOCUS_DURATION_SECONDS;
        let mut subject_distribution: Vec<SubjectBreakdownItem> = subject_map
            .into_iter()
            .map(|(subject_id, (name, colour, is_active, count))| {
                let completed_seconds = count * FOCUS_DURATION_SECONDS;
                let pct = if range_completed_sec > 0 {
                    (completed_seconds as f64 / range_completed_sec as f64) * 100.0
                } else {
                    0.0
                };
                SubjectBreakdownItem {
                    subject_id,
                    name,
                    colour,
                    is_active,
                    completed_sessions: count,
                    completed_seconds,
                    percentage: (pct * 10.0).round() / 10.0,
                }
            })
            .collect();
        subject_distribution.sort_by(|a, b| b.completed_seconds.cmp(&a.completed_seconds));

        // Weekly comparison (Mon..Sun)
        let day_labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        let mut weekly_comparison = Vec::with_capacity(7);
        for (i, label) in day_labels.iter().enumerate() {
            let this_d = week_start + Duration::days(i as i64);
            let last_d = last_week_start + Duration::days(i as i64);
            let this_h = completed_by_day.get(&this_d).copied().unwrap_or(0) as f64 * 1.5;
            let last_h = completed_by_day.get(&last_d).copied().unwrap_or(0) as f64 * 1.5;
            weekly_comparison.push(WeeklyComparisonPoint {
                day: (*label).to_string(),
                this_week_hours: this_h,
                last_week_hours: last_h,
            });
        }

        // 12-week consistency heatmap (84 days ending today)
        let mut consistency_heatmap = Vec::with_capacity(84);
        let mut active_days = 0i64;
        for offset in (0..84).rev() {
            let d = today - Duration::days(offset);
            let cs = completed_by_day.get(&d).copied().unwrap_or(0);
            if cs > 0 {
                active_days += 1;
            }
            let level = match cs {
                0 => 0,
                1 => 1,
                2 => 2,
                3 => 3,
                _ => 4,
            };
            consistency_heatmap.push(HeatmapCell {
                date: d.format("%Y-%m-%d").to_string(),
                completed_sessions: cs,
                level,
            });
        }

        let _ = dev_timer_scale();

        Ok(AnalyticsPayload {
            range: normalized_range.to_string(),
            total_completed_seconds: range_completed_sec,
            total_completed_sessions: range_completed,
            today_completed_seconds: today_completed * FOCUS_DURATION_SECONDS,
            weekly_completed_seconds: weekly_completed * FOCUS_DURATION_SECONDS,
            monthly_completed_seconds: monthly_completed * FOCUS_DURATION_SECONDS,
            cancelled_sessions: range_cancelled,
            cancelled_focus_seconds: range_cancelled_sec,
            current_streak_days: current_streak,
            longest_streak_days: longest_streak,
            daily_series,
            subject_distribution,
            weekly_comparison,
            consistency_heatmap,
            active_days_last_84: active_days,
        })
    }

    #[cfg(test)]
    fn insert_test_session(
        &self,
        subject_id: &str,
        subject_name: &str,
        subject_colour: &str,
        start_ms: i64,
        end_ms: i64,
        actual_seconds: i64,
        status: &str,
    ) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO sessions (id, subject_id, subject_name_snapshot, subject_colour_snapshot, start_time, end_time, actual_duration_seconds, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                Uuid::new_v4().to_string(),
                subject_id,
                subject_name,
                subject_colour,
                start_ms,
                end_ms,
                actual_seconds,
                status,
                end_ms
            ],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn first_subject(db: &Database) -> SubjectWithStats {
        db.list_subjects(false).unwrap().into_iter().next().unwrap()
    }

    #[test]
    fn strict_90_minute_completion_transitions_to_20_minute_mandatory_nap() {
        let db = Database::open_in_memory().unwrap();
        let subj = first_subject(&db);
        let t0 = 1_700_000_000_000i64;

        let started = db.start_focus_session_at(&subj.id, t0).unwrap();
        assert_eq!(started.phase, TimerPhase::Focusing);
        assert_eq!(started.focus_duration_seconds, 5400);
        assert_eq!(started.nap_duration_seconds, 1200);
        assert_eq!(started.ends_at_ms.unwrap() - t0, focus_wall_duration_ms());

        // Cannot start another concurrent session
        assert!(db.start_focus_session_at(&subj.id, t0 + 1000).is_err());

        // Before 90m deadline, still focusing
        let mid = db.advance_timer_at(t0 + focus_wall_duration_ms() - 1).unwrap();
        assert!(!mid.focus_completed);

        // At exact 90m deadline -> completed + enters mandatory nap
        let focus_end = t0 + focus_wall_duration_ms();
        let adv = db.advance_timer_at(focus_end).unwrap();
        assert!(adv.focus_completed);
        assert!(!adv.nap_completed);

        let snap = adv.snapshot.unwrap();
        assert_eq!(snap.phase, TimerPhase::Napping);
        assert!(snap.show_completion_modal);
        assert_eq!(snap.ends_at_ms.unwrap(), focus_end + nap_wall_duration_ms());

        // Recorded exactly 5400 seconds completed
        let sessions = db.get_recent_sessions(10).unwrap();
        assert_eq!(sessions.len(), 1);
        assert_eq!(sessions[0].status, "completed");
        assert_eq!(sessions[0].actual_duration_seconds, 5400);

        // Cannot cancel or skip mandatory nap, cannot start new focus
        assert!(db.cancel_focus_session_at(focus_end + 1000).is_err());
        assert!(db.start_focus_session_at(&subj.id, focus_end + 1000).is_err());

        // Advancing at exact 20m nap deadline -> idle with nap notice
        let nap_adv = db.advance_timer_at(focus_end + nap_wall_duration_ms()).unwrap();
        assert!(nap_adv.nap_completed);
        let idle = nap_adv.snapshot.unwrap();
        assert_eq!(idle.phase, TimerPhase::Idle);
        assert!(idle.nap_completed_notice);

        // Now user may start another 90m focus session
        let second = db.start_focus_session_at(&subj.id, focus_end + nap_wall_duration_ms() + 1000).unwrap();
        assert_eq!(second.phase, TimerPhase::Focusing);

        // No duplicate sessions created
        assert_eq!(db.get_recent_sessions(10).unwrap().len(), 1);
    }

    #[test]
    fn cancellation_records_separately_and_never_mixes_with_completed() {
        let db = Database::open_in_memory().unwrap();
        let subj = first_subject(&db);
        let t0 = now_utc_ms() - 40 * 60 * 1000;

        db.start_focus_session_at(&subj.id, t0).unwrap();
        let cancel_at = t0 + 1800 * 1000; // 30m elapsed
        let res = db.cancel_focus_session_at(cancel_at).unwrap();
        assert_eq!(res.timer.phase, TimerPhase::Idle);
        assert_eq!(res.cancelled_session.status, "cancelled");
        assert_eq!(
            res.cancelled_session.actual_duration_seconds,
            elapsed_protocol_seconds(t0, cancel_at, FOCUS_DURATION_SECONDS - 1)
        );

        let summary = db.get_dashboard_summary().unwrap();
        assert_eq!(summary.total_completed_sessions, 0);
        assert_eq!(summary.total_completed_seconds, 0);

        let analytics = db.get_analytics("week").unwrap();
        assert_eq!(analytics.total_completed_sessions, 0);
        assert_eq!(analytics.total_completed_seconds, 0);
        assert_eq!(analytics.cancelled_sessions, 1);
        assert!(analytics.cancelled_focus_seconds > 0);
    }

    #[test]
    fn restart_recovery_during_focus_and_nap_handles_sleep_and_close() {
        let dir = std::env::temp_dir().join(format!("do-focus-test-{}", Uuid::new_v4()));
        let db_path = dir.join("test.db");
        let t0 = now_utc_ms();
        let subj_id;

        {
            let db = Database::open(&db_path).unwrap();
            subj_id = first_subject(&db).id;
            db.start_focus_session_at(&subj_id, t0).unwrap();
        }

        // Reopen 45 minutes into focus -> still focusing with exact remaining deadline
        {
            let db = Database::open(&db_path).unwrap();
            let mid = t0 + focus_wall_duration_ms() / 2;
            let adv = db.advance_timer_at(mid).unwrap();
            assert!(!adv.focus_completed);
            let snap = db.get_timer_state().unwrap();
            assert_eq!(snap.phase, TimerPhase::Focusing);
            assert_eq!(snap.ends_at_ms.unwrap(), t0 + focus_wall_duration_ms());
        }

        // Reopen 10 minutes past focus end -> completed & inside mandatory nap
        {
            let db = Database::open(&db_path).unwrap();
            let in_nap = t0 + focus_wall_duration_ms() + nap_wall_duration_ms() / 2;
            let adv = db.advance_timer_at(in_nap).unwrap();
            assert!(adv.focus_completed);
            assert!(!adv.nap_completed);
            let snap = adv.snapshot.unwrap();
            assert_eq!(snap.phase, TimerPhase::Napping);
            assert_eq!(db.get_recent_sessions(10).unwrap().len(), 1);
        }

        // Reopen past nap end -> idle with completed notice, still only 1 session record
        {
            let db = Database::open(&db_path).unwrap();
            let after_nap = t0 + focus_wall_duration_ms() + nap_wall_duration_ms() + 60_000;
            let adv = db.advance_timer_at(after_nap).unwrap();
            assert!(adv.nap_completed);
            assert_eq!(adv.snapshot.unwrap().phase, TimerPhase::Idle);
            assert_eq!(db.get_recent_sessions(10).unwrap().len(), 1);
        }

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn subject_deletion_preserves_all_historical_sessions() {
        let db = Database::open_in_memory().unwrap();
        let subj = db.create_subject("Algorithms", "#8B95C9").unwrap();
        let now = now_utc_ms();

        db.insert_test_session(
            &subj.id,
            &subj.name,
            &subj.colour,
            now - 7200_000,
            now - 1800_000,
            FOCUS_DURATION_SECONDS,
            "completed",
        )
        .unwrap();

        db.delete_subject(&subj.id).unwrap();

        // Excluded from active list, still present in archived query & session history
        let active = db.list_subjects(false).unwrap();
        assert!(active.iter().all(|s| s.id != subj.id));
        let all = db.list_subjects(true).unwrap();
        assert!(all.iter().any(|s| s.id == subj.id && !s.is_active && s.completed_sessions == 1));

        let recent = db.get_recent_sessions(10).unwrap();
        assert_eq!(recent.len(), 1);
        assert_eq!(recent[0].subject_name, "Algorithms");
        assert_eq!(recent[0].subject_colour, "#8B95C9");

        // Totals unchanged
        let analytics = db.get_analytics("all").unwrap();
        assert_eq!(analytics.total_completed_sessions, 1);
        assert_eq!(analytics.total_completed_seconds, 5400);
    }

    #[test]
    fn cannot_delete_subject_of_active_focus_session() {
        let db = Database::open_in_memory().unwrap();
        let subj = first_subject(&db);
        db.start_focus_session_at(&subj.id, now_utc_ms()).unwrap();
        assert!(db.delete_subject(&subj.id).is_err());
    }

    #[test]
    fn analytics_streaks_and_strict_duration_math() {
        let db = Database::open_in_memory().unwrap();
        let subj = first_subject(&db);
        let today = local_today();

        // Completed sessions on today, yesterday, and 2 days ago (3-day current streak)
        // Plus a gap and a 4-day streak earlier (longest streak = 4).
        for days_ago in [0, 1, 2, 10, 11, 12, 13] {
            let d = today - Duration::days(days_ago);
            let local_dt = Local
                .from_local_datetime(&d.and_hms_opt(10, 0, 0).unwrap())
                .single()
                .unwrap();
            let ms = local_dt.timestamp_millis();
            db.insert_test_session(
                &subj.id,
                &subj.name,
                &subj.colour,
                ms,
                ms + 5_400_000,
                5400,
                "completed",
            )
            .unwrap();
        }
        // Add a cancelled session today (1200s) — MUST NOT affect completed totals or streak
        let today_dt = Local
            .from_local_datetime(&today.and_hms_opt(14, 0, 0).unwrap())
            .single()
            .unwrap()
            .timestamp_millis();
        db.insert_test_session(&subj.id, &subj.name, &subj.colour, today_dt, today_dt + 1_200_000, 1200, "cancelled")
            .unwrap();

        let all = db.get_analytics("all").unwrap();
        assert_eq!(all.total_completed_sessions, 7);
        assert_eq!(all.total_completed_seconds, 7 * 5400);
        assert_eq!(all.cancelled_sessions, 1);
        assert_eq!(all.cancelled_focus_seconds, 1200);
        assert_eq!(all.current_streak_days, 3);
        assert_eq!(all.longest_streak_days, 4);
    }

    #[test]
    fn preferences_never_store_durations_and_validate_ranges() {
        let db = Database::open_in_memory().unwrap();
        assert!(db
            .update_preferences(&PreferencesPatch {
                sound_volume: Some(1.5),
                ..Default::default()
            })
            .is_err());
        assert!(db
            .update_preferences(&PreferencesPatch {
                daily_goal_sessions: Some(99),
                ..Default::default()
            })
            .is_err());
        let updated = db
            .update_preferences(&PreferencesPatch {
                startup_enabled: Some(true),
                sound_enabled: Some(false),
                sound_volume: Some(0.45),
                daily_goal_sessions: Some(3),
                weekly_goal_sessions: Some(16),
            })
            .unwrap();
        assert!(updated.startup_enabled);
        assert!(!updated.sound_enabled);
        assert!((updated.sound_volume - 0.45).abs() < 1e-6);
        assert_eq!(updated.daily_goal_sessions, 3);
        assert_eq!(updated.weekly_goal_sessions, 16);
    }
}
