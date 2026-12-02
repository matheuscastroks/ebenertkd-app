import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { getPolicy } from "@/features/academy/config-service";
import { listStudentBadges } from "@/features/students/badge-service";
import { StudentAchievementsHighlight } from "./student-achievements-highlight";

vi.mock("@/features/academy/config-service", () => ({ getPolicy: vi.fn() }));
vi.mock("@/features/students/badge-service", () => ({ listStudentBadges: vi.fn() }));

it("destaca uma meta de treino pendente e preserva o acesso à lista completa", async () => {
  vi.mocked(getPolicy).mockResolvedValue({
    badges: [
      { id: "first", metric: "total_presences", title: "Primeiro treino", description: "", target: 1 },
      { id: "next", metric: "total_presences", title: "Mais treinos", description: "", target: 4 },
      { id: "event", metric: "events_attended", title: "Primeiro evento", description: "", target: 1 }
    ]
  });
  vi.mocked(listStudentBadges).mockResolvedValue([]);
  render(await StudentAchievementsHighlight({
    studentId: "student",
    entries: [{ lessonDate: "2026-11-30", status: "present" }]
  }));

  expect(screen.getByRole("progressbar", { name: "Mais treinos" })).toHaveAttribute("aria-valuenow", "25");
  expect(screen.getByText("1 de 4")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ver todas as conquistas" })).toHaveAttribute("href", "/aluno/conquistas");
  expect(screen.queryByText("Primeiro evento")).not.toBeInTheDocument();
});
