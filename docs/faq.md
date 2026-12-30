# Frequently Asked Questions

## Why can't I pause a session or skip the 20-minute nap?
That is the core purpose of DO Focus. The 90-minute focus block and 20-minute recovery nap are compile-time constants inspired by ultradian deep-work cycles. If an emergency interrupts your focus session, you can cancel it via confirmation — its elapsed time is recorded separately as `cancelled`.

## Why does Windows Task Manager show ~25 MB under `DO Focus` and separate `WebView2` processes?
Windows 11 Task Manager groups Microsoft Edge WebView2 helper subprocesses (browser host, renderer, GPU, utility, crashpad) separately under **WebView2 Manager / Microsoft Edge WebView2** instead of nesting them under Tauri's `DO Focus` host row. The `DO Focus` host itself uses ~25.8 MB RAM and near-0% CPU. To inspect the combined parent-child tree, use **Microsoft Process Explorer**.

## Why does Windows SmartScreen or macOS Gatekeeper warn on first launch?
DO Focus `v1.0.x` open-source binaries are currently unsigned / unnotarized (no commercial EV/Apple Developer certificate yet). You can verify file integrity against `SHA256SUMS.txt` on the release page and inspect all source code and GitHub Actions build logs.

## Does DO Focus send any data over the internet?
No. All fonts, icons, audio chimes, and SQLite storage are bundled locally. Zero accounts, telemetry, or network calls exist.

## What happens if I delete a subject?
Deleting a subject archives it (`is_active = 0`) so it disappears from the focus selector while keeping every past completed and cancelled session intact in History and Analytics.

## Will uninstalling or upgrading erase my session history?
No. Your SQLite database resides in your user app-data directory (`%APPDATA%\com.dofocus.app\do_focus.db` on Windows, `~/Library/Application Support/com.dofocus.desktop/do_focus.db` on macOS) and is preserved across upgrades.
