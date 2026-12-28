import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { HomeScreen } from "@/screens/HomeScreen";
import { useTimer } from "@/hooks/useTimer";
import { api } from "@/lib/api";
import type { DashboardSummary, NavRoute, SubjectWithStats } from "@/lib/types";

// Lazy-load non-home screens for fast startup and minimal idle memory footprint.
const SubjectsScreen = lazy(() => import("@/screens/SubjectsScreen"));
const AnalyticsScreen = lazy(() => import("@/screens/AnalyticsScreen"));
const SettingsScreen = lazy(() => import("@/screens/SettingsScreen"));

function ScreenFallback() {
  return (
    <div className="flex h-full items-center justify-center bg-surface font-mono text-[12px] text-ink-muted">
      Loading…
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<NavRoute>("home");
  const [subjects, setSubjects] = useState<SubjectWithStats[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [platform, setPlatform] = useState<string>("windows");
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [subjList, dash] = await Promise.all([
        api.listSubjects(true),
        api.getDashboardSummary(),
      ]);
      setSubjects(subjList);
      setSummary(dash);
      setLoadError(null);
      setSelectedSubjectId((prev) => {
        if (prev && subjList.some((s) => s.id === prev && s.isActive)) return prev;
        return subjList.find((s) => s.isActive)?.id ?? "";
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const timer = useTimer(loadData);

  useEffect(() => {
    void loadData();
    void api
      .getAppInfo()
      .then((info) => {
        if (info.platform) setPlatform(info.platform);
      })
      .catch(() => {});
  }, [loadData]);

  const activeSubjects = subjects.filter((s) => s.isActive);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface text-ink">
      <Sidebar
        activeRoute={route}
        onNavigate={setRoute}
        phase={timer.snapshot?.phase ?? "idle"}
        remainingSeconds={timer.remainingSeconds}
        devScaleActive={timer.snapshot?.devScaleActive ?? false}
        platform={platform}
      />

      <main className="flex flex-1 min-w-0 flex-col overflow-hidden bg-surface">
        {(loadError || timer.error) && (
          <div
            role="alert"
            className="shrink-0 border-b border-error/40 bg-error-muted px-6 py-2 text-[12px] text-error"
          >
            {timer.error ?? loadError}
          </div>
        )}

        {route === "home" && (
          <HomeScreen
            timer={timer}
            subjects={activeSubjects}
            selectedSubjectId={selectedSubjectId}
            onSelectSubject={setSelectedSubjectId}
            summary={summary}
            onNavigateSubjects={() => setRoute("subjects")}
          />
        )}

        {route === "subjects" && (
          <Suspense fallback={<ScreenFallback />}>
            <SubjectsScreen
              subjects={subjects}
              activeFocusSubjectId={
                timer.snapshot?.phase === "focusing"
                  ? timer.snapshot.subjectId
                  : null
              }
              onRefresh={loadData}
            />
          </Suspense>
        )}

        {route === "analytics" && (
          <Suspense fallback={<ScreenFallback />}>
            <AnalyticsScreen />
          </Suspense>
        )}

        {route === "settings" && (
          <Suspense fallback={<ScreenFallback />}>
            <SettingsScreen onPreferencesChanged={loadData} />
          </Suspense>
        )}
      </main>
    </div>
  );
}
