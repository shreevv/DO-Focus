# Changelog

See the canonical changelog in the repository root: [CHANGELOG.md](https://github.com/shreevv/DO-Focus/blob/main/CHANGELOG.md).

## Latest: `v1.0.2` (2026-12-30)
- Persistent Windows Task Manager **Startup apps** integration (`HKCU\...\Run` + `StartupApproved\Run`) and NSIS lifecycle hooks.
- Consistent Windows PE `VERSIONINFO` (`CompanyName = DO Focus`, `LegalCopyright`).
- Leaner WebView2 `additionalBrowserArgs` reducing live child RAM from `381.1 MB` to `353.7 MB`.

## `v1.0.1` (2026-12-28)
- Added native **Windows ARM64** (`windows-11-arm`) and **macOS Apple Silicon ARM64** (`macos-15`, `-C target-cpu=apple-m1`) release builds.
- Added SQLite memory cap (`PRAGMA temp_store = MEMORY; PRAGMA cache_size = -2000;`), Apple HIG `icon.icns`, and macOS Dock `Reopen` handler.

## `v1.0.0` (2026-12-27)
- Initial stable release built from Google Stitch **Precision Instrument** designs.
