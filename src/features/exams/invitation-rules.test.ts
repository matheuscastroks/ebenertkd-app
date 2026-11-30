import { expect, it } from "vitest";
import { examInvitationLabel, groupStudentExams, type StudentExamEntry } from "./rules";

it("accepts responses through the deadline and exposes expired invitations", () => {
  expect(examInvitationLabel("invited", "2026-12-08", "2026-12-08")).toBe("Aguardando resposta");
  expect(examInvitationLabel("invited", "2026-12-08", "2026-12-09")).toBe("Prazo encerrado");
  expect(examInvitationLabel("declined", "2026-12-08", "2026-12-09")).toBe("Convite recusado");
  expect(examInvitationLabel("registered", null, "2026-12-09")).toBeUndefined();
});

it("separa convites vencidos das próximas participações", () => {
  const invite = {
    event: { status: "planned", event_date: "2026-12-20" },
    participant: { status: "invited", reply_due_on: "2026-12-08" }
  } as StudentExamEntry;
  expect(groupStudentExams([invite], "2026-12-08")).toEqual({ upcoming: [invite], past: [] });
  expect(groupStudentExams([invite], "2026-12-09")).toEqual({ upcoming: [], past: [invite] });
});
