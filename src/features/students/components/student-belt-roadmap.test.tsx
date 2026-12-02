import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AcademyConfigProvider } from "@/components/academy-config-provider";
import { DEFAULT_PUBLIC_RANKS } from "@/features/academy/belt-rules";
import { StudentBeltRoadmap } from "@/features/students/components/student-belt-roadmap";
import type { BeltRoadmapStep } from "@/features/students/journey-rules";

const roadmap: BeltRoadmapStep[] = [
  { rankKey: "gub-10", state: "achieved", achievedName: "Primeira faixa", achievedAt: "2026-02-01", formName: null },
  { rankKey: "gub-9", state: "current", achievedName: null, achievedAt: null, formName: "Fundamentos" },
  { rankKey: "gub-8", state: "next", achievedName: null, achievedAt: null, formName: "Forma 1" },
  { rankKey: "gub-7", state: "upcoming", achievedName: null, achievedAt: null, formName: "Forma 2" },
];

describe("StudentBeltRoadmap", () => {
  it("shows the full order at a glance and keeps the historical information in an expandable list", async () => {
    const ranks = DEFAULT_PUBLIC_RANKS.map((rank) =>
      rank.rank_key === "gub-9" ? { ...rank, display_name: "Laranja" } : rank
    );
    render(
      <AcademyConfigProvider value={{
        shortName: "Academia",
        displayName: "Academia Teste",
        dueDayOptions: [5, 10],
        professorLabel: "Mestre",
        ranks,
        formLabel: "Poomsae",
        levelLabel: "Gup",
      }}>
        <StudentBeltRoadmap roadmap={roadmap} currentRankKey="gub-9" />
      </AcademyConfigProvider>
    );

    const steps = within(screen.getByRole("list", { name: "Ordem das faixas" })).getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(within(steps[0]).getByText("10º Gup")).toBeVisible();
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(within(steps[2]).getByText("Próxima faixa")).toBeInTheDocument();
    expect(within(steps[3]).getByText("Futura")).toBeInTheDocument();

    const summary = screen.getByText("Detalhes de todas as faixas");
    const details = summary.closest("details")!;
    expect(details).not.toHaveAttribute("open");
    expect(screen.getAllByText("Laranja")[0]).toBeVisible();
    expect(within(details).getByText("Primeira faixa")).not.toBeVisible();

    await userEvent.click(summary);

    expect(details).toHaveAttribute("open");
    expect(within(details).getByText("Primeira faixa")).toBeVisible();
    expect(within(details).getByText("01/02/2026")).toBeVisible();
    expect(within(details).getByText("Forma 2")).toBeVisible();
  });

  it("keeps the active graduation when there is no next step", () => {
    render(<StudentBeltRoadmap currentRankKey="gub-9" roadmap={[roadmap[1]]} />);

    expect(screen.getByText("Ponta Amarela", { selector: "dd span" })).toBeVisible();
    expect(screen.queryByText("Próxima faixa")).not.toBeInTheDocument();
  });
});
