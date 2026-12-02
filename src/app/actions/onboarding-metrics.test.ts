import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordOnboardingEvent } from "./onboarding-metrics";

const { getCurrentProfile, createRow, getCookie } = vi.hoisted(() => ({
  getCurrentProfile: vi.fn(),
  createRow: vi.fn(),
  getCookie: vi.fn()
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("@/lib/auth/session", () => ({ getCurrentProfile }));
vi.mock("@/lib/appwrite/server", () => ({
  createAppwriteAdminClient: () => ({ config: { databaseId: "test" }, tables: { createRow } })
}));

beforeEach(() => {
  vi.resetAllMocks();
  createRow.mockResolvedValue({});
  getCurrentProfile.mockResolvedValue({ $id: "profile", status: "active", role: "adult_student", capabilities: ["student"] });
});

describe("recordOnboardingEvent", () => {
  it("ignora ativação incompatível com o perfil autenticado", async () => {
    await recordOnboardingEvent("admin_value");
    await recordOnboardingEvent("guardian_value");
    expect(createRow).not.toHaveBeenCalled();
  });

  it("registra a ativação de um perfil com permissão de responsável", async () => {
    getCurrentProfile.mockResolvedValue({ $id: "profile", status: "active", role: "guardian", capabilities: ["guardian"] });
    await recordOnboardingEvent("guardian_value");
    expect(createRow).toHaveBeenCalledWith(expect.objectContaining({
      permissions: [],
      data: expect.objectContaining({ event_type: "onboarding.guardian_value", entity_id: "profile" })
    }));
  });

  it("preserva a primeira ativação em tentativas repetidas", async () => {
    createRow.mockResolvedValueOnce({}).mockRejectedValueOnce({ code: 409 });
    await recordOnboardingEvent("student_value");
    await recordOnboardingEvent("student_value");
    expect(createRow.mock.calls[1][0].rowId).toBe(createRow.mock.calls[0][0].rowId);
  });

  it.each([["0", 0], ["5", 5], ["1000", undefined], ["1e2", undefined]])("valida a contagem %s até a ativação", async (value, expected) => {
    getCookie.mockReturnValue({ value });
    await recordOnboardingEvent("student_value");
    expect(getCookie).toHaveBeenCalledWith("onboarding-clicks-profile");
    expect(JSON.parse(createRow.mock.calls[0][0].data.metadata).interactions).toBe(expected);
  });
});
