import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { formatHoursMinutes, formatShortMinutes, formatStreak } from "@/lib/format";
import type { AnalyticsPayload, AnalyticsRange } from "@/lib/types";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: "week", label: "7 Days" },
  { value: "month", label: "30 Days" },
  { value: "all", label: "All Time" },
];

const HEATMAP_COLORS = ["#161A22", "#1F3347", "#315472", "#4B79A1", "#6B9AC4"] as const;

export default function AnalyticsScreen() {
  const [range, setRange] = useState<AnalyticsRange>("week");
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void api
      .getAnalytics(range)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-[64px] shrink-0 items-center justify-between gap-4 border-b border-line px-6 lg:px-8">
        <div className="flex items-baseline gap-3">
          <h1 className="font-headline text-[22px] font-semibold tracking-[-0.015em] text-ink">
            Analytics
          </h1>
          <span className="hidden text-[13px] text-ink-variant sm:inline">
            Completed 90m blocks &amp; consistency
          </span>
        </div>

        {/* Segmented Range Toggle */}
        <div
          role="tablist"
          aria-label="Analytics time range"
          className="flex items-center rounded border border-line bg-surface-low p-0.5"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={range === opt.value}
              onClick={() => setRange(opt.value)}
              className={cn(
                "rounded-sm px-3 py-1 text-[12px] font-medium transition-colors duration-state",
                range === opt.value
                  ? "bg-surface-high text-ink"
                  : "text-ink-variant hover:text-ink",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-4 lg:px-8">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-4">
          {error && (
            <p className="rounded border border-error/40 bg-error-muted px-4 py-2 text-[12px] text-error">
              {error}
            </p>
          )}

          {/* KPI Summary Strip (strict Completed vs Cancelled separation) */}
          <section className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-low md:grid-cols-5 md:divide-x md:divide-y-0">
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                Completed Hours
              </span>
              <span className="font-mono text-[19px] font-medium text-ink tabular-nums">
                {formatHoursMinutes(data?.totalCompletedSeconds ?? 0)}
              </span>
              <span className="text-[11px] text-ink-muted">90m blocks only</span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-line px-4 py-3 md:border-l-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                Completed Sessions
              </span>
              <span className="font-mono text-[19px] font-medium text-success tabular-nums">
                {data?.totalCompletedSessions ?? 0}
              </span>
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                Today {formatHoursMinutes(data?.todayCompletedSeconds ?? 0)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 bg-error-muted/25 px-4 py-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-error/90">
                Cancelled (Separate)
              </span>
              <span className="font-mono text-[19px] font-medium text-error tabular-nums">
                {data?.cancelledSessions ?? 0}
              </span>
              <span className="font-mono text-[11px] text-ink-variant tabular-nums">
                {formatShortMinutes(data?.cancelledFocusSeconds ?? 0)} elapsed
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-line px-4 py-3 md:border-l-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                Current Streak
              </span>
              <span className="font-mono text-[19px] font-medium text-ink tabular-nums">
                {formatStreak(data?.currentStreakDays ?? 0)}
              </span>
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                30d {formatHoursMinutes(data?.monthlyCompletedSeconds ?? 0)}
              </span>
            </div>
            <div className="col-span-2 flex flex-col gap-0.5 px-4 py-3 md:col-span-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                Longest Streak
              </span>
              <span className="font-mono text-[19px] font-medium text-ink tabular-nums">
                {formatStreak(data?.longestStreakDays ?? 0)}
              </span>
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                {data?.activeDaysLast84 ?? 0} / 84 active days
              </span>
            </div>
          </section>

          {/* Charts Row 1: Daily Focus + Subject Distribution */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Daily Focus Time Bar Chart */}
            <section className="flex flex-col gap-3 rounded-md border border-line bg-surface-card p-4 lg:col-span-7">
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline text-[14px] font-semibold text-ink">
                  Daily focus time
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Completed 90m blocks (hours)
                </span>
              </div>
              <div className="h-[188px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data?.dailySeries ?? []}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#1E2430" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#7D8496", fontSize: 11, fontFamily: "Spline Sans Mono" }}
                      axisLine={{ stroke: "#2B3240" }}
                      tickLine={false}
                      interval={range === "week" ? 0 : "preserveStartEnd"}
                    />
                    <YAxis
                      tick={{ fill: "#7D8496", fontSize: 11, fontFamily: "Spline Sans Mono" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals
                    />
                    <Tooltip
                      cursor={{ fill: "#1F2633", opacity: 0.5 }}
                      contentStyle={{
                        backgroundColor: "#1A202B",
                        border: "1px solid #2B3240",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "#DFE5F7",
                      }}
                      formatter={(value: number, _name: string, item: { payload?: { completedSessions?: number; cancelledSessions?: number } }) => [
                        `${value.toFixed(1)}h (${item.payload?.completedSessions ?? 0} completed)`,
                        "Focus",
                      ]}
                    />
                    <Bar
                      dataKey="completedHours"
                      fill="#6B9AC4"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Subject Distribution */}
            <section className="flex flex-col gap-3 rounded-md border border-line bg-surface-card p-4 lg:col-span-5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline text-[14px] font-semibold text-ink">
                  Subject distribution
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant tabular-nums">
                  {formatHoursMinutes(data?.totalCompletedSeconds ?? 0)} total
                </span>
              </div>

              {data && data.subjectDistribution.length > 0 ? (
                <div className="flex flex-col gap-2.5 pt-0.5">
                  {data.subjectDistribution.map((item) => (
                    <div key={item.subjectId} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.colour }}
                          />
                          <span className="truncate text-ink">{item.name}</span>
                          {!item.isActive && (
                            <span className="text-[11px] text-ink-muted">(archived)</span>
                          )}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-ink-variant tabular-nums">
                          {formatHoursMinutes(item.completedSeconds)} · {item.percentage.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(2, item.percentage)}%`,
                            backgroundColor: item.colour,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center text-center text-[12px] text-ink-muted">
                  Complete focus sessions to populate subject distribution.
                </div>
              )}
            </section>
          </div>

          {/* Charts Row 2: Weekly Comparison + 12-Week Study Consistency Heatmap */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Weekly Comparison */}
            <section className="flex flex-col gap-3 rounded-md border border-line bg-surface-card p-4 lg:col-span-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline text-[14px] font-semibold text-ink">
                  Weekly comparison
                </h2>
                <div className="flex items-center gap-3 font-mono text-[10px] text-ink-variant">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-accent" />
                    This week
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[#3A4354]" />
                    Last week
                  </span>
                </div>
              </div>
              <div className="h-[164px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data?.weeklyComparison ?? []}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#1E2430" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: "#7D8496", fontSize: 11, fontFamily: "Spline Sans Mono" }}
                      axisLine={{ stroke: "#2B3240" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#7D8496", fontSize: 11, fontFamily: "Spline Sans Mono" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "#1F2633", opacity: 0.45 }}
                      contentStyle={{
                        backgroundColor: "#1A202B",
                        border: "1px solid #2B3240",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "#DFE5F7",
                      }}
                      formatter={(val: number, name: string) => [
                        `${val.toFixed(1)}h`,
                        name === "thisWeekHours" ? "This week" : "Last week",
                      ]}
                    />
                    <Bar dataKey="lastWeekHours" fill="#3A4354" radius={[2, 2, 0, 0]} maxBarSize={16} />
                    <Bar dataKey="thisWeekHours" fill="#6B9AC4" radius={[2, 2, 0, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 12-Week Study Consistency Heatmap */}
            <section className="flex flex-col justify-between gap-3 rounded-md border border-line bg-surface-card p-4 lg:col-span-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline text-[14px] font-semibold text-ink">
                  Study consistency
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Last 12 weeks
                </span>
              </div>

              <div className="grid grid-cols-12 gap-1.5" role="grid" aria-label="12-week consistency heatmap">
                {(data?.consistencyHeatmap ?? []).map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.completedSessions} completed session${cell.completedSessions === 1 ? "" : "s"}`}
                    className="h-3.5 w-full rounded-[3px] border border-line-subtle"
                    style={{
                      backgroundColor:
                        HEATMAP_COLORS[Math.min(4, Math.max(0, cell.level))],
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>Completed 90-minute sessions per day</span>
                <div className="flex items-center gap-1">
                  <span>Less</span>
                  {HEATMAP_COLORS.map((hex, i) => (
                    <span
                      key={i}
                      className="h-2.5 w-2.5 rounded-[2px] border border-line-subtle"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
