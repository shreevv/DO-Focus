import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { FOCUS_DURATION_SECONDS, NAP_DURATION_SECONDS } from "@/lib/constants";
import type { TimerSnapshot } from "@/lib/types";

export interface TimerViewState {
  snapshot: TimerSnapshot | null;
  remainingSeconds: number;
  elapsedSeconds: number;
  progress: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  startFocus: (subjectId: string) => Promise<void>;
  cancelFocus: () => Promise<void>;
  dismissCompletion: () => Promise<void>;
  dismissNapNotice: () => Promise<void>;
}

/** Computes display metrics purely from authoritative backend UTC timestamps. */
function computeMetrics(snap: TimerSnapshot, clockOffsetMs: number) {
  if (snap.phase === "idle" || snap.startedAtMs === null || snap.endsAtMs === null) {
    return {
      remainingSeconds: FOCUS_DURATION_SECONDS,
      elapsedSeconds: 0,
      progress: 1,
    };
  }
  const nowMs = Date.now() + clockOffsetMs;
  const totalWallMs = Math.max(1, snap.endsAtMs - snap.startedAtMs);
  const remWallMs = Math.max(0, snap.endsAtMs - nowMs);
  const ratio = Math.max(0, Math.min(1, remWallMs / totalWallMs));
  const protocolTotal =
    snap.phase === "focusing" ? snap.focusDurationSeconds : snap.napDurationSeconds;
  const remainingSeconds = Math.ceil(ratio * protocolTotal);
  const elapsedSeconds = Math.max(0, protocolTotal - remainingSeconds);
  return {
    remainingSeconds: Math.min(protocolTotal, remainingSeconds),
    elapsedSeconds,
    progress: ratio,
  };
}

/**
 * Event-driven, battery-conscious timer hook:
 * - Zero timers run when `idle`.
 * - Zero timers run when the window/document is hidden/minimized.
 * - Single second-aligned `setTimeout` ticks only while actively focusing/napping and visible.
 * - Re-syncs authoritatively with Rust backend on visibilitychange / window focus / deadline hit.
 */
export function useTimer(onDataMutated?: () => void): TimerViewState {
  const [snapshot, setSnapshot] = useState<TimerSnapshot | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);

  const applySnapshot = useCallback(
    (next: TimerSnapshot) => {
      setClockOffsetMs(next.serverNowMs - Date.now());
      setSnapshot(next);
      setError(null);
      if (prevPhaseRef.current && prevPhaseRef.current !== next.phase) {
        onDataMutated?.();
      }
      prevPhaseRef.current = next.phase;
    },
    [onDataMutated],
  );

  const refresh = useCallback(async () => {
    try {
      const snap = await api.getTimerState();
      applySnapshot(snap);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  // Initial load & subscribe to push events from Rust scheduler.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    void refresh();
    void api.onTimerStateChanged((snap) => {
      if (!cancelled) applySnapshot(snap);
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [refresh, applySnapshot]);

  // Visibility & focus awareness: pause CSS transitions when hidden, re-sync when visible.
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      document.documentElement.classList.toggle("is-hidden", hidden);
      if (!hidden) {
        setTick((t) => t + 1);
        void refresh();
      }
    };
    const onFocus = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  // Second-aligned single setTimeout strictly while active & visible.
  useEffect(() => {
    if (!snapshot || snapshot.phase === "idle" || !snapshot.endsAtMs) return;
    if (document.hidden) return;

    const nowMs = Date.now() + clockOffsetMs;
    const remMs = snapshot.endsAtMs - nowMs;
    if (remMs <= 0) {
      void refresh();
      return;
    }

    const totalWall = Math.max(1, snapshot.endsAtMs - (snapshot.startedAtMs ?? snapshot.endsAtMs));
    const protocolTotal =
      snapshot.phase === "focusing" ? FOCUS_DURATION_SECONDS : NAP_DURATION_SECONDS;
    const msPerProtocolSec = Math.max(100, Math.min(1000, totalWall / protocolTotal));
    const nextDelay = Math.min(remMs + 40, Math.max(120, Math.ceil(msPerProtocolSec)));

    const id = window.setTimeout(() => {
      setTick((t) => t + 1);
    }, nextDelay);

    return () => window.clearTimeout(id);
  }, [snapshot, clockOffsetMs, tick, refresh]);

  const startFocus = useCallback(
    async (subjectId: string) => {
      const snap = await api.startFocusSession(subjectId);
      applySnapshot(snap);
      onDataMutated?.();
    },
    [applySnapshot, onDataMutated],
  );

  const cancelFocus = useCallback(async () => {
    const res = await api.cancelFocusSession();
    applySnapshot(res.timer);
    onDataMutated?.();
  }, [applySnapshot, onDataMutated]);

  const dismissCompletion = useCallback(async () => {
    const snap = await api.dismissCompletionModal();
    applySnapshot(snap);
  }, [applySnapshot]);

  const dismissNapNotice = useCallback(async () => {
    const snap = await api.dismissNapNotice();
    applySnapshot(snap);
  }, [applySnapshot]);

  const metrics = snapshot
    ? computeMetrics(snapshot, clockOffsetMs)
    : { remainingSeconds: FOCUS_DURATION_SECONDS, elapsedSeconds: 0, progress: 1 };

  return {
    snapshot,
    remainingSeconds: metrics.remainingSeconds,
    elapsedSeconds: metrics.elapsedSeconds,
    progress: metrics.progress,
    loading,
    error,
    refresh,
    startFocus,
    cancelFocus,
    dismissCompletion,
    dismissNapNotice,
  };
}
