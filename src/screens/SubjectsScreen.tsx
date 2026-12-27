import { useMemo, useState } from "react";
import { Archive, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SUBJECT_PALETTE } from "@/lib/constants";
import { api } from "@/lib/api";
import { formatHoursMinutes } from "@/lib/format";
import type { SubjectWithStats } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SubjectsScreenProps {
  subjects: SubjectWithStats[];
  activeFocusSubjectId: string | null;
  onRefresh: () => Promise<void>;
}

export default function SubjectsScreen({
  subjects,
  activeFocusSubjectId,
  onRefresh,
}: SubjectsScreenProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectWithStats | null>(null);
  const [name, setName] = useState("");
  const [colour, setColour] = useState<string>(SUBJECT_PALETTE[0].value);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<SubjectWithStats | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeSubjects = useMemo(() => subjects.filter((s) => s.isActive), [subjects]);
  const archivedSubjects = useMemo(() => subjects.filter((s) => !s.isActive), [subjects]);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setColour(SUBJECT_PALETTE[activeSubjects.length % SUBJECT_PALETTE.length].value);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (subj: SubjectWithStats) => {
    setEditing(subj);
    setName(subj.name);
    setColour(subj.colour);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("Please enter a subject name.");
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      if (editing) {
        await api.renameSubject(editing.id, trimmed, colour);
      } else {
        await api.createSubject(trimmed, colour);
      }
      await onRefresh();
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.deleteSubject(deleting.id);
      await onRefresh();
      setDeleting(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line px-6 lg:px-8">
        <div className="flex items-baseline gap-3">
          <h1 className="font-headline text-[22px] font-semibold tracking-[-0.015em] text-ink">
            Subjects
          </h1>
          <span className="font-mono text-[12px] text-ink-variant tabular-nums">
            {activeSubjects.length} active
            {archivedSubjects.length > 0 ? ` · ${archivedSubjects.length} archived` : ""}
          </span>
        </div>
        <Button variant="primary" size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>Add Subject</span>
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 lg:px-8">
        <div className="mx-auto flex max-w-[1060px] flex-col gap-6">
          {/* Active Subjects Table */}
          <section className="overflow-hidden rounded-md border border-line bg-surface-card">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-surface-low font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-variant">
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Completed Hours</th>
                    <th className="px-4 py-3 text-right">Sessions</th>
                    <th className="px-4 py-3 text-right">Today</th>
                    <th className="px-4 py-3 text-right">This Week</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeSubjects.map((subj) => {
                    const isLockedByFocus = activeFocusSubjectId === subj.id;
                    return (
                      <tr
                        key={subj.id}
                        className="transition-colors duration-state hover:bg-surface-high/60"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: subj.colour }}
                            />
                            <span className="text-[13px] font-medium text-ink">{subj.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.05em]",
                              isLockedByFocus
                                ? "border-accent/40 bg-accent-muted text-accent"
                                : "border-line bg-surface-low text-success",
                            )}
                          >
                            {isLockedByFocus ? "Focusing" : "Active"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[13px] text-ink tabular-nums">
                          {formatHoursMinutes(subj.completedSeconds)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[13px] text-ink tabular-nums">
                          {subj.completedSessions}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[13px] text-ink-variant tabular-nums">
                          {formatHoursMinutes(subj.todaySeconds)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[13px] text-ink-variant tabular-nums">
                          {formatHoursMinutes(subj.weekSeconds)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(subj)}
                              aria-label={`Edit ${subj.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                              <span className="hidden sm:inline">Edit</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isLockedByFocus}
                              onClick={() => {
                                setDeleteError(null);
                                setDeleting(subj);
                              }}
                              aria-label={`Delete ${subj.name}`}
                              className="text-ink-variant hover:bg-error-muted hover:text-error"
                              title={
                                isLockedByFocus
                                  ? "Cannot delete subject during active focus session"
                                  : "Delete subject (preserves session history)"
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {activeSubjects.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-[13px] text-ink-muted">
                        No active subjects. Add one to begin starting 90-minute focus sessions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Historical Preservation Notice & Archived List */}
          <div className="flex items-start gap-3 rounded-md border border-line bg-surface-low px-4 py-3.5 text-[12px] text-ink-variant">
            <Archive className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} />
            <div className="flex flex-col gap-1">
              <span className="font-medium text-ink">Historical session records are always preserved</span>
              <span>
                Deleting a subject archives it from the focus selector without removing any past
                completed or cancelled session history or analytics totals.
              </span>
            </div>
          </div>

          {archivedSubjects.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-variant">
                Archived subjects ({archivedSubjects.length})
              </h2>
              <div className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-low">
                {archivedSubjects.map((subj) => (
                  <div
                    key={subj.id}
                    className="flex items-center justify-between px-4 py-3 text-[13px]"
                  >
                    <span className="flex items-center gap-2.5 text-ink-variant">
                      <span
                        className="h-2 w-2 rounded-full opacity-60"
                        style={{ backgroundColor: subj.colour }}
                      />
                      <span>{subj.name}</span>
                    </span>
                    <span className="font-mono text-[12px] text-ink-muted tabular-nums">
                      {subj.completedSessions} completed · {formatHoursMinutes(subj.completedSeconds)} preserved
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Add / Edit Subject Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <form onSubmit={(e) => void handleSave(e)}>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit subject" : "Add subject"}</DialogTitle>
              <DialogDescription>
                Organize your 90-minute focus blocks by discipline or project.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-ink-variant">Subject name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoFocus
                  placeholder="e.g., Distributed Systems"
                  className="h-9 rounded border border-line bg-surface-low px-3 text-[13px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-ink-variant">Color swatch</span>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_PALETTE.map((swatch) => {
                    const selected = colour.toUpperCase() === swatch.value.toUpperCase();
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        onClick={() => setColour(swatch.value)}
                        title={swatch.name}
                        aria-label={`Select ${swatch.name}`}
                        aria-pressed={selected}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded border transition-colors duration-state",
                          selected
                            ? "border-ink bg-surface-high"
                            : "border-line bg-surface-low hover:border-line-strong",
                        )}
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: swatch.value }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p className="rounded border border-error/40 bg-error-muted px-3 py-2 text-[12px] text-error">
                  {formError}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFormOpen(false)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={busy}>
                {editing ? "Save Changes" : "Create Subject"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{deleting?.name}&rdquo;?</DialogTitle>
            <DialogDescription>
              Deleting this subject removes it from the focus selector. All{" "}
              <span className="font-mono text-ink tabular-nums">
                {deleting?.completedSessions ?? 0}
              </span>{" "}
              completed and{" "}
              <span className="font-mono text-ink tabular-nums">
                {deleting?.cancelledSessions ?? 0}
              </span>{" "}
              cancelled historical session records will be preserved.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p className="mt-3 rounded border border-error/40 bg-error-muted px-3 py-2 text-[12px] text-error">
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
              Keep Subject
            </Button>
            <Button
              variant="destructiveSolid"
              onClick={() => void handleConfirmDelete()}
              disabled={busy}
            >
              Delete Subject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
