// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";
import { createAcademyItem, listAcademyItems, setAcademyItemStatus } from "./items-service";

const { tables } = vi.hoisted(() => ({
  tables: {
    createTransaction: vi.fn(),
    updateTransaction: vi.fn(),
    createRow: vi.fn(),
    updateRow: vi.fn(),
    getRow: vi.fn()
  }
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ tables, config: { databaseId: "db" } }) }));
vi.mock("@/lib/appwrite/all-rows", () => ({ listAllRows: vi.fn() }));

const admin = { role: "admin", account_id: "professor" } as Profile;
const guardian = { role: "guardian", account_id: "responsavel" } as Profile;
const input = { kind: "found", description: "Garrafa azul", holderName: "Recepção" };
const pending = { $id: "item", kind: "found", status: "pending", description: "Garrafa azul" };
const delivered = {
  ...pending, status: "delivered", delivered_at: "2026-11-30T09:00:00Z", delivered_by_account_id: "primeiro-professor"
};

describe("achados e entregas da academia", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    tables.createTransaction.mockResolvedValue({ $id: "tx" });
    tables.updateTransaction.mockResolvedValue({});
    tables.getRow.mockResolvedValue(pending);
  });

  it("restringe leitura e alterações ao professor", async () => {
    await expect(listAcademyItems(guardian)).rejects.toThrow("admin_required");
    await expect(createAcademyItem(guardian, input)).rejects.toThrow("admin_required");
    await expect(setAcademyItemStatus(guardian, "item", "delivered")).rejects.toThrow("admin_required");
    expect(tables.createTransaction).not.toHaveBeenCalled();
    expect(tables.getRow).not.toHaveBeenCalled();
  });

  it("cria como pendente e inclui a criação na auditoria", async () => {
    tables.createRow.mockResolvedValueOnce({ $id: "item" });
    await createAcademyItem(admin, input);
    expect(tables.createRow).toHaveBeenNthCalledWith(1, expect.objectContaining({
      tableId: "academy_items", transactionId: "tx", permissions: [],
      data: expect.objectContaining({ status: "pending", description: "Garrafa azul", holder_name: "Recepção" })
    }));
    expect(tables.createRow).toHaveBeenNthCalledWith(2, expect.objectContaining({
      tableId: "audit_events", transactionId: "tx", data: expect.objectContaining({
        event_type: "academy_item.created", actor_account_id: "professor", entity_id: "item"
      })
    }));
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", commit: true });
  });

  it("registra entrega com data e autor preservando a descrição", async () => {
    await setAcademyItemStatus(admin, "item", "delivered");
    expect(tables.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      tableId: "academy_items", rowId: "item", transactionId: "tx", data: {
        status: "delivered", delivered_at: expect.any(String), delivered_by_account_id: "professor", updated_at: expect.any(String)
      }
    }));
    expect(tables.createRow).toHaveBeenCalledWith(expect.objectContaining({
      tableId: "audit_events", transactionId: "tx", data: expect.objectContaining({
        event_type: "academy_item.delivered", actor_account_id: "professor"
      })
    }));
  });

  it("corrige a entrega e preserva a entrega anterior no evento de auditoria", async () => {
    tables.getRow.mockResolvedValue(delivered);
    await setAcademyItemStatus(admin, "item", "pending");
    expect(tables.updateRow).toHaveBeenCalledWith(expect.objectContaining({
      data: { status: "pending", delivered_at: null, delivered_by_account_id: null, updated_at: expect.any(String) }
    }));
    const audit = tables.createRow.mock.calls[0][0].data;
    expect(audit.event_type).toBe("academy_item.reopened");
    expect(JSON.parse(audit.metadata)).toEqual({
      previous_delivered_at: delivered.delivered_at,
      previous_delivered_by_account_id: delivered.delivered_by_account_id
    });
  });

  it("não duplica entrega e desfaz alteração se a auditoria falhar", async () => {
    tables.getRow.mockResolvedValueOnce(delivered);
    await setAcademyItemStatus(admin, "item", "delivered");
    expect(tables.updateRow).not.toHaveBeenCalled();
    expect(tables.createRow).not.toHaveBeenCalled();
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });

    tables.createRow.mockRejectedValueOnce(new Error("auditoria indisponível"));
    await expect(setAcademyItemStatus(admin, "item", "delivered")).rejects.toThrow("auditoria indisponível");
    expect(tables.updateTransaction).toHaveBeenCalledWith({ transactionId: "tx", rollback: true });
  });
});
