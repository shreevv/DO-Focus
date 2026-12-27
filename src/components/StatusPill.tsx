import { cn } from "@/lib/utils";

export type VisualStatus = "ready" | "focusing" | "napping" | "completed";

const STATUS_META: Record<
  VisualStatus,
  { label: string; dot: string; bg: string; border: string; text: string }
> = {
  ready: {
    label: "Ready to focus",
    dot: "bg-accent",
    bg: "bg-surface-card",
    border: "border-line",
    text: "text-ink",
  },
  focusing: {
    label: "Focusing",
    dot: "bg-accent",
    bg: "bg-accent-muted",
    border: "border-accent/40",
    text: "text-ink",
  },
  napping: {
    label: "Mandatory rest",
    dot: "bg-warning",
    bg: "bg-warning-muted",
    border: "border-warning/40",
    text: "text-warning",
  },
  completed: {
    label: "Session completed",
    dot: "bg-success",
    bg: "bg-success-muted",
    border: "border-success/40",
    text: "text-success",
  },
};

export function StatusPill({ status, className }: { status: VisualStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <div
      role="status"
      aria-label={`Session status: ${meta.label}`}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-medium",
        meta.bg,
        meta.border,
        meta.text,
        className,
      )}
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", meta.dot)} />
      <span>{meta.label}</span>
    </div>
  );
}
