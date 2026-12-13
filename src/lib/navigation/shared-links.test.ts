import { describe, expect, it } from "vitest";
import { normalizeSharedPath, sharedPath } from "./shared-links";

describe("links compartilháveis", () => {
  it("gera um único endereço estável para o item divulgado à turma", () => {
    expect(sharedPath("evento", "evt-01")).toBe("/compartilhar/evento/evt-01");
    expect(sharedPath("exame", "exam_02")).toBe("/compartilhar/exame/exam_02");
    expect(sharedPath("pagamento", "evt-01")).toBe("/compartilhar/pagamento/evt-01");
    expect(sharedPath("pagamentos")).toBe("/compartilhar/pagamentos");
  });

  it("preserva apenas destinos de compartilhamento válidos no retorno do login", () => {
    expect(normalizeSharedPath("/compartilhar/exame/exam_02")).toBe("/compartilhar/exame/exam_02");
    expect(normalizeSharedPath("/compartilhar/pagamentos")).toBe("/compartilhar/pagamentos");
    expect(normalizeSharedPath("/compartilhar/matricula")).toBe("/compartilhar/matricula");
    expect(normalizeSharedPath("/compartilhar/matricula/child-a")).toBe("/compartilhar/matricula/child-a");
    expect(normalizeSharedPath("/compartilhar/matricula/child-a?next=/admin")).toBeNull();
    expect(normalizeSharedPath("/compartilhar/indicacao/abc012def345")).toBe("/compartilhar/indicacao/abc012def345");
    expect(normalizeSharedPath("/compartilhar/indicacao/abc012def345/extra")).toBeNull();
    for (const input of ["//evil.example", "/admin", "/compartilhar/pagamentos/abc", "/compartilhar/evento", "/compartilhar/evento/%2e%2e", "/compartilhar/exame/a?next=/admin"]) {
      expect(normalizeSharedPath(input)).toBeNull();
    }
  });
});
