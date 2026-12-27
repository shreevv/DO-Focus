<p align="center">
  <img src="docs/banner.png" alt="DO Focus — Unbreakable 90-minute focus sessions and mandatory 20-minute recovery naps" width="100%" />
</p>

<h1 align="center">DO Focus</h1>

<p align="center">
  A lightweight, offline-first Windows desktop productivity application built around an unbreakable <strong>90-minute deep focus session</strong> followed by a <strong>mandatory 20-minute recovery nap</strong>.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-6B9AC4?style=flat-square&labelColor=10131A" />
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-6B9AC4?style=flat-square&labelColor=10131A" />
  <img alt="Stack" src="https://img.shields.io/badge/built%20with-Tauri%202%20%C2%B7%20Rust%20%C2%B7%20SQLite-68A883?style=flat-square&labelColor=10131A" />
  <img alt="Offline First" src="https://img.shields.io/badge/offline--first-no%20account%20required-C99A5B?style=flat-square&labelColor=10131A" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-A5ABBC?style=flat-square&labelColor=10131A" />
</p>

<p align="center">
  <a href="https://github.com/shreevv/DO-Focus/releases/latest"><strong>⬇ Download DO Focus v1.0.0 for Windows</strong></a> ·
  <a href="#installation">Installation Guide</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#development">Development</a> ·
  <a href="DESIGN.md">Design System</a>
</p>

---

## Why DO Focus?

Most timers optimize for flexibility — pause buttons, snooze options, and custom minute sliders that make it effortless to break deep work. **DO Focus enforces one permanent protocol:**

- **90 minutes of locked deep focus** — no pause, no resume, no adjustable duration.
- **20 minutes of mandatory rest** — begins automatically when a focus block completes; cannot be skipped, paused, shortened, or extended.
- **Honest accounting** — cancelled sessions require explicit confirmation, are recorded separately with their actual elapsed time, and never count toward completed 90-minute focus hours or streaks.

Both durations (`5400s` and `1200s`) are compile-time constants in Rust and TypeScript. They do not exist in the preferences database and cannot be changed in settings.

---

## Screenshots

All screenshots below are captured directly from the running native Windows **DO Focus v1.0.0** desktop application.

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/01-dashboard.png" alt="DO Focus Main Dashboard" />
      <p align="center"><sub><strong>Main Dashboard</strong> — Ready to focus state with calibrated 60-tick ring timer, daily telemetry, weekly target, and history</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/02-active-focus.png" alt="DO Focus Active 90-Minute Focus Session" />
      <p align="center"><sub><strong>Active Focus Session</strong> — Uninterruptible 90-minute countdown with confirmation-gated Cancel Session only</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/03-mandatory-nap.png" alt="DO Focus Mandatory 20-Minute Nap" />
      <p align="center"><sub><strong>Mandatory Nap</strong> — Unskippable 20-minute recovery timer with zero skip, pause, or cancel actions</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/04-subjects.png" alt="DO Focus Subject Management" />
      <p align="center"><sub><strong>Subject Management</strong> — Add, edit colour, and archive subjects while preserving all historical session records</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/05-analytics.png" alt="DO Focus Statistics and Analytics" />
      <p align="center"><sub><strong>Analytics</strong> — Daily/weekly trends, subject distribution, 12-week heatmap, and strict Completed vs Cancelled separation</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/06-settings.png" alt="DO Focus Settings and Locked Protocol" />
      <p align="center"><sub><strong>Settings</strong> — Windows startup toggle, native audio chimes, goal indicators, and read-only locked protocol</sub></p>
    </td>
  </tr>
</table>

---

## Features

