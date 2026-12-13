import type { PolicyDefaults } from "./policy-defaults.js";

export type ComplianceInput = {
  enrollments: Array<{ $id: string; student_id: string; status: string }>;
  submissions: Array<{ $id?: string; student_id: string; signed_at: string }>;
  documents: Array<{ $id: string; student_id: string; document_type: string; status: string; created_at?: string; updated_at?: string }>;
  day: string;
  policy: PolicyDefaults["compliance"];
};
export function complianceNotices(input: ComplianceInput): Array<{ studentId: string; path: string; dedupeKey: string; title: string; body: string }>;
