# Changelog

All notable changes to **DO Focus** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.2] - 2026-12-30

### Fixed
- **Windows Task Manager Startup apps:** Keeps `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\DO Focus` permanently registered and toggles `Explorer\StartupApproved\Run\DO Focus` (`0x02` enabled / `0x03` + FILETIME disabled) via native `startup.rs` and NSIS lifecycle hooks (`installer-hooks.nsh`), so DO Focus always remains listed in Task Manager → Startup apps (as Enabled or Disabled) and stays bidirectionally synced with Settings.
- **Windows Task Manager Processes & identity:** Set `bundle.publisher` to `"DO Focus"` and added `bundle.copyright` so Windows `VERSIONINFO` reports consistent `CompanyName`, `ProductName`, `FileDescription`, and `LegalCopyright`.
- **WebView2 efficiency:** Added lean `additionalBrowserArgs` (preserving Tauri defaults while disabling unused Chromium extensions, component background pages, background networking, Translate, and MediaRouter).

## [1.0.1] - 2026-12-28

### Added
- Native **Windows ARM64** (`aarch64-pc-windows-msvc`) build pipeline via `windows-11-arm` producing NSIS setup wizard, MSI package, and standalone portable app ZIP.
- Native **macOS Apple Silicon (ARM64)** (`aarch64-apple-darwin`) build pipeline via `macos-latest` producing `.dmg` installation wizard and `.app.zip` bundle, tuned with `-C target-cpu=apple-m1` and Apple HIG `icon.icns`.
- Per-platform Tauri override (`src-tauri/tauri.macos.conf.json`) using `com.dofocus.desktop` bundle identifier on macOS while keeping `com.dofocus.app` intact on Windows (zero database path migration).
- Platform-native Settings & Sidebar copy (`Launch DO Focus on Login` / `Native macOS Notification` on macOS, `Windows` copy preserved on Windows) with live OS/architecture badge.
- macOS Dock-click `RunEvent::Reopen` window restore handler.
- Automated `SHA256SUMS.txt` generation and race-free multi-platform GitHub Release workflow.

### Changed
- Reduced SQLite memory footprint for fanless laptops via `PRAGMA temp_store = MEMORY;` and `PRAGMA cache_size = -2000;`.
- Fixed `10 blocks` label wrapping in the Settings weekly target stepper (`w-20 whitespace-nowrap`).

## [1.0.0] - 2026-12-27

### Added
- Native Windows desktop application built with Tauri 2, React, TypeScript, Tailwind CSS, Rust, and bundled SQLite.
- Strict, non-configurable **90-minute focus session** and **20-minute mandatory nap** timer state machine backed by UTC system timestamps and crash/sleep/wake recovery.
- Session cancellation with explicit confirmation dialog, recorded separately with actual elapsed duration and never mixed into completed focus time.
- Full Subject Management (add, rename, edit colour, delete with confirmation) preserving all historical session records via soft deletion and name/colour snapshots.
- Main Dashboard following the **Precision Instrument** design system (Google Stitch Direction A) with live status indicator, calibrated circular ring timer, summary telemetry strip, weekly goal bar, subject breakdown, and recent sessions.
- Dedicated Analytics page with Recharts visualizations (`7 Days`, `30 Days`, `All Time`), daily focus chart, subject distribution, weekly comparison, 12-week study consistency heatmap, and current/longest streaks.
- Locally bundled harmonic completion chimes (`focus-complete.wav` and `nap-complete.wav`) played directly by the Rust backend so audio works even when minimized.
- Native Windows desktop notifications, official Tauri autostart integration (`Launch DO Focus on Windows Startup`), window size/position persistence, single-instance guard, and NSIS/MSI installer configuration.
- Local offline-only architecture with zero accounts, zero network calls, strict CSP, and minimal capability permissions.
- Development-only accelerated testing mode (`DO_FOCUS_DEV_SCALE`, stripped in release builds).
