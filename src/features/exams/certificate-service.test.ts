import { beforeEach, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";

const fake = vi.hoisted(() => ({ getRow: vi.fn(), updateRow: vi.fn(), createRow: vi.fn(), createTransaction: vi.fn(), updateTransaction: vi.fn(), access: vi.fn(), pdf: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./certificate-pdf", () => ({ buildCertificatePdf: fake.pdf }));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ tables: fake, config: { databaseId: "db" } }) }));
vi.mock("@/features/academy/config-service", () => ({ getAcademyIdentity: vi.fn(async () => ({ display_name: "Academia", professor_name: "Professor" })) }));
vi.mock("@/features/students/access", () => ({ canAccessStudent: fake.access, resolveStudentProfile: vi.fn() }));
vi.mock("@/lib/cache/invalidate", () => ({ invalidateTags: vi.fn() }));
import { loadCertificateForDownload, updateCertificate } from "./certificate-service";

const admin = { role: "admin", account_id: "admin-account" } as Profile;
const student = { role: "adult_student", account_id: "student-account" } as Profile;
beforeEach(() => {
  vi.clearAllMocks();
  fake.createTransaction.mockResolvedValue({ $id: "tx" });
  fake.updateTransaction.mockResolvedValue({});
  fake.updateRow.mockResolvedValue({});
  fake.createRow.mockResolvedValue({});
  fake.access.mockResolvedValue(false);
  fake.pdf.mockResolvedValue(new Uint8Array());
  fake.getRow.mockImplementation(async ({ tableId }: { tableId: string }) => tableId === "students"
    ? { profile_id: "owner" }
    : { $id: "record", student_id: "student", certificate_status: "verified", certificate_name: "Ana Silva", certificate_revision: 1 });
});

it("reserva a emissão ao professor e exige os dados conferidos", async () => {
  await expect(updateCertificate(student, { historyId: "record", name: "Ana Silva", status: "issued" })).rejects.toThrow("admin_required");
  expect(fake.createTransaction).not.toHaveBeenCalled();
  await expect(updateCertificate(admin, { historyId: "record", name: "Ana Corrigida", status: "issued" })).rejects.toThrow("certificate_review_required");
  expect(fake.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });
  expect(fake.updateRow).not.toHaveBeenCalled();
});

it("emite com auditoria na mesma transação", async () => {
  await updateCertificate(admin, { historyId: "record", name: "Ana Silva", status: "issued" });
  expect(fake.updateRow).toHaveBeenCalledWith(expect.objectContaining({ transactionId: "tx", data: expect.objectContaining({ certificate_status: "issued", certificate_revision: 1 }) }));
  expect(fake.createRow).toHaveBeenCalledWith(expect.objectContaining({ tableId: "audit_events", transactionId: "tx" }));
  expect(fake.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", commit: true });
});

it("protege o PDF de outra família e de certificados ainda não emitidos", async () => {
  await expect(loadCertificateForDownload(student, "record")).rejects.toThrow("certificate_not_issued");
  fake.getRow.mockImplementation(async ({ tableId }: { tableId: string }) => tableId === "students" ? { profile_id: "owner" } : { student_id: "student", certificate_status: "issued" });
  await expect(loadCertificateForDownload(student, "record")).rejects.toThrow("student_access_denied");
  fake.access.mockResolvedValue(true);
  await expect(loadCertificateForDownload(student, "record")).resolves.toMatchObject({ certificate_status: "issued" });
});

it("mantém a conferência se a geração do PDF falhar", async () => {
  fake.pdf.mockRejectedValueOnce(new Error("certificate_unsupported_characters"));
  await expect(updateCertificate(admin, { historyId: "record", name: "Ana Silva", status: "issued" })).rejects.toThrow("certificate_unsupported_characters");
  expect(fake.updateRow).not.toHaveBeenCalled();
  expect(fake.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });
});
