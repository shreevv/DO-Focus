import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusPill } from "@/components/StatusPill";
import { TimerRing } from "@/components/TimerRing";
import { FOCUS_DURATION_SECONDS } from "@/lib/constants";
import {
  formatClockTime,
  formatCountdown,
  formatDateHeader,
  formatGreeting,
  formatHoursMinutes,
  formatMinutesSeconds,
  formatRelativeSessionDate,
  formatShortMinutes,
  formatStreak,
} from "@/lib/format";
import type { DashboardSummary, SubjectWithStats } from "@/lib/types";
import type { TimerViewState } from "@/hooks/useTimer";

interface HomeScreenProps {
  timer: TimerViewState;
  subjects: SubjectWithStats[];
  selectedSubjectId: string;
  onSelectSubject: (id: string) => void;
  summary: DashboardSummary | null;
  onNavigateSubjects: () => void;
}

export function HomeScreen({
  timer,
  subjects,
  selectedSubjectId,
  onSelectSubject,
  summary,
  onNavigateSubjects,
}: HomeScreenProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const snap = timer.snapshot;
  const phase = snap?.phase ?? "idle";
  const now = new Date();

  const handleStart = async () => {
    if (!selectedSubjectId) {
      setActionError("Select a subject before starting a 90-minute focus session.");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await timer.startFocus(selectedSubjectId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await timer.cancelFocus();
      setCancelOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  // ---------------- STATE: SESSION COMPLETION ----------------
  if (snap?.showCompletionModal && snap.lastCompletedSession) {
    const completed = snap.lastCompletedSession;
    const napRunning = phase === "napping";
    return (
      <div className="flex h-full flex-col bg-surface">
        <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
          <div className="flex items-baseline gap-3">
            <h1 className="font-headline text-[22px] font-semibold tracking-[-0.015em] text-ink">
              Session summary
            </h1>
            <span className="text-[13px] text-ink-variant">{formatDateHeader(now)}</span>
          </div>
          <StatusPill status="completed" />
        </header>

        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8">
          <div className="flex w-full max-w-[640px] flex-col items-center gap-8">
            {/* Minimal completion ring */}
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-success/50 bg-success-muted">
              <CheckCircle2 className="h-9 w-9 text-success" strokeWidth={1.6} />
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="font-headline text-[28px] font-semibold tracking-[-0.02em] text-ink">
                90 minutes completed
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-[13px] text-ink-variant">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-card px-3 py-0.5 text-ink">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: completed.subjectColour }}
                  />
                  {completed.subjectName}
                </span>
                <span className="font-mono text-[12px] tabular-nums">
                  {formatClockTime(completed.startTime)} – {formatClockTime(completed.endTime)} · +90 min logged
                </span>
              </div>
            </div>

            {/* Updated daily metrics */}
            <div className="grid w-full grid-cols-3 divide-x divide-line rounded-md border border-line bg-surface-low">
              <div className="flex flex-col items-center gap-1 px-4 py-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Today&apos;s Focus
                </span>
                <span className="font-mono text-[20px] font-medium text-ink tabular-nums">
                  {formatHoursMinutes(summary?.todayCompletedSeconds ?? FOCUS_DURATION_SECONDS)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 px-4 py-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Completed Sessions
                </span>
                <span className="font-mono text-[20px] font-medium text-ink tabular-nums">
                  {summary?.todayCompletedSessions ?? 1}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 px-4 py-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                  Current Streak
                </span>
                <span className="font-mono text-[20px] font-medium text-ink tabular-nums">
                  {formatStreak(summary?.currentStreakDays ?? 1)}
                </span>
              </div>
            </div>

            {/* Non-skippable transition panel */}
            <div className="flex w-full flex-col items-center justify-between gap-4 rounded-md border border-warning/40 bg-warning-muted p-5 sm:flex-row">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[13px] font-medium text-warning tabular-nums">
                  {napRunning
                    ? `${formatCountdown(timer.remainingSeconds)} remaining · Mandatory 20-minute nap`
                    : "Mandatory 20-minute rest elapsed"}
                </span>
                <span className="text-[12px] text-ink-variant">
                  {napRunning
                    ? "Recovery timer is already running. Entering rest view does not skip or delay your nap."
                    : "Your recovery interval completed while the app was closed. You may begin another session."}
                </span>
              </div>
              <Button
                variant={napRunning ? "primary" : "success"}
                size="lg"
                onClick={() => void timer.dismissCompletion()}
                className="shrink-0"
              >
                <span>{napRunning ? "Enter Rest View" : "Continue to Dashboard"}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- STATE: MANDATORY 20-MIN NAP ----------------
  if (phase === "napping" && snap) {
    return (
      <div className="flex h-full flex-col bg-surface">
        <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-headline text-[20px] font-semibold tracking-[-0.015em] text-ink truncate">
              Recovery break
            </h1>
            <span className="hidden text-[13px] text-ink-variant truncate sm:inline">
              Follows completed 90m session · {snap.subjectName ?? "Deep work"}
            </span>
          </div>
          <StatusPill status="napping" />
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-8">
          <TimerRing
            progress={timer.progress}
            displayTime={formatCountdown(timer.remainingSeconds)}
            eyebrow="20m Recovery"
            caption={
              snap.endsAtMs
                ? `Unlocks ${formatClockTime(snap.endsAtMs)}`
                : "Mandatory rest"
            }
            tone="warning"
            size={308}
          />

          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-[15px] font-medium text-ink">
              Step away from the screen. Rest your eyes and mind.
            </p>
            {snap.endsAtMs && (
              <p className="font-mono text-[12px] text-ink-variant tabular-nums">
                Next focus unlocks at {formatClockTime(snap.endsAtMs)}
              </p>
            )}
            <div className="flex items-center gap-2 font-mono text-[11px] text-warning">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Mandatory 20-minute nap cannot be skipped or shortened</span>
            </div>
          </div>

          {/* Read-only cycle timeline (NO skip / NO pause / NO cancel) */}
          <div className="grid w-full max-w-[600px] grid-cols-3 divide-x divide-line rounded-md border border-line bg-surface-low">
            <div className="flex items-center gap-2.5 px-4 py-3.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" strokeWidth={1.7} />
              <div className="flex flex-col">
                <span className="text-[12px] font-medium text-ink">90m Focus</span>
                <span className="font-mono text-[11px] text-success">Completed</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 bg-warning-muted/40 px-4 py-3.5">
              <Clock className="h-4 w-4 shrink-0 text-warning" strokeWidth={1.7} />
              <div className="flex flex-col">
                <span className="text-[12px] font-medium text-ink">20m Nap</span>
                <span className="font-mono text-[11px] text-warning">In progress</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 px-4 py-3.5">
              <Radio className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.7} />
              <div className="flex flex-col">
                <span className="text-[12px] font-medium text-ink-variant">Next Session</span>
                <span className="font-mono text-[11px] text-ink-muted">Locked</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- STATE: ACTIVE 90-MIN FOCUS ----------------
  if (phase === "focusing" && snap) {
    return (
      <div className="flex h-full flex-col bg-surface">
        <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-card px-3 py-1 text-[13px] font-medium text-ink">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: snap.subjectColour ?? "#6B9AC4" }}
              />
              <span className="truncate">{snap.subjectName ?? "Focus Session"}</span>
            </span>
            {snap.startedAtMs && snap.endsAtMs && (
              <span className="hidden font-mono text-[12px] text-ink-variant tabular-nums sm:inline">
                Started {formatClockTime(snap.startedAtMs)} · Ends {formatClockTime(snap.endsAtMs)}
              </span>
            )}
          </div>
          <StatusPill status="focusing" />
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-8">
          <TimerRing
            progress={timer.progress}
            displayTime={formatCountdown(timer.remainingSeconds)}
            eyebrow="Remaining"
            caption={`${formatMinutesSeconds(timer.elapsedSeconds)} elapsed`}
            tone="accent"
            size={312}
          />

          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <span className="font-mono text-[12px] text-ink-variant">
                90 min locked · 20 min nap follows
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                Uninterruptible focus block
              </span>
            </div>

            {actionError && (
              <p className="rounded border border-error/40 bg-error-muted px-3 py-1.5 text-[12px] text-error">
                {actionError}
              </p>
            )}

            <Button
              variant="destructive"
              size="default"
              onClick={() => {
                setActionError(null);
                setCancelOpen(true);
              }}
            >
              Cancel Session
            </Button>
          </div>
        </div>

        {/* Mandatory Cancellation Confirmation Dialog */}
        <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <DialogContent>
            <DialogHeader>
              <div className="mb-1 flex h-9 w-9 items-center justify-center rounded border border-error/40 bg-error-muted text-error">
                <ShieldAlert className="h-4.5 w-4.5" strokeWidth={1.7} />
              </div>
              <DialogTitle>Cancel active session?</DialogTitle>
              <DialogDescription>
                <span className="font-mono text-ink tabular-nums">
                  {formatMinutesSeconds(timer.elapsedSeconds)}
                </span>{" "}
                elapsed will be recorded separately as <strong className="text-error">Cancelled</strong>.
                It will not count toward completed 90-minute sessions or streaks.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setCancelOpen(false)} disabled={busy}>
                Keep Focusing
              </Button>
              <Button
                variant="destructiveSolid"
                onClick={() => void handleConfirmCancel()}
                disabled={busy}
              >
                Confirm Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ---------------- STATE: IDLE / READY TO FOCUS DASHBOARD ----------------
  const todaySeconds = summary?.todayCompletedSeconds ?? 0;
  const todaySessions = summary?.todayCompletedSessions ?? 0;
  const streakDays = summary?.currentStreakDays ?? 0;
  const weeklySeconds = summary?.weeklyCompletedSeconds ?? 0;
  const weeklyGoalSessions = summary?.weeklyGoalSessions ?? 10;
  const weeklyGoalSeconds = weeklyGoalSessions * FOCUS_DURATION_SECONDS;
  const weeklyPct = Math.min(
    100,
    weeklyGoalSeconds > 0 ? Math.round((weeklySeconds / weeklyGoalSeconds) * 100) : 0,
  );
  const nextSessionIndex = String(todaySessions + 1).padStart(2, "0");
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) ?? null;

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Top Header */}
      <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="font-headline text-[22px] font-semibold tracking-[-0.015em] text-ink truncate">
            {formatGreeting(now)}
          </h1>
          <span className="hidden text-[13px] text-ink-variant sm:inline">
            {formatDateHeader(now)}
          </span>
        </div>
        <StatusPill status="ready" />
      </header>

      {/* Optional gentle notice after nap completed */}
      {snap?.napCompletedNotice && (
        <div className="flex items-center justify-between gap-4 border-b border-success/30 bg-success-muted px-6 py-2.5 text-[12px] lg:px-8">
          <span className="flex items-center gap-2 text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
            Mandatory 20-minute rest complete. You are cleared to begin your next 90-minute focus session.
          </span>
          <button
            type="button"
            onClick={() => void timer.dismissNapNotice()}
            className="font-medium text-ink-variant hover:text-ink transition-colors duration-state"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Telemetry Strip */}
      <section
        aria-label="Today's summary metrics"
        className="grid shrink-0 grid-cols-2 border-b border-line bg-surface-low md:grid-cols-4"
      >
        <div className="flex flex-col gap-1 border-b border-r border-line px-6 py-4 md:border-b-0">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-variant">
            Today&apos;s Focus
          </span>
          <span className="font-mono text-[22px] font-medium tracking-[-0.02em] text-ink tabular-nums">
            {formatHoursMinutes(todaySeconds)}
          </span>
        </div>
        <div className="flex flex-col gap-1 border-b border-line px-6 py-4 md:border-b-0 md:border-r">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-variant">
            Completed Sessions
          </span>
          <span className="font-mono text-[22px] font-medium tracking-[-0.02em] text-ink tabular-nums">
            {todaySessions}
          </span>
        </div>
        <div className="flex flex-col gap-1 border-r border-line px-6 py-4">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-variant">
            Current Streak
          </span>
          <span className="font-mono text-[22px] font-medium tracking-[-0.02em] text-ink tabular-nums">
            {formatStreak(streakDays)}
          </span>
        </div>
        <div className="flex flex-col gap-1 px-6 py-4">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-variant">
            Weekly Focus
          </span>
          <span className="font-mono text-[22px] font-medium tracking-[-0.02em] text-ink tabular-nums">
            {formatHoursMinutes(weeklySeconds)}
          </span>
        </div>
      </section>

      {/* Main Split: Central Timer (7 cols) + Telemetry & History (5 cols) */}
      <div className="grid flex-1 min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
        {/* Left: Timer Instrument */}
        <section
          aria-label="Focus session instrument"
          className="flex flex-col items-center justify-center gap-7 border-b border-line bg-surface p-8 lg:col-span-7 lg:border-b-0 lg:border-r"
        >
          <TimerRing
            progress={1}
            displayTime="90:00"
            eyebrow={`Session ${nextSessionIndex}`}
            caption="Unbreakable block"
            tone="accent"
            size={280}
          />

          <div className="flex w-full max-w-[420px] flex-col gap-3">
            {subjects.length === 0 ? (
              <div className="flex items-center justify-between gap-3 rounded border border-line bg-surface-card px-4 py-3 text-[13px]">
                <span className="text-ink-variant">Create a subject before starting focus.</span>
                <Button variant="primary" size="sm" onClick={onNavigateSubjects}>
                  Add Subject
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
                <div className="flex-1 min-w-0">
                  <Select value={selectedSubjectId} onValueChange={onSelectSubject}>
                    <SelectTrigger aria-label="Select subject">
                      <SelectValue placeholder="Choose subject">
                        {activeSubject && (
                          <span className="flex items-center gap-2.5 truncate">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: activeSubject.colour }}
                            />
                            <span className="truncate">{activeSubject.name}</span>
                          </span>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subj) => (
                        <SelectItem key={subj.id} value={subj.id}>
                          <span className="flex items-center gap-2.5">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: subj.colour }}
                            />
                            <span>{subj.name}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => void handleStart()}
                  disabled={busy || !selectedSubjectId}
                  className="shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" strokeWidth={1.5} />
                  <span>Start Focus</span>
                </Button>
              </div>
            )}

            {actionError && (
              <p className="text-center text-[12px] text-error">{actionError}</p>
            )}

            <div className="flex items-center justify-center gap-2 pt-1 text-ink-variant">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="font-mono text-[11px]">90 min focus · 20 min mandatory rest</span>
            </div>
          </div>
        </section>

        {/* Right: Weekly Target, Breakdown & Recent History */}
        <aside
          aria-label="Study telemetry and history"
          className="flex flex-col bg-surface-low lg:col-span-5 lg:overflow-y-auto"
        >
          {/* Weekly Target */}
          <section className="flex flex-col gap-3 border-b border-line p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[15px] font-semibold text-ink">Weekly target</h2>
              <span className="font-mono text-[11px] text-ink-variant tabular-nums">
                {formatHoursMinutes(weeklySeconds)} / {formatHoursMinutes(weeklyGoalSeconds)} · {weeklyPct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>
          </section>

          {/* Subject Breakdown */}
          <section className="flex flex-col gap-3 border-b border-line p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[15px] font-semibold text-ink">
                Subject breakdown
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                This week
              </span>
            </div>
            {summary && summary.weeklySubjectBreakdown.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {summary.weeklySubjectBreakdown.slice(0, 5).map((item) => (
                  <div key={item.subjectId} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: item.colour }}
                        />
                        <span className="truncate text-ink">{item.name}</span>
                        {!item.isActive && (
                          <span className="text-[11px] text-ink-muted">(archived)</span>
                        )}
                      </span>
                      <span className="font-mono text-[12px] text-ink-variant tabular-nums shrink-0">
                        {formatHoursMinutes(item.completedSeconds)}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-surface-highest">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(3, item.percentage)}%`,
                          backgroundColor: item.colour,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-ink-muted">
                No completed focus sessions recorded this week yet.
              </p>
            )}
          </section>

          {/* Recent Session History */}
          <section className="flex flex-1 flex-col gap-3 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[15px] font-semibold text-ink">Recent sessions</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-variant">
                History
              </span>
            </div>
            {summary && summary.recentSessions.length > 0 ? (
              <div className="divide-y divide-line overflow-hidden rounded border border-line bg-surface-card">
                {summary.recentSessions.map((sess) => {
                  const isCompleted = sess.status === "completed";
                  return (
                    <div
                      key={sess.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: sess.subjectColour }}
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-[13px] text-ink">{sess.subjectName}</span>
                          <span className="text-[11px] text-ink-variant tabular-nums">
                            {formatRelativeSessionDate(sess.startTime)}
                          </span>
                        </div>
                      </div>
                      <span
                        className={
                          isCompleted
                            ? "shrink-0 rounded-sm border border-line bg-surface-highest px-2 py-0.5 font-mono text-[11px] text-success tabular-nums"
                            : "shrink-0 rounded-sm border border-line bg-surface-highest px-2 py-0.5 font-mono text-[11px] text-error tabular-nums"
                        }
                      >
                        {isCompleted
                          ? "Completed · 90m"
                          : `Cancelled · ${formatShortMinutes(sess.actualDurationSeconds)}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded border border-dashed border-line bg-surface-card/40 px-4 py-8 text-center">
                <span className="text-[13px] text-ink-variant">No sessions yet</span>
                <span className="mt-1 text-[12px] text-ink-muted">
                  Complete your first 90-minute focus session to begin tracking history.
                </span>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
