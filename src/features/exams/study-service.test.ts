import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";

const tables = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  getRow: vi.fn(),
  updateRow: vi.fn()
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ config: { databaseId: "db" }, tables }) }));

import { publishExamStudy } from "./study-service";

const admin = { role: "admin" } as Profile;
const event = { $id: "exam", event_type: "belt_exam", status: "registration_closed", exam_study_revision: 2 };
const input = { eventId: "exam", guidance: "  Revisar o Poomsae e a parte teórica.  ", revision: 2 };

describe("publicação de orientações para o exame", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    tables.createTransaction.mockResolvedValue({ $id: "tx" });
    tables.updateTransaction.mockResolvedValue({});
    tables.getRow.mockResolvedValue(event);
  });

  it("salva a revisão seguinte e a data de publicação", async () => {
    await publishExamStudy(admin, input);
    expect(tables.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      rowId: "exam", transactionId: "tx", data: expect.objectContaining({
        exam_study_guidance: "Revisar o Poomsae e a parte teórica.",
        exam_study_revision: 3,
        exam_study_published_at: expect.any(String)
      })
    }));
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", commit: true });
  });

  it("preserva uma revisão publicada depois que o formulário foi aberto", async () => {
    await expect(publishExamStudy(admin, { ...input, revision: 1 })).rejects.toThrow("exam_study_conflict");
    expect(tables.updateRow).not.toHaveBeenCalled();
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });
  });

  it("só permite que o professor publique conteúdo de uma banca", async () => {
    await expect(publishExamStudy({ role: "adult_student" } as Profile, input)).rejects.toThrow("admin_required");
    expect(tables.createTransaction).not.toHaveBeenCalled();
    tables.getRow.mockResolvedValue({ ...event, event_type: "social" });
    await expect(publishExamStudy(admin, input)).rejects.toThrow("event_not_found");
    expect(tables.updateRow).not.toHaveBeenCalled();
  });
});
