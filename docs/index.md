# DO Focus Documentation

**DO Focus** is a lightweight, offline-first desktop productivity application built around an unbreakable **90-minute deep focus session** followed by a **mandatory 20-minute recovery nap**.

![DO Focus Banner](banner.png)

## Quick Links

- [Download Latest Release (`v1.0.2`)](https://github.com/shreevv/DO-Focus/releases/latest)
- [Installation Guide](installation.md) — Windows x64, Windows ARM64, and macOS Apple Silicon
- [Configuration & Protocol](configuration.md) — what is configurable and what is permanently locked
- [Architecture & Benchmarks](architecture.md) — Tauri 2, Rust, SQLite, audio, and measured latency
- [FAQ](faq.md) — SmartScreen, Gatekeeper, Task Manager, and data location
- [Roadmap](roadmap.md) — planned non-breaking improvements

## Core Protocol

| Phase | Duration | Actions Allowed |
| --- | --- | --- |
| **Deep Focus** | Exactly `90 minutes` (`5400s`) | Continue or Cancel (confirmation required, tracked separately) |
| **Mandatory Nap** | Exactly `20 minutes` (`1200s`) | Wait for completion (no pause, skip, shorten, or extend) |
