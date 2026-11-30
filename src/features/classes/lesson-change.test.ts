import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";
import { publishLessonChange } from "./lesson-service";

const { tables, notify } = vi.hoisted(() => ({
  tables: { getRow: vi.fn(), listRows: vi.fn(), updateRow: vi.fn(), createRow: vi.fn() },
  notify: vi.fn()
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ tables, config: { databaseId: "dev" } }) }));
vi.mock("@/lib/cache/invalidate", () => ({ invalidateTags: vi.fn() }));
vi.mock("@/features/auth/service", () => ({ writeAuditEvent: vi.fn() }));
vi.mock("@/features/notifications/notification-service", () => ({ publishAnnouncement: notify }));

const admin = { role: "admin", account_id: "admin" } as Profile;
const trainingClass = {
  $id: "turma", name: "Juvenil", status: "active", weekdays: ["Terça"],
  start_time: "19:00", end_time: "20:00", location: "Sede"
};
const remarcada = {
  $id: "aula", training_class_id: "turma", lesson_date: "2099-12-08",
  status: "open", lesson_type: "regular", original_start_time: "19:00",
  start_time: "19:30", end_time: "20:30", location_override: "Quadra"
};

describe("publicação de mudanças de treino", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    tables.getRow.mockResolvedValue(trainingClass);
    tables.listRows.mockResolvedValue({ rows: [] });
    notify.mockResolvedValue({});
  });

  it("muda somente o local, preservando o novo horário da aula já remarcada", async () => {
    tables.listRows.mockResolvedValueOnce({ rows: [remarcada] });
    await expect(publishLessonChange(admin, {
      classId: "turma", date: "2099-12-08", operation: "change", start: "", end: "", location: "Ginásio"
    })).resolves.toEqual({ notified: true });
    expect(tables.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      rowId: "aula",
      data: expect.objectContaining({ start_time: "19:30", end_time: "20:30", location_override: "Ginásio" })
    }));
    expect(notify).toHaveBeenCalledWith(admin, expect.objectContaining({
      audience: "class", audienceId: "turma", body: expect.stringContaining("19:30 às 20:30 · Ginásio")
    }));
  });

  it("cancela ocorrência projetada e avisa a turma com a data", async () => {
    await expect(publishLessonChange(admin, {
      classId: "turma", date: "2099-12-08", operation: "cancel", start: "", end: "", location: ""
    })).resolves.toEqual({ notified: true });
    expect(tables.createRow).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ start_time: "19:00", status: "cancelled", training_class_id: "turma" })
    }));
    expect(notify).toHaveBeenCalledWith(admin, expect.objectContaining({ title: "Aula cancelada", audienceId: "turma" }));
  });

  it("protege a chamada e não publica aviso quando há presença registrada", async () => {
    tables.listRows.mockResolvedValueOnce({ rows: [remarcada] }).mockResolvedValueOnce({ rows: [{ $id: "presenca" }] });
    await expect(publishLessonChange(admin, {
      classId: "turma", date: "2099-12-08", operation: "cancel", start: "", end: "", location: ""
    })).rejects.toThrow("lesson_has_attendance");
    expect(tables.updateRow).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });
});