- **Strict 90/20 Protocol** — Compile-time locked 90-minute focus sessions and mandatory 20-minute recovery naps with no pause, resume, skip, or duration controls.
- **Timestamp-Accurate Recovery** — Persists UTC epoch deadlines in SQLite; minimizing, closing/reopening, or Windows sleep/wake never resets or inflates remaining time.
- **Separate Cancellation Tracking** — Cancelling an active focus block requires confirmation and stores actual elapsed time separately as `cancelled`, never mixed into completed focus hours or streaks.
- **Subject Management** — Create, rename, recolour, and archive subjects with confirmation dialogs. Soft deletion plus name/colour snapshots ensure historical sessions are never lost.
- **Analytics & Streaks** — `7 Days`, `30 Days`, and `All Time` views with Recharts daily bar charts, weekly comparison, subject distribution, 12-week consistency heatmap, and current/longest streaks.
- **Native Bundled Audio** — Two distinct, locally synthesized harmonic WAV chimes (`focus-complete.wav`, `nap-complete.wav`) embedded directly into the Rust binary via `include_bytes!` and played through `rodio` — works even when the window is minimized.
- **Windows Desktop Integration** — Native Windows toast notifications, official Tauri autostart (`Launch DO Focus on Windows Startup`), remembered window size/position, single-instance guard, Start Menu entry, and **DO Focus** desktop shortcut.
- **Offline-First & Private** — Local SQLite storage (`%APPDATA%\com.dofocus.app\do_focus.db`), bundled offline fonts (`Archivo`, `Commissioner`, `Spline Sans Mono`), zero accounts, zero telemetry, zero remote requests.

---

## Installation

### System Requirements
- Windows 10 (1809+) or Windows 11 (64-bit)
- Microsoft Edge WebView2 Runtime (pre-installed on Windows 11)
- No account or internet connection required

