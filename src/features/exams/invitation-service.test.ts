import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";

const fakes = vi.hoisted(() => ({
  participant: { status: "invited", reply_due_on: "2026-12-08", charge_id: undefined as string | undefined },
  getRow: vi.fn(),
  createRow: vi.fn(),
  updateRow: vi.fn(),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  resolveStudentProfile: vi.fn(),
  createExamCharge: vi.fn(),
  notifyStudentFinancial: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ config: { databaseId: "db" }, tables: fakes }) }));
vi.mock("@/features/auth/service", () => ({ writeAuditEvent: vi.fn() }));
vi.mock("@/features/billing/charge-service", () => ({ createExamCharge: fakes.createExamCharge, cancelUnpaidExamCharge: vi.fn() }));
vi.mock("@/features/academy/config-service", () => ({ getBeltRanks: vi.fn(), getPolicy: vi.fn() }));
vi.mock("@/features/notifications/notification-service", () => ({
  notifyStudentEvent: vi.fn(),
  notifyStudentFinancial: fakes.notifyStudentFinancial,
}));
vi.mock("@/features/students/access", () => ({ resolveStudentProfile: fakes.resolveStudentProfile }));
vi.mock("@/features/students/people-preview", () => ({ getStudentPreviews: vi.fn() }));
vi.mock("@/features/students/badge-service", () => ({ awardBadges: vi.fn() }));
vi.mock("@/lib/cache/cached-read", () => ({ cachedRead: vi.fn() }));
vi.mock("@/lib/cache/invalidate", () => ({ invalidateTags: vi.fn() }));

import { respondToExamInvitation } from "./service";

const guardian = { $id: "guardian", role: "guardian", account_id: "guardian-account" } as Profile;

describe("resposta a convite de exame", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T02:59:59Z")); // 23:59:59 do dia 08 em Brasília.
    fakes.participant = { status: "invited", reply_due_on: "2026-12-08", charge_id: undefined };
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "aluno" });
    fakes.createTransaction.mockResolvedValue({ $id: "tx" });
    fakes.updateTransaction.mockResolvedValue({});
    fakes.createExamCharge.mockResolvedValue({ $id: "charge" });
    fakes.notifyStudentFinancial.mockResolvedValue({});
    fakes.updateRow.mockResolvedValue({});
    fakes.getRow.mockImplementation(async ({ tableId }: { tableId: string }) => {
      if (tableId === "exam_participants") return { ...fakes.participant, student_id: "student", enrollment_id: "enrollment", event_id: "event", fee_cents: 18500 };
      if (tableId === "students") return { $id: "student", profile_id: "aluno" };
      if (tableId === "events") return { $id: "event", event_type: "belt_exam", status: "registration_closed", title: "Exame", starts_at: "2026-12-12T12:00:00Z" };
      if (tableId === "enrollments") return { $id: "enrollment", status: "active" };
      throw new Error("Unexpected read from " + tableId);
    });
    return () => vi.useRealTimers();
  });

  it("confirma e grava a taxa na mesma transação e avisa após confirmar", async () => {
    await respondToExamInvitation(guardian, "participant", true, "aluno");
    expect(fakes.resolveStudentProfile).toHaveBeenCalledWith(guardian, "aluno");
    expect(fakes.createExamCharge).toHaveBeenCalledWith(expect.objectContaining({ transactionId: "tx", amountCents: 18500 }));
    expect(fakes.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      tableId: "exam_participants", transactionId: "tx", data: expect.objectContaining({ status: "registered", charge_id: "charge" })
    }));
    expect(fakes.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", commit: true });
    expect(fakes.notifyStudentFinancial).toHaveBeenCalledOnce();
    expect(fakes.notifyStudentFinancial.mock.invocationCallOrder[0]).toBeGreaterThan(fakes.updateTransaction.mock.invocationCallOrder[0]);
  });

  it("recusa sem taxa e trata a repetição da mesma resposta como sucesso", async () => {
    await respondToExamInvitation(guardian, "participant", false, "aluno");
    expect(fakes.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      tableId: "exam_participants", transactionId: "tx", data: expect.objectContaining({ status: "declined" })
    }));
    fakes.participant.status = "declined";
    await expect(respondToExamInvitation(guardian, "participant", false, "aluno")).resolves.toBeUndefined();
    expect(fakes.createExamCharge).not.toHaveBeenCalled();
    expect(fakes.updateRow).toHaveBeenCalledOnce();
  });

  it("desfaz o aceite se a cobrança falhar", async () => {
    fakes.createExamCharge.mockRejectedValueOnce(new Error("charge_failed"));
    await expect(respondToExamInvitation(guardian, "participant", true, "aluno")).rejects.toThrow("charge_failed");
    expect(fakes.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });
    expect(fakes.notifyStudentFinancial).not.toHaveBeenCalled();
  });

  it("bloqueia resposta após o prazo, de terceiros, do menor ou da administração", async () => {
    vi.setSystemTime(new Date("2026-12-09T03:00:00Z"));
    await expect(respondToExamInvitation(guardian, "participant", true, "aluno")).rejects.toThrow("exam_invitation_closed");
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "outro" });
    await expect(respondToExamInvitation(guardian, "participant", true, "outro")).rejects.toThrow("student_access_denied");
    await expect(respondToExamInvitation({ ...guardian, role: "minor_student" }, "participant", true)).rejects.toThrow("guardian_required");
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "aluno" });
    vi.setSystemTime(new Date("2026-12-09T02:59:59Z"));
    await expect(respondToExamInvitation({ ...guardian, role: "admin" }, "participant", true, "aluno")).rejects.toThrow("student_access_denied");
    expect(fakes.createExamCharge).not.toHaveBeenCalled();
  });
});
