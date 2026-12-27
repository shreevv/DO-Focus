import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SubjectsScreen from "@/screens/SubjectsScreen";
import type { SubjectWithStats } from "@/lib/types";

const sampleSubjects: SubjectWithStats[] = [
  {
    id: "subj-active",
    name: "Rust Engineering",
    colour: "#C48B6B",
    createdAt: 0,
    isActive: true,
    deletedAt: null,
    completedSessions: 4,
    completedSeconds: 21600,
    todaySeconds: 5400,
    weekSeconds: 10800,
    cancelledSessions: 1,
  },
  {
    id: "subj-archived",
    name: "Linear Algebra",
    colour: "#8B95C9",
    createdAt: 0,
    isActive: false,
    deletedAt: 1000,
    completedSessions: 2,
    completedSeconds: 10800,
    todaySeconds: 0,
    weekSeconds: 0,
    cancelledSessions: 0,
  },
];

describe("SubjectsScreen history preservation & confirmation", () => {
  it("shows archived subjects with preserved stats and requires confirmation before deletion", async () => {
    render(
      <SubjectsScreen
        subjects={sampleSubjects}
        activeFocusSubjectId={null}
        onRefresh={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByText("Rust Engineering")).toBeInTheDocument();
    expect(screen.getByText("Linear Algebra")).toBeInTheDocument();
    expect(screen.getByText(/2 completed · 3h 00m preserved/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete Rust Engineering" }));
    expect(await screen.findByText(/Delete “Rust Engineering”\?/i)).toBeInTheDocument();
    expect(
      screen.getByText(/historical session records will be preserved/i),
    ).toBeInTheDocument();
  });

  it("blocks deleting the subject of an active focus session", () => {
    render(
      <SubjectsScreen
        subjects={sampleSubjects}
        activeFocusSubjectId="subj-active"
        onRefresh={vi.fn().mockResolvedValue(undefined)}
      />,
    );
    expect(screen.getByRole("button", { name: "Delete Rust Engineering" })).toBeDisabled();
  });
});