### Install from Release (Recommended)
1. Open the [**Releases**](https://github.com/shreevv/DO-Focus/releases/latest) page and download the latest Windows installer:
   - `DO Focus_1.0.0_x64-setup.exe` (NSIS installer, recommended — per-user install, creates Start Menu entry and **DO Focus** desktop shortcut)
   - `DO Focus_1.0.0_x64_en-US.msi` (Windows Installer package)
2. Run the installer and follow the prompts.
3. Launch **DO Focus** from the **DO Focus** desktop shortcut or the Start Menu.
4. *(Optional)* Open **Settings** inside DO Focus and enable **Launch DO Focus on Windows Startup**.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Desktop Shell | [Tauri 2](https://v2.tauri.app/) (Windows WebView2) |
| Frontend | React 18, TypeScript, Tailwind CSS |
| UI Primitives & Icons | Radix UI (`dialog`, `select`, `slider`, `switch`), Lucide React |
| Typography (Offline) | `@fontsource/archivo`, `@fontsource/commissioner`, `@fontsource/spline-sans-mono` |
| Data Visualization | Recharts |
| Backend | Rust (`rusqlite` bundled SQLite, `rodio` WAV playback, `chrono`, `uuid`) |
| Windows Plugins | `tauri-plugin-autostart`, `tauri-plugin-notification`, `tauri-plugin-window-state`, `tauri-plugin-single-instance` |
| Testing | Vitest + Testing Library (frontend), `cargo test` (Rust backend) |

---

## Architecture

```mermaid
flowchart TD
    UI["React UI (WebView2)"] -->|"invoke() & timer:state-changed events"| IPC["Tauri 2 IPC Bridge (Minimal Capabilities)"]
    IPC --> CMD["Rust Command Handlers"]
    CMD --> TIMER["Strict 90/20 Timer Engine (Condvar Scheduler)"]
    CMD --> DB["SQLite Layer (rusqlite, WAL, Foreign Keys)"]
    TIMER --> DB
    TIMER --> AUDIO["Native Audio Engine (rodio + embedded WAV)"]
    TIMER --> NOTIF["Windows Toast Notifications"]
    CMD --> AUTOSTART["Windows Integration (autostart, window-state, single-instance)"]
    DB --> FILE["%APPDATA%\\com.dofocus.app\\do_focus.db"]
```

- **State & Recovery:** A singleton `active_timer` row (`CHECK (id = 1)`) guarantees at most one active phase at the database level. Atomic `BEGIN IMMEDIATE` transactions prevent duplicate session inserts across restarts or sleep/wake transitions.
- **Audio & Notifications:** Chimes and Windows toast notifications are dispatched from Rust when the UTC deadline elapses, ensuring reliable delivery even when the window is minimized or hidden.
- **Security:** Filesystem, shell, and HTTP plugins are intentionally omitted from the frontend capability manifest; all SQLite statements are parameterized; strict CSP restricts assets to `'self'`.

---

## Battery & Performance Design

DO Focus is engineered to stay lightweight without inventing background work:

- **Zero idle wakeups:** The backend timer thread parks indefinitely on `Condvar::wait` when `idle` (no polling loop). While a focus or nap block is active, it wakes at most once every 15 seconds to handle OS sleep/wake deadlines promptly.
- **Zero idle frontend timers:** The React timer hook schedules no timers when `idle` and pauses ticking immediately when `document.hidden` is true (minimized or occluded), re-syncing authoritatively on focus/visibility restore.
- **Lazy-loaded views:** `Subjects`, `Analytics` (including the Recharts bundle), and `Settings` are code-split via `React.lazy`.
- **Measured build & launch footprint** *(local Windows 11 x64 release build, `do-focus.exe`)*:
  - Release NSIS installer: `3.16 MiB`
  - Release executable: `5.97 MB`
  - Observed working set shortly after initial launch: `26.29 MB`
- **Reduced motion:** Globally honors `prefers-reduced-motion: reduce`.

*(No synthetic battery-drain benchmarks are claimed here; measurements above reflect the verified build artifact sizes and initial Windows process working set.)*

---

## Project Structure

```text
do-focus/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report and feature request templates
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/release.yml    # Automated Windows build & release workflow
├── assets/logo.svg              # Vector DO Focus brand mark
├── docs/
│   ├── banner.png               # README hero banner
│   ├── social-preview.png       # GitHub social preview (1280×640)
│   └── screenshots/             # Genuine running-app Windows screenshots
├── src/
│   ├── components/              # Sidebar, TimerRing, StatusPill, BrandMark, Radix UI primitives
│   ├── hooks/useTimer.ts        # Visibility-aware, timestamp-synced timer hook
│   ├── lib/                     # Constants, IPC API client, formatters, types
│   ├── screens/                 # Home (Idle/Focus/Nap/Completion), Subjects, Analytics, Settings
│   └── test/                    # Vitest unit and component tests
├── src-tauri/
│   ├── assets/audio/            # Locally bundled focus-complete.wav & nap-complete.wav
│   ├── capabilities/            # Minimal Tauri 2 capability manifest
│   ├── icons/                   # Multi-resolution Windows .ico and PNG assets
│   └── src/                     # Rust backend: constants, db, timer, audio, commands, lib, main
├── ARCHITECTURE.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── DESIGN.md                    # Extracted Google Stitch design system tokens
├── LICENSE
└── SECURITY.md
```

---

## Development

### Prerequisites
- Node.js `22+` (LTS)
- Rust stable toolchain (`x86_64-pc-windows-msvc` or `x86_64-pc-windows-gnu`)
- Microsoft Edge WebView2 Runtime (Windows 10/11)

### Setup & Commands

```powershell
# Install frontend dependencies
npm install

# Run in development mode
npm run tauri dev

# Accelerated timer mode for local testing ONLY (stripped in release builds)
$env:DO_FOCUS_DEV_SCALE = "180"   # 90m -> 30s, 20m -> ~6.7s
npm run tauri dev

# Typecheck, tests, and production frontend build
npm run typecheck
npm test
npm run build

# Rust backend unit tests
cargo test --manifest-path src-tauri/Cargo.toml --lib

# Build Windows NSIS installer
npx tauri build --bundles nsis
```

---

## License & Contributing

- Licensed under the [MIT License](LICENSE). Bundled fonts (`Archivo`, `Commissioner`, `Spline Sans Mono`) are licensed under SIL OFL 1.1.
- See [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request — proposals that weaken or configure the 90-minute focus / 20-minute nap protocol are outside scope.
- Report security issues privately via [SECURITY.md](SECURITY.md).
- Track release history in [CHANGELOG.md](CHANGELOG.md).
