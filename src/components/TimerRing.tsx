import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface TimerRingProps {
  /** Fraction from 0.0 (empty) to 1.0 (full remaining arc). */
  progress: number;
  /** Formatted countdown string e.g. "90:00", "62:14", "14:32". */
  displayTime: string;
  /** Small uppercase mono label above the countdown. */
  eyebrow: string;
  /** Small mono label below the countdown. */
  caption: string;
  /** Accent tone matching active DO Focus state. */
  tone?: "accent" | "warning" | "success";
  /** Ring diameter in pixels. */
  size?: number;
}

const TONE_HEX = {
  accent: "#6B9AC4",
  warning: "#C99A5B",
  success: "#68A883",
} as const;

const TONE_TEXT = {
  accent: "text-accent",
  warning: "text-warning",
  success: "text-success",
} as const;

export function TimerRing({
  progress,
  displayTime,
  eyebrow,
  caption,
  tone = "accent",
  size = 276,
}: TimerRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = 108;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - clamped);
  const strokeColor = TONE_HEX[tone];

  // Precompute 60 precision instrument ticks once.
  const ticks = useMemo(() => {
    const out: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
    const cx = 138;
    const cy = 138;
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const angle = ((i * 6 - 90) * Math.PI) / 180;
      const outer = 131;
      const inner = major ? 123 : 127;
      out.push({
        x1: cx + outer * Math.cos(angle),
        y1: cy + outer * Math.sin(angle),
        x2: cx + inner * Math.cos(angle),
        y2: cy + inner * Math.sin(angle),
        major,
      });
    }
    return out;
  }, []);

  return (
    <div
      className="relative flex select-none items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg className="h-full w-full" viewBox="0 0 276 276" fill="none" aria-hidden="true">
        {/* Outer hairline calibrated bezel */}
        <circle cx="138" cy="138" r="122" stroke="#2B3240" strokeWidth="1" />
        {/* 60 radial precision ticks */}
        {ticks.map((t, idx) => (
          <line
            key={idx}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? "#525A6B" : "#242A36"}
            strokeWidth={t.major ? "1.25" : "0.75"}
          />
        ))}
        {/* Inner instrument track */}
        <circle cx="138" cy="138" r={r} stroke="#1F2633" strokeWidth="3.5" />
        {/* Crisp progress arc (no drop shadow / no neon glow) */}
        <circle
          cx="138"
          cy="138"
          r={r}
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
          transform="rotate(-90 138 138)"
        />
      </svg>

      {/* Digital readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-6 text-center">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-variant">
          {eyebrow}
        </span>
        <div
          className={cn(
            "font-mono font-medium tracking-[-0.04em] text-ink tabular-nums",
            size >= 290 ? "text-[66px] leading-[70px]" : "text-[56px] leading-[60px]",
          )}
        >
          {displayTime}
        </div>
        <span
          className={cn(
            "font-mono text-[11px] font-medium uppercase tracking-[0.06em]",
            TONE_TEXT[tone],
          )}
        >
          {caption}
        </span>
      </div>
    </div>
  );
}
