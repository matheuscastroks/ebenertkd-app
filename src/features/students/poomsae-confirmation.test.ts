import { beforeEach, expect, it, vi } from "vitest";
import { AppwriteException } from "node-appwrite";
import type { Profile } from "@/features/auth/types";
import { confirmCurrentPoomsae } from "./poomsae-confirmation";

const { getRow, createRow } = vi.hoisted(() => ({ getRow: vi.fn(), createRow: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ config: { databaseId: "test" }, tables: { getRow, createRow } })
}));

const admin = { role: "admin", account_id: "professor" } as Profile;

beforeEach(() => {
  vi.resetAllMocks();
  getRow.mockResolvedValue({ $id: "student", status: "active", rank_key: "gub-8" });
  createRow.mockResolvedValue({});
});

it("registra a mesma confirmação uma vez por faixa e aluno", async () => {
  await confirmCurrentPoomsae(admin, "student", "gub-8");
  createRow.mockRejectedValueOnce(new AppwriteException("duplicate", 409));
  await confirmCurrentPoomsae(admin, "student", "gub-8");
  expect(createRow.mock.calls[1][0].rowId).toBe(createRow.mock.calls[0][0].rowId);
  expect(createRow.mock.calls[0][0].data).toMatchObject({ event_type: "student.poomsae.confirmed", entity_id: "student" });
});

it("bloqueia confirmação do aluno e de uma faixa que já mudou", async () => {
  await expect(confirmCurrentPoomsae({ ...admin, role: "adult_student" }, "student", "gub-8")).rejects.toThrow();
  await expect(confirmCurrentPoomsae(admin, "student", "gub-9")).rejects.toThrow();
  expect(createRow).not.toHaveBeenCalled();
});
