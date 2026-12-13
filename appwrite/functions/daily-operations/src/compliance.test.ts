import { describe, expect, it } from "vitest";
import { complianceNotices } from "./compliance.js";
import { DEFAULT_POLICIES } from "./policy-defaults.js";

const input = {
  enrollments: [{ $id: "e", student_id: "s", status: "active" }],
  submissions: [],
  documents: [],
  day: "2027-04-01",
  policy: DEFAULT_POLICIES.compliance
};

describe("lembretes automáticos de regularidade", () => {
  it("identifica as duas pendências sem ação do administrador", () => {
    expect(complianceNotices(input).map(row => row.path)).toEqual(["parq", "matricula"]);
  });
  it("não cobra um atestado que aguarda revisão", () => {
    const documents = [{ $id: "d", student_id: "s", document_type: "medical_certificate", status: "pending" }];
    expect(complianceNotices({ ...input, documents }).map(row => row.path)).toEqual(["parq"]);
  });
  it("respeita a desativação dos lembretes de PAR-Q", () => {
    expect(complianceNotices({ ...input, policy: { ...input.policy, parq_reminder_days: [] } }).map(row => row.path)).toEqual(["matricula"]);
  });
  it("não cobra documentos válidos", () => {
    const submissions = [{ student_id: "s", signed_at: "2027-03-01" }];
    const documents = [{ $id: "d", student_id: "s", document_type: "medical_certificate", status: "approved", updated_at: "2027-03-01" }];
    expect(complianceNotices({ ...input, submissions, documents })).toEqual([]);
  });
  it("não envia avisos para matrículas inativas", () => {
    expect(complianceNotices({ ...input, enrollments: [{ ...input.enrollments[0], status: "cancelled" }] })).toEqual([]);
  });
});
