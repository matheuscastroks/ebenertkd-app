import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { InlineValueSkeleton } from "./inline-value-skeleton";

describe("conteúdo de texto renderizado no servidor", () => {
  it("mantém o carregamento e as faixas dentro do parágrafo após o navegador interpretar o HTML", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<p><InlineValueSkeleton /><BeltBadge rankKey="gub-9" /><BeltBadge /></p>);
    const paragraph = host.querySelector("p")!;
    expect(paragraph.querySelector("[data-slot=skeleton]")).not.toBeNull();
    expect(paragraph.textContent).toContain("9º Gub");
    expect(paragraph.textContent).toContain("Não informada");
    expect(host.querySelectorAll("p")).toHaveLength(1);
  });
});
