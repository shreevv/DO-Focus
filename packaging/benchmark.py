"""Reproducible performance & footprint benchmark script for DO Focus."""
from __future__ import annotations

import json
import os
import sqlite3
import statistics
import subprocess
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def bench_sqlite_500_sessions() -> dict:
    """Measures SQLite write + analytics aggregation latency on 500 sessions using DO Focus's exact schema."""
    con = sqlite3.connect(":memory:")
    con.executescript(
        """
        PRAGMA foreign_keys = ON;
        PRAGMA temp_store = MEMORY;
        PRAGMA cache_size = -2000;
        CREATE TABLE subjects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            colour TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1,
            deleted_at INTEGER
        );
        CREATE TABLE sessions (
            id TEXT PRIMARY KEY,
            subject_id TEXT NOT NULL REFERENCES subjects(id),
            subject_name_snapshot TEXT NOT NULL,
            subject_colour_snapshot TEXT NOT NULL,
            start_time INTEGER NOT NULL,
            end_time INTEGER NOT NULL,
            actual_duration_seconds INTEGER NOT NULL,
            status TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        CREATE INDEX idx_sessions_start_time ON sessions (start_time DESC);
        CREATE INDEX idx_sessions_status ON sessions (status);
        CREATE INDEX idx_sessions_subject_id ON sessions (subject_id);
        """
    )

    subjects = [
        (str(uuid.uuid4()), "Systems Architecture", "#6B9AC4"),
        (str(uuid.uuid4()), "Rust Engineering", "#C48B6B"),
        (str(uuid.uuid4()), "Mathematics", "#8B95C9"),
        (str(uuid.uuid4()), "Deep Reading", "#73A580"),
    ]
    now_ms = int(time.time() * 1000)
    con.executemany(
        "INSERT INTO subjects (id, name, colour, created_at, is_active) VALUES (?, ?, ?, ?, 1)",
        [(sid, name, col, now_ms) for sid, name, col in subjects],
    )

    # Measure batch insert of 500 sessions
    rows = []
    for i in range(500):
        sid, name, col = subjects[i % len(subjects)]
        start_ms = now_ms - (i * 7_200_000)
        status = "cancelled" if i % 11 == 0 else "completed"
        dur = 1800 if status == "cancelled" else 5400
        rows.append((str(uuid.uuid4()), sid, name, col, start_ms, start_ms + dur * 1000, dur, status, start_ms))

    t0 = time.perf_counter()
    con.executemany(
        "INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        rows,
    )
    con.commit()
    insert_ms = (time.perf_counter() - t0) * 1000.0

    # Measure 50 repeated dashboard/analytics aggregation queries
    times_ms = []
    for _ in range(50):
        qs = time.perf_counter()
        con.execute(
            """
            SELECT subject_id, subject_name_snapshot, COUNT(*), SUM(actual_duration_seconds)
            FROM sessions
            WHERE status = 'completed'
            GROUP BY subject_id
            ORDER BY SUM(actual_duration_seconds) DESC
            """
        ).fetchall()
        times_ms.append((time.perf_counter() - qs) * 1000.0)

    con.close()
    return {
        "sessions_inserted": 500,
        "batch_insert_ms": round(insert_ms, 2),
        "analytics_query_median_ms": round(statistics.median(times_ms), 3),
        "analytics_query_p95_ms": round(sorted(times_ms)[int(len(times_ms) * 0.95) - 1], 3),
    }


def measure_artifacts() -> dict:
    out = {}
    exe = ROOT / "src-tauri" / "target" / "release" / "do-focus.exe"
    nsis = ROOT / "src-tauri" / "target" / "release" / "bundle" / "nsis" / "DO Focus_1.0.2_x64-setup.exe"
    if exe.exists():
        out["release_exe_mib"] = round(exe.stat().st_size / (1024 * 1024), 2)
    if nsis.exists():
        out["nsis_installer_mib"] = round(nsis.stat().st_size / (1024 * 1024), 2)
    return out


def main() -> None:
    report = {
        "sqlite_500_sessions": bench_sqlite_500_sessions(),
        "local_artifacts": measure_artifacts(),
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
