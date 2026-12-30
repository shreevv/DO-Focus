# Third-Party Notices

DO Focus is released under the [MIT License](LICENSE). It incorporates the following open-source libraries, fonts, and runtimes (complete machine-readable inventory available in [`packaging/sbom.spdx.json`](packaging/sbom.spdx.json)):

## Direct Frontend Dependencies
| Package | License | Purpose |
| --- | --- | --- |
| `react`, `react-dom` | MIT | UI rendering |
| `@tauri-apps/api`, `@tauri-apps/plugin-autostart`, `@tauri-apps/plugin-notification` | Apache-2.0 OR MIT | Desktop IPC, startup, notifications |
| `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-slider`, `@radix-ui/react-switch` | MIT | Accessible UI primitives |
| `recharts` | MIT | Analytics visualizations |
| `lucide-react` | ISC | Stroke iconography |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Apache-2.0 / MIT | Styling utilities |
| `tailwindcss` | MIT | Utility CSS framework |

## Bundled Offline Fonts
| Font Family | License |
| --- | --- |
| `@fontsource/archivo` | SIL Open Font License 1.1 (OFL-1.1) |
| `@fontsource/commissioner` | SIL Open Font License 1.1 (OFL-1.1) |
| `@fontsource/spline-sans-mono` | SIL Open Font License 1.1 (OFL-1.1) |

## Direct Rust Backend Crates
| Crate | License | Purpose |
| --- | --- | --- |
| `tauri`, `tauri-build`, `tauri-plugin-autostart`, `tauri-plugin-notification`, `tauri-plugin-window-state`, `tauri-plugin-single-instance` | Apache-2.0 OR MIT | Native desktop shell & OS integrations |
| `rusqlite` (bundled SQLite) | MIT (SQLite is Public Domain) | Offline local persistence |
| `rodio` | MIT OR Apache-2.0 | Native WAV chime playback |
| `chrono`, `uuid`, `serde`, `serde_json`, `thiserror` | MIT OR Apache-2.0 | Timestamps, IDs, serialization, errors |
| `winreg` (Windows only) | MIT | Windows Task Manager StartupApproved integration |

## Audio Assets
- `src-tauri/assets/audio/focus-complete.wav` and `nap-complete.wav` are original harmonic chimes synthesized specifically for DO Focus (MIT License).
