import { BarChart3, CircleDot, Layers, Moon, SlidersHorizontal } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { cn } from "@/lib/utils";
import { formatCountdown } from "@/lib/format";
import type { NavRoute, TimerPhase } from "@/lib/types";

interface SidebarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  phase: TimerPhase;
  remainingSeconds: number;
  devScaleActive: boolean;
  platform?: string;
}

const NAV_ITEMS: { id: NavRoute; label: string; icon: typeof CircleDot }[] = [
  { id: "home", label: "Home", icon: CircleDot },
  { id: "subjects", label: "Subjects", icon: Layers },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  phase,
  remainingSeconds,
  devScaleActive,
  platform,
}: SidebarProps) {
  const osLabel = platform === "macos" ? "macOS" : platform === "linux" ? "Linux" : "Windows";
  return (
    <aside className="flex h-full w-[64px] shrink-0 flex-col justify-between border-r border-line bg-surface-low py-5 px-2.5 lg:w-[216px] lg:px-4">
      <div className="flex flex-col gap-7">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="flex items-center justify-center gap-3 rounded px-1.5 py-1 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent lg:justify-start"
          aria-label="DO Focus home"
        >
          <BrandMark size={24} />
          <span className="hidden font-headline text-[16px] font-semibold tracking-[-0.015em] text-ink lg:inline">
            DO Focus
          </span>
        </button>

        {/* Primary nav */}
        <nav aria-label="Primary" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            const HomeIcon =
              item.id === "home" && phase === "napping" ? Moon : Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? "page" : undefined}
                title={item.label}
                className={cn(
                  "flex h-9 items-center justify-center gap-3 rounded border px-2 text-[12px] font-medium transition-colors duration-state ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent lg:justify-start lg:px-3",
                  isActive
                    ? "border-line bg-surface-high text-ink"
                    : "border-transparent text-ink-variant hover:bg-surface-card hover:text-ink",
                )}
              >
                <HomeIcon
                  className={cn(
                    "h-[17px] w-[17px] shrink-0",
                    isActive
                      ? item.id === "home" && phase === "napping"
                        ? "text-warning"
                        : "text-accent"
                      : "text-ink-variant",
                  )}
                  strokeWidth={1.6}
                />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active session jump pill when viewing another tab */}
        {phase !== "idle" && activeRoute !== "home" && (
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className={cn(
              "hidden flex-col gap-1 rounded border p-2.5 text-left transition-colors duration-state lg:flex",
              phase === "napping"
                ? "border-warning/40 bg-warning-muted hover:border-warning/60"
                : "border-accent/40 bg-accent-muted hover:border-accent/60",
            )}
          >
            <span
              className={cn(
                "flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em]",
                phase === "napping" ? "text-warning" : "text-accent",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  phase === "napping" ? "bg-warning" : "bg-accent",
                )}
              />
              {phase === "napping" ? "Mandatory rest" : "Focusing"}
            </span>
            <span className="font-mono text-[18px] font-medium leading-6 text-ink tabular-nums">
              {formatCountdown(remainingSeconds)}
            </span>
            <span className="text-[11px] text-ink-variant">Return to timer</span>
          </button>
        )}
      </div>

      {/* Offline Vault Footer */}
      <div className="flex flex-col gap-1.5 border-t border-line pt-4 lg:px-1.5">
        <div className="flex items-center justify-center lg:justify-between">
          <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink-variant lg:inline">
            {devScaleActive ? "Dev Scale" : "Local Vault"}
          </span>
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              devScaleActive ? "bg-warning" : "bg-success",
            )}
            title={
              devScaleActive
                ? "Development accelerated timer mode active"
                : "Local SQLite offline storage active"
            }
          />
        </div>
        <span className="hidden text-[11px] text-ink-muted lg:inline">
          {osLabel} · Offline-first
        </span>
      </div>
    </aside>
  );
}
