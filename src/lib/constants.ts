/**
 * Non-negotiable DO Focus protocol constants.
 * Mirrors compile-time Rust constants in src-tauri/src/constants.rs.
 * Never expose controls that modify these durations.
 */
export const FOCUS_DURATION_SECONDS = 90 * 60; // 5400 seconds (exact 90 minutes)
export const NAP_DURATION_SECONDS = 20 * 60; // 1200 seconds (exact 20 minutes)

export const SUBJECT_PALETTE = [
  { name: "Steel Blue", value: "#6B9AC4" },
  { name: "Warm Rust", value: "#C48B6B" },
  { name: "Muted Indigo", value: "#8B95C9" },
  { name: "Sage Green", value: "#73A580" },
  { name: "Slate Plum", value: "#9E8FB2" },
  { name: "Mineral Teal", value: "#6DA6A8" },
  { name: "Ochre Sand", value: "#C99A5B" },
  { name: "Dusty Rose", value: "#B87D8B" },
] as const;
