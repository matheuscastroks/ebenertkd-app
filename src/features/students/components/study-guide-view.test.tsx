import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { getStudyModulesForRank } from "../study-catalog";
import { StudyGuideView } from "./study-guide-view";

describe("Estudos", () => {
  const currentRankKey = "gub-8";
  const modules = getStudyModulesForRank(currentRankKey);

  it("abre um vídeo da forma selecionada e busca termos sem acentos", async () => {
    const user = userEvent.setup();
    render(<StudyGuideView modules={modules} currentRankKey={currentRankKey} />);
    expect(screen.getByRole("link", { name: /demonstração no YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=WhkjRruCBTo");
    await user.click(screen.getByRole("tab", { name: "Vocabulário" }));
    await user.type(screen.getByRole("searchbox"), "saudacao");
    expect(screen.getByText("Kyeongnye")).toBeVisible();
    expect(screen.queryByText("Geuman")).not.toBeInTheDocument();
  });

  it("combina questões de faixa e fundamentos e guarda a resposta ao trocar de aba", async () => {
    const user = userEvent.setup();
    render(<StudyGuideView modules={modules} currentRankKey={currentRankKey} />);
    await user.click(screen.getByRole("tab", { name: "Quiz" }));
    expect(screen.getByText("Questão 1 de 10")).toBeVisible();
    await user.click(screen.getByRole("radio", { name: "Céu e Luz (Geon)" }));
    await user.click(screen.getByRole("button", { name: "Conferir resposta" }));
    expect(screen.getByRole("status")).toHaveTextContent("Correto.");
    await user.click(screen.getByRole("tab", { name: "Princípios e etiqueta" }));
    expect(screen.getByRole("heading", { name: "Etiqueta no dojang" })).toBeVisible();
    await user.click(screen.getByRole("tab", { name: "Quiz" }));
    expect(screen.getByRole("status")).toHaveTextContent("Correto.");
    await user.click(screen.getByRole("button", { name: "Próxima pergunta" }));
    expect(screen.getByText("Questão 2 de 10")).toBeVisible();
  });
});
