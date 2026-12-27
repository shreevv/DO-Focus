---
name: "DO Focus — Precision Instrument"
description: "Architectural dark-mode desktop design system with hairline telemetry grids and cool slate-blue accents."
source: "Extracted from Google Stitch project DO Focus (projects/7229223389959861425) — Direction A"
---

## Overview

DO Focus (**Precision Instrument**) is an architectural, offline-first Windows desktop productivity interface built around an unbreakable **90-minute deep focus session** and a **mandatory 20-minute nap**. It pairs deep obsidian surfaces with crisp `1px` hairline dividers, tabular monospace telemetry, and a finely calibrated circular ring timer as the central instrument.

Visual direction selected from 2 Stitch explorations:
- **Direction A — Precision Instrument** *(Selected)*: Structured `216px` left sidebar, calibrated circular ring timer, hairline telemetry grid, cool steel-blue accent (`#6B9AC4`), `Archivo` / `Commissioner` / `Spline Sans Mono`. Aligns cleanly with precision desktop tools (Linear, Raycast, macOS native utilities) while establishing an original DO Focus identity.
- **Direction B — Monolithic Calm** *(Explored & archived for comparison)*: Top horizontal rail, horizon-arc timer, warm charcoal surfaces, sand-amber accent (`#C49A6C`), `Crimson Pro` serif headings.

## Colors

Deep neutral obsidian surfaces (`#0C0E13` to `#1F2633`) eliminate halation and keep focus on the timer instrument. A restrained cool steel-blue (`#6B9AC4`) marks the primary action and active focus state, while semantic tones cleanly distinguish completed sessions (`#68A883`), mandatory rest (`#C99A5B`), and cancelled entries (`#EE7D77`).

```yaml
colors:
  accent: "#6B9AC4"
  accent-hover: "#7DABD4"
  on-accent: "#0C0E13"
  accent-muted: "#203042"
  success: "#68A883"
  on-success: "#0C1812"
  success-muted: "#13221A"
  warning: "#C99A5B"
  on-warning: "#1E1608"
  warning-muted: "#261E13"
  error: "#EE7D77"
  on-error: "#490106"
  error-muted: "#2A1617"
  subject-arch: "#6B9AC4"
  subject-math: "#8B95C9"
  subject-read: "#73A580"
  subject-rust: "#C48B6B"
  subject-writing: "#9E8FB2"
  subject-design: "#6DA6A8"
  dark:
    background: "#0C0E13"
    on-background: "#DFE5F7"
    surface: "#0C0E13"
    surface-container-low: "#10131A"
    surface-container: "#161A22"
    surface-container-high: "#1A202B"
    surface-container-highest: "#1F2633"
    on-surface: "#DFE5F7"
    on-surface-variant: "#A5ABBC"
    on-surface-muted: "#7D8496"
    outline: "#6F7585"
    outline-variant: "#2B3240"
    outline-subtle: "#1E2430"
```

## Typography

All font families are bundled locally via `@fontsource` packages so DO Focus works **100% offline** with zero Google Fonts requests.

- **Archivo** (`@fontsource/archivo`): Crisp grotesque clarity for headings, navigation brand, and section titles.
- **Commissioner** (`@fontsource/commissioner`): Clean neutral legibility for body copy, controls, labels, and tables.
- **Spline Sans Mono** (`@fontsource/spline-sans-mono`): Tabular numerals (`font-variant-numeric: tabular-nums`) for the `90:00` / `20:00` timer, timestamps, KPI metrics, and telemetry badges.

```yaml
typography:
  display-timer:
    fontFamily: "Spline Sans Mono"
    fontSize: 64px
    fontWeight: 500
    lineHeight: 68px
    letterSpacing: -2px
  display-timer-compact:
    fontFamily: "Spline Sans Mono"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -1.5px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.15px
  title-sm:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 17px
    letterSpacing: 0px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.4px
  metric-lg:
    fontFamily: "Spline Sans Mono"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: -0.4px
```

## Layout & Spacing

Optimized for Windows desktop screens (`1280x800` baseline, gracefully scaling down to `920x640` compact windows and up to `1920x1080+`):

