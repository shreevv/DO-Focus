<p align="center">
  <img src="docs/banner.png" alt="DO Focus — Unbreakable 90-minute focus sessions and mandatory 20-minute recovery naps" width="100%" />
</p>

<h1 align="center">DO Focus</h1>

<p align="center">
  A lightweight, offline-first desktop productivity application built around an unbreakable <strong>90-minute deep focus session</strong> followed by a <strong>mandatory 20-minute recovery nap</strong>.
</p>

<p align="center">
  <a href="https://github.com/shreevv/DO-Focus/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/shreevv/DO-Focus/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://github.com/shreevv/DO-Focus/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/shreevv/DO-Focus/actions/workflows/codeql.yml/badge.svg" /></a>
  <a href="https://github.com/shreevv/DO-Focus/actions/workflows/docs.yml"><img alt="Docs" src="https://github.com/shreevv/DO-Focus/actions/workflows/docs.yml/badge.svg" /></a>
  <a href="https://github.com/shreevv/DO-Focus/releases/latest"><img alt="Latest Release" src="https://img.shields.io/github/v/release/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=6B9AC4" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=A5ABBC" /></a>
</p>

<p align="center">
  <a href="https://github.com/shreevv/DO-Focus/stargazers"><img alt="GitHub Stars" src="https://img.shields.io/github/stars/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=C99A5B" /></a>
  <a href="https://github.com/shreevv/DO-Focus/network/members"><img alt="GitHub Forks" src="https://img.shields.io/github/forks/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=6B9AC4" /></a>
  <a href="https://github.com/shreevv/DO-Focus/issues"><img alt="Open Issues" src="https://img.shields.io/github/issues/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=68A883" /></a>
  <a href="https://github.com/shreevv/DO-Focus/commits/main"><img alt="Last Commit" src="https://img.shields.io/github/last-commit/shreevv/DO-Focus?style=flat-square&labelColor=10131A&color=A5ABBC" /></a>
</p>

<p align="center">
  <a href="https://github.com/shreevv/DO-Focus/releases/latest"><strong>Download v1.0.2</strong></a> ·
  <a href="https://shreevv.github.io/DO-Focus/"><strong>Documentation</strong></a> ·
  <a href="#workflow-preview">Preview</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#benchmarks">Benchmarks</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://github.com/shreevv/DO-Focus/issues/new/choose">Report a Bug</a>
</p>

---

## Why DO Focus?

Most timers optimize for flexibility — pause buttons, snooze options, and custom minute sliders that make it effortless to break deep work. **DO Focus enforces one permanent protocol:**

- **90 minutes of locked deep focus (`5400s`)** — no pause, no resume, no adjustable duration.
- **20 minutes of mandatory rest (`1200s`)** — begins automatically when a focus block completes; cannot be skipped, paused, shortened, or extended.
- **Honest accounting** — cancelled sessions require explicit confirmation, are recorded separately with their actual elapsed time, and never count toward completed 90-minute focus hours or streaks.

Both durations are compile-time constants in Rust (`src-tauri/src/constants.rs`) and TypeScript (`src/lib/constants.ts`). They do not exist in the preferences database and cannot be modified in Settings.

---

## Workflow Preview

<p align="center">
  <img src="assets/demos/do-focus-demo.gif" alt="DO Focus workflow walkthrough: Dashboard, Active 90-Minute Focus, Mandatory 20-Minute Nap, Subjects, Analytics, and Settings" width="90%" />
</p>

<p align="center"><sub>Walkthrough generated directly from live Windows captures of DO Focus (Dashboard → Focus → Mandatory Nap → Subjects → Analytics → Settings).</sub></p>

---

## Screenshots

All screenshots below are captured directly from the running native Windows **DO Focus** desktop application.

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
      <p align="center"><sub><strong>Settings</strong> — OS startup toggle, native audio chimes, goal indicators, and read-only locked protocol</sub></p>
    </td>
  </tr>
</table>

---

## Feature Highlights

- **Strict 90/20 Protocol** — Compile-time locked 90-minute focus sessions and mandatory 20-minute recovery naps with no pause, resume, skip, or duration controls.
- **Timestamp-Accurate Recovery** — Persists UTC epoch deadlines in SQLite; minimizing, closing/reopening, or OS sleep/wake never resets or inflates remaining time.
- **Separate Cancellation Tracking** — Cancelling an active focus block requires confirmation and stores actual elapsed time separately as `cancelled`, never mixed into completed focus hours or streaks.
- **Subject Management** — Create, rename, recolour, and archive subjects with confirmation dialogs. Soft deletion plus name/colour snapshots ensure historical sessions are never lost.
- **Analytics & Streaks** — `7 Days`, `30 Days`, and `All Time` views with Recharts daily bar charts, weekly comparison, subject distribution, 12-week consistency heatmap, and current/longest streaks.
- **Native Bundled Audio** — Two distinct, locally synthesized harmonic WAV chimes (`focus-complete.wav`, `nap-complete.wav`) embedded directly into the Rust binary via `include_bytes!` and played through `rodio` — works even when the window is minimized.
- **Native Desktop Integration** — Windows Task Manager **Startup apps** sync (`winreg` + NSIS hooks), macOS LaunchAgents & Dock reopen support, toast notifications, remembered window bounds, single-instance guard, Start Menu entry, and **DO Focus** desktop shortcut.
- **Offline-First & Private** — Local SQLite storage, bundled offline fonts (`Archivo`, `Commissioner`, `Spline Sans Mono`), zero accounts, zero telemetry, zero remote requests.

