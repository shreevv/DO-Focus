# Governance

## Decision Model

DO Focus uses a **maintainer-led consensus** model. Technical changes are discussed openly in GitHub Issues and Pull Requests. Final approval rests with the maintainers listed in [MAINTAINERS.md](MAINTAINERS.md).

## Non-Negotiable Core Principles

Any change that alters these principles is out of scope for DO Focus:

1. Focus sessions are fixed at **90 minutes** (no pause, resume, or duration controls).
2. Recovery naps are mandatory and fixed at **20 minutes** (no skip, pause, shorten, or extend controls).
3. Cancelled sessions are tracked strictly separately from completed sessions and streaks.
4. The application remains **offline-first** with local SQLite storage and zero required accounts or telemetry.

## Release Process

- Semantic Versioning (`MAJOR.MINOR.PATCH`) is strictly followed.
- All releases are built and checksummed (`SHA256SUMS.txt`) from version tags (`v*`) via [`.github/workflows/release.yml`](.github/workflows/release.yml) across Windows x64, Windows ARM64, and macOS Apple Silicon (ARM64).
