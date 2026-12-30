# Architecture & Performance

DO Focus is a local-first, offline-only native desktop application built with **Tauri 2**, **React 18 + TypeScript + Tailwind CSS**, and a **Rust backend** embedding **SQLite** (`rusqlite` with `bundled` feature).

## Component Diagram

```mermaid
flowchart TD
    UI["React UI (WebView2 / WKWebView)"] -->|"invoke() & timer:state-changed"| IPC["Tauri 2 IPC Bridge (Minimal Capabilities)"]
    IPC --> CMD["Rust Command Handlers"]
    CMD --> TIMER["Strict 90/20 Timer Engine (Condvar Scheduler)"]
    CMD --> DB["SQLite Layer (rusqlite, WAL, Foreign Keys, 2 MiB Cache)"]
    TIMER --> DB
    TIMER --> AUDIO["Native Audio Engine (rodio + embedded WAV)"]
    TIMER --> NOTIF["OS Notifications (Windows Toast / macOS)"]
    CMD --> STARTUP["OS Startup Integration (winreg / LaunchAgent)"]
    DB --> FILE["Local SQLite File"]
```

## Key Engineering Choices

- **Timestamp Recovery:** UTC epoch deadlines are persisted inside the singleton `active_timer` table (`CHECK (id = 1)`). Minimizing, closing/reopening, or sleeping the machine never resets or inflates remaining time.
- **Idempotent Transitions:** All completions and cancellations run inside `BEGIN IMMEDIATE` transactions with `INSERT OR IGNORE`, preventing duplicate session records or concurrent starts.
- **Soft-Delete History Preservation:** Deleting a subject sets `is_active = 0` while preserving `sessions` rows with `subject_name_snapshot` and `subject_colour_snapshot`.
- **Battery & Memory Discipline:**
  - Backend timer parks on `Condvar::wait` when `idle` (0 CPU wakeups). While active, wakes at most once per 15 seconds for prompt sleep/wake detection.
  - Frontend runs zero timers when `idle` and pauses immediately when `document.hidden`.
  - SQLite tuned with `PRAGMA temp_store = MEMORY; PRAGMA cache_size = -2000;`.
  - Release profile: fat LTO, `codegen-units = 1`, `opt-level = "s"`, `panic = "abort"`, stripped symbols.

## Measured Benchmarks

Measured on Windows 11 x64 using [`packaging/benchmark.py`](https://github.com/shreevv/DO-Focus/blob/main/packaging/benchmark.py):

| Metric | Measured Result |
| --- | --- |
| Release binary size (`do-focus.exe`, local x64) | `5.97 MiB` |
| NSIS installer size (local x64) | `3.16 MiB` |
| 500-session SQLite batch insert | `3.34 ms` |
| Analytics aggregation query (median / p95 over 50 runs) | `0.496 ms` / `0.835 ms` |
| Main host working set (`do-focus.exe`, live v1.0.2) | `25.8 MB` |
| Child WebView2 working set (6 subprocesses, live v1.0.2) | `353.7 MB` (down from `381.1 MB` after browser flag tuning) |
