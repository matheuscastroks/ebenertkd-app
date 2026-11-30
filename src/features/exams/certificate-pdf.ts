import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import { formatBusinessDateBr, saoPauloToday } from "@/lib/dates";
import type { BeltHistory } from "./types";

function textLines(value: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const character of value) {
    if (font.widthOfTextAtSize(line + character, size) > width && line) {
      const space = line.lastIndexOf(" ");
      lines.push(space > 0 ? line.slice(0, space) : line);
      line = space > 0 ? line.slice(space + 1) : "";
    }
    line += character;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export async function buildCertificatePdf(record: BeltHistory) {
  if (!record.certificate_name || !record.certificate_issued_at || !record.certificate_academy) throw new Error("certificate_incomplete");
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontBytes = await readFile(path.join(process.cwd(), "src/app/fonts/Poppins-Regular.ttf"));
  const boldBytes = await readFile(path.join(process.cwd(), "src/app/fonts/Poppins-SemiBold.ttf"));
  const font = await pdf.embedFont(fontBytes, { subset: true });
  const bold = await pdf.embedFont(boldBytes, { subset: true });
  const supported = new Set(font.getCharacterSet());
  for (const value of [record.certificate_name, record.certificate_academy, record.certificate_professor ?? "", record.new_belt_name]) {
    if ([...value].some(character => !supported.has(character.codePointAt(0)!))) throw new Error("certificate_unsupported_characters");
  }
  const page = pdf.addPage([841.89, 595.28]);
  const ink = rgb(0.12, 0.12, 0.14);
  const accent = rgb(0.65, 0.36, 0.06);
  page.drawRectangle({ x: 30, y: 30, width: 781.89, height: 535.28, borderColor: accent, borderWidth: 1.5 });
  let y = 510;
  function centered(value: string, size: number, selectedFont = font, gap = 20) {
    let lines = textLines(value, selectedFont, size, 690);
    while (lines.length > 2 && size > 8) {
      size -= 1;
      lines = textLines(value, selectedFont, size, 690);
    }
    for (const line of lines) {
      page.drawText(line, { x: (841.89 - selectedFont.widthOfTextAtSize(line, size)) / 2, y, size, font: selectedFont, color: ink });
      y -= size + 8;
    }
    y -= gap;
  }
  centered(record.certificate_academy, 15, bold, 14);
  centered("Certificado de graduação", 29, bold, 22);
  centered("Certificamos que", 13, font, 6);
  centered(record.certificate_name, 24, bold, 12);
  centered("obteve a graduação de " + record.new_belt_name, 18, font, 10);
  centered("no exame realizado em " + formatBusinessDateBr(record.achieved_at) + ".", 13, font, 6);
  const signatureY = Math.min(y - 20, 120);
  page.drawLine({ start: { x: 290, y: signatureY }, end: { x: 550, y: signatureY }, color: ink, thickness: 0.7 });
  y = signatureY - 20;
  centered(record.certificate_professor || "Professor responsável", 11, font, 0);
  page.drawText("Registro " + record.$id + " · Revisão " + (record.certificate_revision ?? 1), { x: 52, y: 52, font, size: 8, color: ink });
  const issued = "Emitido em " + (record.certificate_issued_at ? formatBusinessDateBr(saoPauloToday(new Date(record.certificate_issued_at))) : '—');
  page.drawText(issued, { x: 790 - font.widthOfTextAtSize(issued, 8), y: 52, font, size: 8, color: ink });
  pdf.setTitle("Certificado de graduação - " + record.certificate_name);
  pdf.setAuthor(record.certificate_academy);
  return pdf.save();
}
