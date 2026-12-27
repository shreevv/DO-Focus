# Contributing to DO Focus

Thank you for your interest in contributing to **DO Focus**.

## Core Product Contract

DO Focus is built around one unbreakable protocol:

- **90-minute focus session** (no pause, no resume, no editable duration)
- **20-minute mandatory rest/nap** (no skip, no pause, no shorten/extend)

Pull requests that weaken, bypass, or make these durations configurable in production builds will not be accepted.

## Development Workflow

1. Fork the repository and create a feature branch from `main`.
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Run the app in development mode:
   ```powershell
   npm run tauri dev
   ```
4. For accelerated local timer testing only (stripped in release builds):
   ```powershell
   $env:DO_FOCUS_DEV_SCALE="180"
   npm run tauri dev
   ```
5. Run all checks before opening a PR:
   ```powershell
   npm run typecheck
   npm test
   npm run build
   cargo test --manifest-path src-tauri/Cargo.toml
   ```

## Style & Design Guidelines

- Follow the tokens, typography, and flat hairline-border conventions in [DESIGN.md](DESIGN.md).
- Avoid remote fonts, remote audio assets, telemetry, or network calls. DO Focus must remain offline-first.
- Keep timer logic authoritative in the Rust backend using UTC system timestamps.
- Ensure every new database migration is versioned and never deletes historical session records.
- Avoid emoji icons; use `lucide-react`.

## Reporting Bugs & Suggesting Features

Use the issue templates under `.github/ISSUE_TEMPLATE/` and include your Windows version, DO Focus version, and exact reproduction steps.