- **Left Sidebar (`216px` fixed, collapsing gracefully to compact `64px` rail under `900px`):** Brand mark (`DO Focus`), 4 primary destinations (`Home`, `Subjects`, `Analytics`, `Settings`), bottom status capsule (live active timer indicator when navigating away from Home!) and offline badge.
- **Main Content Area:** Flat `surface` (`#0C0E13`) with `24px–32px` padding and hairline `1px` `outline-variant` (`#2B3240`) separators dividing structural zones.
- **4px / 8px Spacing Scale:**

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
```

## Elevation & Depth

Flat tonal layering with `1px` hairline `outline-variant` borders and **zero drop shadows or heavy glassmorphism**. Depth comes purely from stepping surface tones:
- Level 0 (Canvas): `#0C0E13`
- Level 1 (Sidebar / Panel): `#10131A`
- Level 2 (Card / Table container): `#161A22`
- Level 3 (Hover / Active row / Input): `#1A202B`
- Level 4 (Selected item / Modal surface): `#1F2633`

## Shapes

Sharp, architectural corners (`4px` to `8px`) with pill badges (`9999px`) reserved strictly for status indicators:

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 10px
  full: 9999px
```

## Component Patterns

- **Circular Instrument Timer:** `260px`–`300px` diameter SVG ring with `60` fine radial tick marks (subtle `#2B3240`, highlighted every 5th tick), `2px` hairline track, `3.5px` crisp progress arc (`#6B9AC4` focus, `#C99A5B` mandatory nap, `#68A883` completed), tabular `Spline Sans Mono` countdown inside. Never uses glow filters or busy animations when idle.
- **Status Pills:** `9999px` pill, `6px` dot + concise label:
  - Ready to focus: neutral `#1A202B` bg, `#A5ABBC` text/dot
  - Focusing: `#203042` bg, `#6B9AC4` dot, `#DFE5F7` text
  - Mandatory rest: `#261E13` bg, `#C99A5B` dot & text
  - Session completed: `#13221A` bg, `#68A883` dot & text
- **Primary Button (`Start Focus`):** Solid `#6B9AC4` background, `#0C0E13` text, `6px` radius, `font-weight: 600`, hover `#7DABD4`.
- **Secondary / Ghost Button:** Transparent or `#161A22` bg, `1px` `#2B3240` border, `#DFE5F7` text, hover `#1A202B`.
- **Cancel Session Button:** Subtle `#161A22` bg, `1px` `#2B3240` border, `#EE7D77` text on hover with `#2A1617` muted fill — always requires confirmation modal.
- **Locked Protocol Notice:** Subtle monospace badge showing lock icon + `90 min focus · 20 min mandatory rest` (strictly read-only).
- **Modals / Confirmation Dialogs:** Centered flat `#161A22` panel with `1px` `#2B3240` border, darkened `#0C0E13/80` backdrop (no heavy blur), explicit Cancel vs Confirm actions.
- **Charts (Recharts):** Hairline `#1E2430` horizontal gridlines, muted `#7D8496` mono axis ticks, solid restrained bars (`#6B9AC4` completed, `#EE7D77` cancelled strictly separated), crisp `#1A202B` bordered tooltip.

## Motion & Micro-interaction

Immediate, mechanical state transitions (`120ms ease-out`) on interactive controls. No decorative loops or pulsing indicators when idle. All transitions respect `prefers-reduced-motion: reduce` and pause when `document.hidden`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
```

## Iconography & Brand Mark

- Crisp `lucide-react` stroke icons (`1.5px` stroke width). Zero emoji icons anywhere.
- **DO Focus Brand Mark:** Minimal geometric rounded-square aperture containing a sharp 90-degree quadrant arc (`270°` dark track + `90°` steel-blue active quadrant + center datum dot) representing the disciplined 90-minute focus instrument.

## Voice & Content Strategy

Terse, factual, and unhurried. Sentence case for headings and labels, tabular numerals for all durations and counts, and unmistakable separation between **Completed (90m)** and **Cancelled (actual elapsed)** records.
