# Configuration & Protocol Rules

## Permanently Locked Protocol

DO Focus intentionally forbids configuring session or rest durations:

- **Focus Duration:** `5400` seconds (exact 90 minutes) — compile-time constant.
- **Mandatory Nap:** `1200` seconds (exact 20 minutes) — compile-time constant.
- **Pause / Resume / Skip:** Disabled by design in both UI and Rust backend.

## User Preferences (Stored in SQLite)

| Setting | Default | Notes |
| --- | --- | --- |
| **Launch on Startup / Login** | Off (`0`) | Syncs bidirectionally with Windows Task Manager (`StartupApproved\Run`) or macOS LaunchAgents. |
| **Enable completion sounds** | On (`1`) | Controls locally bundled `focus-complete.wav` and `nap-complete.wav` playback. |
| **Chime volume** | `75%` (`0.75`) | Range `0.0`–`1.0`. Does not affect timer rules. |
| **Daily / Weekly target** | `2` / `10` blocks | Progress bar scaling only (`1 block = 90m completed`). |

## Local Storage Paths

- **Windows:** `%APPDATA%\com.dofocus.app\do_focus.db`
- **macOS:** `~/Library/Application Support/com.dofocus.desktop/do_focus.db`

## Development Testing Mode (Debug Builds Only)

Production release builds strip accelerated timing completely. For local debugging only:

```powershell
$env:DO_FOCUS_DEV_SCALE = "180"   # 90m -> 30s, 20m -> ~6.7s
npm run tauri dev
```
