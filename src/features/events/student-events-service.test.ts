import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/features/auth/types";
import { APPWRITE_IDS } from "@/lib/appwrite/ids";

const mocks = vi.hoisted(() => ({ listRows: vi.fn(), resolveProfile: vi.fn(), previews: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/appwrite/server", () => ({ createAppwriteAdminClient: () => ({ tables: { listRows: mocks.listRows }, config: { databaseId: "test" } }) }));
vi.mock("@/features/students/access", () => ({ resolveStudentProfile: mocks.resolveProfile }));
vi.mock("@/features/students/people-preview", () => ({ getStudentPreviews: mocks.previews }));
vi.mock("@/features/academy/config-service", () => ({ getBeltContext: async () => ({ levelLabel: "Geup" }) }));
vi.mock("@/features/events/event-service", () => ({ STUDENT_EVENT_TYPES: ["seminar"], toSeated: (registration: unknown) => registration }));

import { getStudentEvents } from "./student-events-service";

const actor = { $id: "profile", role: "adult_student", capabilities: ["student"] } as Profile;
const event = { $id: "event", event_type: "seminar", status: "registration_open", starts_at: new Date(Date.now() + 86_400_000).toISOString() };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.resolveProfile.mockResolvedValue(actor);
  const rowsByTable: Record<string, unknown[]> = {
    [APPWRITE_IDS.tables.students]: [{ $id: "viewer" }],
    [APPWRITE_IDS.tables.enrollments]: [{ status: "active" }],
    [APPWRITE_IDS.tables.events]: [event],
    [APPWRITE_IDS.tables.eventRegistrations]: [
      { event_id: event.$id, status: "confirmed", student_id: "student-a" },
      { event_id: event.$id, status: "checked_in", student_id: "student-a" },
      { event_id: event.$id, status: "checked_in", student_id: "student-b" },
      { event_id: event.$id, status: "pending_approval", student_id: "pending" },
      { event_id: event.$id, status: "waitlisted", student_id: "waiting" },
      { event_id: event.$id, status: "confirmed", guest_name: "Nome do convidado" },
    ],
  };
  mocks.listRows.mockImplementation(async ({ tableId }: { tableId: string }) => {
    const rows = rowsByTable[tableId] ?? [];
    return { rows, total: rows.length };
  });
  mocks.previews.mockResolvedValue(new Map([
    ["student-a", { name: "Ana", photoDocumentId: "photo" }],
    ["student-b", { name: "Bia" }],
  ]));
});

describe("participantes confirmados no evento", () => {
  it("consulta somente alunos confirmados, sem duplicatas, no detalhe", async () => {
    const data = await getStudentEvents(actor, undefined, { eventId: event.$id, includeConfirmedStudents: true });
    expect(mocks.previews).toHaveBeenCalledWith(["student-a", "student-b"]);
    expect(data.open[0]?.confirmedStudents).toMatchObject([
      { studentId: "student-a", name: "Ana", imageUrl: "/api/events/event/students/student-a/avatar" },
      { studentId: "student-b", name: "Bia" },
    ]);
  });

  it("dispensa consulta de nomes e fotos na lista e na checagem do link", async () => {
    const data = await getStudentEvents(actor);
    await getStudentEvents(actor, undefined, { eventId: event.$id });
    expect(mocks.previews).not.toHaveBeenCalled();
    expect(data.open[0]?.confirmedStudents).toBeUndefined();
  });
});