---

## Installation

### System Requirements
- **Windows:** Windows 10 (1809+) or Windows 11 — **x64** (Intel/AMD) or **ARM64** (Snapdragon / Surface). WebView2 Runtime is pre-installed on Windows 11.
- **macOS:** macOS 12 (Monterey) or later — **Apple Silicon (M1–M4, ARM64)**.
- No account or internet connection required.

### Download `v1.0.2`

Grab installers, portable archives, and `SHA256SUMS.txt` from [**Releases → `v1.0.2`**](https://github.com/shreevv/DO-Focus/releases/tag/v1.0.2):

| Platform | Architecture | Installation Wizard | Standalone App |
| --- | --- | --- | --- |
| **Windows 10/11** | x64 (Intel/AMD) | [NSIS (`x64-setup.exe`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_x64-setup.exe) · [MSI (`x64_en-US.msi`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_x64_en-US.msi) | [Portable (`x64-portable.zip`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_x64-portable.zip) |
| **Windows 11** | ARM64 (Snapdragon / Surface) | [NSIS (`arm64-setup.exe`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_arm64-setup.exe) · [MSI (`arm64_en-US.msi`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_arm64_en-US.msi) | [Portable (`arm64-portable.zip`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_arm64-portable.zip) |
| **macOS 12+** | Apple Silicon (M1–M4, ARM64) | [DMG (`aarch64.dmg`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_aarch64.dmg) | [App Bundle (`aarch64.app.zip`)](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/DO.Focus_1.0.2_aarch64.app.zip) |

Verify download integrity against [`SHA256SUMS.txt`](https://github.com/shreevv/DO-Focus/releases/download/v1.0.2/SHA256SUMS.txt). See the full [Installation Guide](https://shreevv.github.io/DO-Focus/installation/) for Windows SmartScreen and macOS Gatekeeper first-launch instructions (`xattr -dr com.apple.quarantine "/Applications/DO Focus.app"` for unsigned macOS builds).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Desktop Shell | [Tauri 2](https://v2.tauri.app/) (Windows WebView2 / macOS WKWebView) |
| Frontend | React 18, TypeScript, Tailwind CSS |
| UI Primitives & Icons | Radix UI (`dialog`, `select`, `slider`, `switch`), Lucide React |
| Typography (Offline) | `@fontsource/archivo`, `@fontsource/commissioner`, `@fontsource/spline-sans-mono` |
| Data Visualization | Recharts |
| Backend | Rust (`rusqlite` bundled SQLite, `rodio` WAV playback, `chrono`, `uuid`, `winreg`) |
| OS Integration | `tauri-plugin-autostart`, `tauri-plugin-notification`, `tauri-plugin-window-state`, `tauri-plugin-single-instance` |
| Testing & Docs | Vitest + Testing Library, `cargo test`, MkDocs Material |

---

## Architecture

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

- **State & Recovery:** A singleton `active_timer` row (`CHECK (id = 1)`) guarantees at most one active phase at the database level. Atomic `BEGIN IMMEDIATE` transactions prevent duplicate session inserts across restarts or sleep/wake transitions.
- **Audio & Notifications:** Chimes and notifications are dispatched from Rust when the UTC deadline elapses, ensuring reliable delivery even when the window is minimized or hidden.
- **Security:** Filesystem, shell, and HTTP plugins are omitted from the frontend capability manifest; all SQLite statements are parameterized; strict CSP restricts assets to `'self'`.

For deep implementation notes, see [`ARCHITECTURE.md`](ARCHITECTURE.md), the [Design System (`DESIGN.md`)](DESIGN.md), and the [Documentation Site](https://shreevv.github.io/DO-Focus/architecture/).

---

## Benchmarks

All numbers below are **measured** on Windows 11 x64 using the reproducible script [`packaging/benchmark.py`](packaging/benchmark.py) and live `v1.0.2` process inspection — no synthetic or estimated figures:

| Metric | Measured Result |
| --- | --- |
| Release binary size (`do-focus.exe`, local x64) | `5.97 MiB` |
| NSIS installer size (local x64) | `3.16 MiB` |
| 500-session SQLite batch insert (exact schema + indexes) | `3.34 ms` |
| Analytics aggregation query (median / p95 over 50 runs) | `0.496 ms` / `0.835 ms` |
| Main host working set (`do-focus.exe`, live `v1.0.2`) | `25.8 MB` |
| Child WebView2 working set (6 subprocesses, live `v1.0.2`) | `353.7 MB` *(down from `381.1 MB` after browser flag tuning)* |

Battery-efficiency highlights:
- **Zero idle wakeups:** Rust timer thread parks indefinitely on `Condvar::wait` when `idle` (wakes at most once every 15s while active).
- **Zero idle frontend timers:** React pauses ticking immediately when `document.hidden` and re-syncs authoritatively on focus/visibility restore.
- **SQLite memory cap:** `PRAGMA temp_store = MEMORY; PRAGMA cache_size = -2000;` caps the SQLite page cache at ~2 MiB.
- **Lean WebView2 flags:** Disables unused background networking, SmartScreen WebOOUI, Translate, and MediaRouter extensions.
- **Code-split routes & reduced motion:** Non-home views lazy-load via `React.lazy`, and CSS honors `prefers-reduced-motion: reduce`.

---

## Project Structure

```text
DO-Focus/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Structured YAML bug report & feature request forms
│   ├── workflows/               # CI, CodeQL, Docs (Pages), Release & macOS build pipelines
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml           # Automated npm, Cargo & Actions updates
├── assets/
│   ├── demos/do-focus-demo.gif  # Real-app workflow walkthrough GIF
│   └── logo/do-focus.svg        # Vector DO Focus brand mark
├── docs/                        # MkDocs Material documentation source & real screenshots
├── packaging/
│   ├── benchmark.py             # Reproducible SQLite & artifact benchmark script
│   ├── generate_sbom.py         # SPDX 2.3 JSON SBOM generator (npm + Cargo)
│   └── sbom.spdx.json           # Generated Software Bill of Materials (898 packages)
├── src/                         # React 18 + TypeScript + Tailwind UI & Vitest tests
├── src-tauri/                   # Rust backend, embedded WAV chimes, icons & NSIS hooks
├── ARCHITECTURE.md              # Engineering architecture reference
├── CHANGELOG.md                 # Semantic version release history
├── CITATION.cff                 # Academic & technical citation metadata
├── CODE_OF_CONDUCT.md           # Contributor Covenant v2.1
├── CONTRIBUTING.md              # Contribution guidelines & protocol boundaries
├── DESIGN.md                    # Extracted Google Stitch design system tokens
├── GOVERNANCE.md                # Project decision-making & stewardship
├── LICENSE                      # MIT License
├── MAINTAINERS.md               # Current maintainers
├── mkdocs.yml                   # MkDocs Material site configuration
├── SECURITY.md                  # Private vulnerability disclosure policy
├── SUPPORT.md                   # Support channels & troubleshooting guide
└── THIRD_PARTY_NOTICES.md       # Bundled font, crate, and npm dependency notices
```

---

## Security & Supply Chain

- **SPDX 2.3 SBOM:** [`packaging/sbom.spdx.json`](packaging/sbom.spdx.json) enumerates every locked npm and Cargo dependency (`898` total packages). Regenerate anytime with `python packaging/generate_sbom.py`; CI attaches a fresh copy to every run.
- **Static Analysis & Updates:** GitHub **CodeQL** scans `javascript-typescript` and `actions` workflows; **Dependabot** monitors npm, Cargo, and GitHub Actions dependencies.
- **Disclosure:** Report security vulnerabilities privately following [`SECURITY.md`](SECURITY.md).

---

## Roadmap

Key non-breaking items planned next (full list in [`docs/roadmap.md`](docs/roadmap.md)):

- WinGet and Scoop manifests for one-command Windows installation/updates
- Offline local CSV / JSON export of personal session history
- Optional event-driven system tray quick status
- Keyboard navigation shortcuts across Home / Subjects / Analytics / Settings
- Code signing & Apple notarization if open-source certificates become available

---

## Development

### Prerequisites
- Node.js `22+` (LTS)
- Rust stable toolchain (`x86_64-pc-windows-msvc` or `x86_64-pc-windows-gnu`)
- Python `3.12+` *(optional, for SBOM & benchmark scripts)*
- Microsoft Edge WebView2 Runtime (Windows 10/11)

### Setup & Commands

```powershell
# Install frontend dependencies
npm ci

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

# Regenerate SBOM & run reproducible benchmark
python packaging/generate_sbom.py
python packaging/benchmark.py

# Build Windows NSIS installer
npx tauri build --bundles nsis
```

---

## Documentation, Governance & Credits

- **Documentation Portal:** [shreevv.github.io/DO-Focus](https://shreevv.github.io/DO-Focus/)
- **Contributing & Code of Conduct:** [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) · [GOVERNANCE.md](GOVERNANCE.md) · [MAINTAINERS.md](MAINTAINERS.md)
- **Support & Security:** [SUPPORT.md](SUPPORT.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md)
- **Citation:** Cite DO Focus using [`CITATION.cff`](CITATION.cff)
- **License & Notices:** Licensed under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for bundled SIL OFL 1.1 fonts (`Archivo`, `Commissioner`, `Spline Sans Mono`) and open-source crates/packages.

<p align="center"><sub>Built with Tauri 2, React, Rust, and SQLite — designed for uninterrupted deep work.</sub></p>
