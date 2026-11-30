// @vitest-environment node
import { expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { BeltHistory } from "./types";
vi.mock("server-only", () => ({}));
import { buildCertificatePdf } from "./certificate-pdf";

it("gera PDF de uma página com nome acentuado e dados da emissão", async () => {
  const record = { $id: "qa", certificate_name: "João Luís da Conceição", certificate_academy: "Ebener Taekwondo", certificate_professor: "Ebener Santos", certificate_issued_at: "2026-11-30", certificate_revision: 1, new_belt_name: "Faixa amarela", achieved_at: "2026-11-28" } as BeltHistory;
  const bytes = await buildCertificatePdf(record);
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getTitle()).toBe("Certificado de graduação - João Luís da Conceição");
  expect(pdf.getPage(0).getWidth()).toBeGreaterThan(pdf.getPage(0).getHeight());
});
