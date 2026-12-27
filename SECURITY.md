# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |

## Security Model

DO Focus is designed with a minimal local attack surface:

- **Offline-only:** No accounts, cloud sync, telemetry, analytics beacons, or outbound network requests.
- **Minimal Tauri capabilities:** Filesystem, shell, and HTTP plugins are intentionally disabled for the frontend.
- **Strict CSP:** Only local bundled assets and Tauri IPC calls are permitted.
- **Parameterized SQL:** All SQLite queries use bound parameters via `rusqlite`.
- **No secrets:** No API keys, tokens, or credentials are bundled in or read by the application.

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public issue containing exploit details.

Instead, report it privately via GitHub Security Advisories (**Security → Report a vulnerability** on this repository). Include:

- A clear description of the issue and potential impact.
- Exact steps to reproduce.
- The DO Focus and Windows versions tested.

We aim to acknowledge reports within 72 hours and provide a fix or mitigation plan as quickly as possible.
