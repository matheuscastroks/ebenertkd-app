import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";
import type { ExamParticipant } from "@/features/exams/types";

const fakes = vi.hoisted(() => ({
  participant: {} as ExamParticipant,
  getRow: vi.fn(),
  updateRow: vi.fn(),
  createRow: vi.fn(),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  resolveStudentProfile: vi.fn()
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ config: { databaseId: "db" }, tables: fakes }) }));
vi.mock("@/features/students/access", () => ({ resolveStudentProfile: fakes.resolveStudentProfile }));

import { reviewExamBeltOrder, submitExamBeltOrder } from "./belt-order-service";

const learner = { $id: "student-profile", account_id: "student-account", role: "adult_student" } as Profile;
const admin = { $id: "admin-profile", account_id: "admin-account", role: "admin" } as Profile;
const order = { eventId: "exam", participantId: "participant", model: "Ponteira", lengthCm: "240" };
const submittedAt = "2026-11-30T14:00:00.000Z";

describe("pedido de faixa por exame", () => {
  it("exige o responsável para enviar o pedido de um menor", async () => {
    await expect(submitExamBeltOrder({ ...learner, role: "minor_student" }, order)).rejects.toThrow("guardian_required");
    expect(fakes.createTransaction).not.toHaveBeenCalled();
  });
  beforeEach(() => {
    vi.resetAllMocks();
    fakes.participant = { $id: "participant", event_id: "exam", student_id: "student", status: "registered" } as ExamParticipant;
    fakes.createTransaction.mockResolvedValue({ $id: "tx" });
    fakes.updateTransaction.mockResolvedValue({});
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "student-profile" });
    fakes.getRow.mockImplementation(async ({ tableId }) => {
      if (tableId === "exam_participants") return fakes.participant;
      if (tableId === "events") return { event_type: "belt_exam", status: "registration_closed" };
      if (tableId === "students") return { profile_id: "student-profile" };
      throw new Error("Unexpected table " + tableId);
    });
  });

  it("permite ao aluno enviar modelo e comprimento sem alterar a inscrição", async () => {
    await submitExamBeltOrder(learner, order);
    expect(fakes.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      rowId: "participant", transactionId: "tx",
      data: {
        belt_order_model: "Ponteira", belt_order_length_cm: 240,
        belt_order_submitted_at: expect.any(String), belt_order_supplier_reference: null,
        updated_at: expect.any(String)
      }
    }));
    expect(fakes.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", commit: true });
  });

  it("bloqueia terceiros, convites pendentes e pedidos conferidos", async () => {
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "another-profile" });
    await expect(submitExamBeltOrder(learner, order)).rejects.toThrow("student_access_denied");
    fakes.resolveStudentProfile.mockResolvedValue({ $id: "student-profile" });
    fakes.participant.status = "invited";
    await expect(submitExamBeltOrder(learner, order)).rejects.toThrow("belt_order_unavailable");
    fakes.participant.status = "registered";
    fakes.participant.belt_order_confirmed_at = submittedAt;
    await expect(submitExamBeltOrder(learner, order)).rejects.toThrow("belt_order_locked");
    expect(fakes.updateRow).not.toHaveBeenCalled();
  });

  it("autoriza a revisão só ao professor e recusa uma versão desatualizada", async () => {
    Object.assign(fakes.participant, {
      belt_order_model: "Ponteira", belt_order_length_cm: 240, belt_order_submitted_at: submittedAt
    });
    const review = { eventId: "exam", participantId: "participant", operation: "confirm", supplierReference: "A2", submittedAt };
    await expect(reviewExamBeltOrder(learner, review)).rejects.toThrow("admin_required");
    await expect(reviewExamBeltOrder(admin, { ...review, submittedAt: "2026-11-30T13:00:00.000Z" })).rejects.toThrow("belt_order_conflict");
    expect(fakes.updateRow).not.toHaveBeenCalled();
    await reviewExamBeltOrder(admin, review);
    expect(fakes.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ belt_order_supplier_reference: "A2", belt_order_confirmed_at: expect.any(String) })
    }));
  });

  it("confere modelo e comprimento mesmo quando o fornecedor não tem código", async () => {
    Object.assign(fakes.participant, { belt_order_model: "Ponteira", belt_order_length_cm: 240, belt_order_submitted_at: submittedAt });
    await reviewExamBeltOrder(admin, { eventId: "exam", participantId: "participant", operation: "confirm", supplierReference: "", submittedAt });
    expect(fakes.updateRow).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ belt_order_confirmed_at: expect.any(String) }) }));
  });

  it("aceita a data de envio normalizada pelo Appwrite com offset UTC", async () => {
    const normalized = "2026-11-30T14:00:00.000+00:00";
    Object.assign(fakes.participant, { belt_order_model: "Ponteira", belt_order_length_cm: 240, belt_order_submitted_at: normalized });
    await expect(reviewExamBeltOrder(admin, { eventId: "exam", participantId: "participant", operation: "confirm", supplierReference: "", submittedAt: normalized })).resolves.toBeUndefined();
  });
});
