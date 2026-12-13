import { AppwriteException } from "node-appwrite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";
import { confirmMissionCompletion, publishTrainingMission } from "./mission-service";

const tables = vi.hoisted(() => ({ getRow: vi.fn(), createRow: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ config: { databaseId: "academy" }, tables })
}));

const professor = { role: "admin", account_id: "professor" } as Profile;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
  tables.createRow.mockResolvedValue({});
});

afterEach(() => vi.useRealTimers());

it("publica missão de Poomsae com prazo até o fim do dia da academia", async () => {
  const form = new FormData();
  Object.entries({ title: "Poomsae da faixa", description: "Apresente a sequência ao professor.", kind: "poomsae", day: "2026-12-02" })
    .forEach(([key, value]) => form.set(key, value));
  await publishTrainingMission(professor, form);
  expect(tables.createRow).toHaveBeenCalledWith(expect.objectContaining({
    permissions: [],
    data: expect.objectContaining({ kind: "poomsae", ends_at: "2026-12-03T02:59:59.999Z" })
  }));
});

it("aceita a confirmação do professor uma vez por aluno e missão", async () => {
  tables.getRow.mockImplementation(async ({ tableId }) => tableId === "students"
    ? { status: "active" } : { ends_at: "2026-12-03T02:59:59.999Z" });
  await confirmMissionCompletion(professor, "student", "mission");
  tables.createRow.mockRejectedValueOnce(new AppwriteException("duplicate", 409));
  await confirmMissionCompletion(professor, "student", "mission");
  expect(tables.createRow.mock.calls[1][0].rowId).toBe(tables.createRow.mock.calls[0][0].rowId);
});

it("recusa a confirmação pelo aluno ou fora do prazo", async () => {
  await expect(confirmMissionCompletion({ ...professor, role: "adult_student" }, "student", "mission")).rejects.toThrow("admin_required");
  tables.getRow.mockImplementation(async ({ tableId }) => tableId === "students"
    ? { status: "active" } : { ends_at: "2026-12-02T02:59:59.999Z" });
  await expect(confirmMissionCompletion(professor, "student", "mission")).rejects.toThrow("mission_unavailable");
  expect(tables.createRow).not.toHaveBeenCalled();
});
