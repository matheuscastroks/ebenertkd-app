import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCipheriv } from "node:crypto";
import webpush from "web-push";

const calls = vi.hoisted(() => ({ listed: [] as string[], created: [] as Array<{ tableId: string; data: Record<string, unknown> }>, policyRows: [] as Array<Record<string, unknown>>, contracts: [] as Array<Record<string, unknown>>, enrollments: [] as Array<Record<string, unknown>>, extra: {} as Record<string, Array<Record<string, unknown>>>, updated: [] as Array<{ tableId: string; rowId: string; data: Record<string, unknown> }> }));

vi.mock("web-push", () => ({ default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() } }));
vi.mock("node-appwrite", () => {
  class AppwriteException extends Error {
    constructor(message: string, readonly code = 500) {
      super(message);
    }
  }
  class Client {
    setEndpoint() { return this; }
    setProject() { return this; }
    setKey() { return this; }
  }
  const query = (name: string) => (...args: unknown[]) => ({ name, args });
  class TablesDB {
    async listRows({ tableId }: { tableId: string }) {
      calls.listed.push(tableId);
      const rows = tableId === "academy_policies" ? calls.policyRows : tableId === "contracts" ? calls.contracts : tableId === "enrollments" ? calls.enrollments : calls.extra[tableId] ?? [];
      return { rows };
    }
    async createRow({ tableId, rowId, data }: { tableId: string; rowId: string; data: Record<string, unknown> }) {
      if (tableId === "notifications" && String(data.dedupe_key).endsWith(":family") && calls.extra.failFamily?.length) {
        calls.extra.failFamily.pop();
        throw new Error("temporary family failure");
      }
      const row = { $id: rowId, ...data };
      if (["notifications", "notification_recipients", "notification_deliveries"].includes(tableId)) {
        const saved = calls.extra[tableId] ??= [];
        if (saved.some((entry) => entry.$id === rowId)) throw new AppwriteException("conflict", 409);
        saved.push(row);
      }
      calls.created.push({ tableId, data });
      return row;
    }
    async updateRow({ tableId, rowId, data }: { tableId: string; rowId: string; data: Record<string, unknown> }) {
      calls.updated.push({ tableId, rowId, data });
      const row = calls.extra[tableId]?.find((entry) => entry.$id === rowId);
      if (row) Object.assign(row, data);
      return {};
    }
    async getRow({ tableId, rowId }: { tableId: string; rowId: string }) {
      const row = calls.extra[tableId]?.find((entry) => entry.$id === rowId);
      if (!row && tableId === "notification_deliveries") throw new AppwriteException("not found", 404);
      return row ?? {};
    }
  }
  return { AppwriteException, Client, TablesDB, Query: { select: query("select"), startsWith: query("startsWith"), equal: query("equal"), limit: query("limit"), orderAsc: query("orderAsc"), orderDesc: query("orderDesc"), cursorAfter: query("cursorAfter") } };
});

import main from "./main.js";

const run = () => {
  const response = { json: vi.fn((body: unknown, status?: number) => ({ body, status })) };
  return main({ req: { headers: { "x-appwrite-key": "key" } }, res: response, log: vi.fn(), error: vi.fn() }).then((result: unknown) => ({ result, response }));
};

beforeEach(() => {
  calls.listed = [];
  calls.created = [];
  calls.policyRows = [];
  calls.contracts = [];
  calls.enrollments = [];
  calls.extra = {};
  calls.updated = [];
  process.env.APPWRITE_FUNCTION_API_ENDPOINT = "https://example.test/v1";
  process.env.APPWRITE_FUNCTION_PROJECT_ID = "project";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("documentos de matrícula ativa", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T10:00:00Z"));
    calls.enrollments = [{ $id: "en", student_id: "s", status: "active", created_at: "2027-04-01" }];
    calls.extra = {
      students: [{ $id: "s", profile_id: "p", status: "active" }],
      profiles: [{ $id: "p", account_id: "student", role: "adult_student", status: "active" }]
    };
  });

  it("avisa uma única vez cada pendência e aponta para a tela correta", async () => {
    expect((await run()).result).toMatchObject({ body: { ok: true, parqReminders: 1, medicalReminders: 1 } });
    expect(calls.extra.notifications.map(row => row.action_url)).toEqual(["/aluno/parq", "/aluno/matricula"]);
    vi.setSystemTime(new Date("2027-04-02T10:00:00Z"));
    expect((await run()).result).toMatchObject({ body: { parqReminders: 0, medicalReminders: 0 } });
    expect(calls.extra.notification_recipients).toHaveLength(2);
  });

  it("só solicita assinatura ao responsável ativo e aguarda atestado em análise", async () => {
    calls.extra.profiles[0].role = "minor_student";
    for (const id of ["active", "inactive", "revoked"]) {
      calls.extra.profiles.push({ $id: id, account_id: id, role: "guardian", status: id === "inactive" ? "inactive" : "active" });
    }
    calls.extra.guardian_student_links = ["active", "inactive", "revoked"].map(id => ({
      student_profile_id: "p", guardian_profile_id: id, status: id === "revoked" ? "revoked" : "active"
    }));
    calls.extra.student_documents = [{ student_id: "s", document_type: "medical_certificate", status: "pending" }];
    expect((await run()).result).toMatchObject({ body: { parqReminders: 1, medicalReminders: 0 } });
    expect(calls.extra.notifications[0].action_url).toBe("/responsavel/dependentes/p/parq");
    expect(calls.extra.notification_recipients.map(row => row.profile_id)).toEqual(["active"]);
  });

  it("respeita a janela do atestado e a desativação do lembrete de PAR-Q", async () => {
    calls.policyRows = [{ section: "compliance", data_json: JSON.stringify({ medical_validity_days: 31, medical_expiring_window_days: 3, parq_reminder_days: [] }) }];
    calls.extra.student_documents = [{ $id: "doc", student_id: "s", document_type: "medical_certificate", status: "approved", updated_at: "2027-03-05" }];
    expect((await run()).result).toMatchObject({ body: { parqReminders: 0, medicalReminders: 0 } });
    vi.setSystemTime(new Date("2027-04-02T10:00:00Z"));
    expect((await run()).result).toMatchObject({ body: { medicalReminders: 1 } });
    vi.setSystemTime(new Date("2027-04-06T10:00:00Z"));
    expect((await run()).result).toMatchObject({ body: { medicalReminders: 1 } });
  });
});

describe("daily-operations por intervalo", () => {
  it.each([true, false])("usa a preferência de push para o lembrete e não reenvia uma entrega concluída (%s)", async (enabled) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T09:00:00Z"));
    const key = Buffer.alloc(32, 1);
    const iv = Buffer.alloc(12, 2);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const endpoint = { endpoint: "https://push.example.test/device" };
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(endpoint)), cipher.final()]);
    const ciphertext = [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
    vi.stubEnv("PUSH_SUBSCRIPTION_ENCRYPTION_KEY", key.toString("base64"));
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "public-test");
    vi.stubEnv("VAPID_PRIVATE_KEY", "private-test");
    vi.stubEnv("VAPID_SUBJECT", "mailto:test@example.test");
    const draft = { $id: "e1", student_id: "s1", status: "draft", updated_at: "2027-03-30T09:00:00Z" };
    calls.enrollments = [draft];
    calls.extra = {
      enrollments: [draft],
      students: [{ $id: "s1", profile_id: "minor" }],
      profiles: [
        { $id: "minor", role: "minor_student", status: "active" },
        { $id: "guardian", account_id: "guardian-account", role: "guardian", status: "active" }
      ],
      guardian_student_links: [{ guardian_profile_id: "guardian" }],
      notification_preferences: [{ $id: "guardian-account", system_enabled: enabled }],
      push_subscriptions: [{ $id: "device", profile_id: "guardian", status: "active", subscription_ciphertext: ciphertext }]
    };

    await run();
    vi.setSystemTime(new Date("2027-04-02T09:00:00Z"));
    await run();

    expect(webpush.sendNotification).toHaveBeenCalledTimes(enabled ? 1 : 0);
    expect(calls.extra.notification_recipients.map((row) => row.profile_id)).toEqual(["guardian"]);
    if (enabled) {
      expect(webpush.sendNotification).toHaveBeenCalledWith(endpoint, expect.stringContaining("/compartilhar/matricula/minor"));
      expect(calls.extra.notification_deliveries[0].status).toBe("sent");
    }
  });
  it.each([
    ["adult_student", 48, "draft", "adult", "/compartilhar/matricula"],
    ["minor_student", 48, "draft", "guardian", "/compartilhar/matricula/minor"],
    ["adult_student", 48 - 1 / 60, "draft", null, null],
    ["adult_student", 48, "submitted", null, null]
  ] as const)("lembrete da ficha %s após %s horas com situação %s", async (role, hours, status, expectedRecipient, url) => {
    const now = new Date("2027-04-01T09:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    const profileId = role === "minor_student" ? "minor" : "adult";
    const draft = { $id: "e1", student_id: "s1", status: "draft", updated_at: new Date(now.getTime() - hours * 3600000).toISOString() };
    calls.enrollments = [draft];
    calls.extra = {
      enrollments: [{ ...draft, status }],
      students: [{ $id: "s1", profile_id: profileId }],
      profiles: [{ $id: profileId, role, status: "active" }, { $id: "guardian", role: "guardian", status: "active" }],
      guardian_student_links: [{ guardian_profile_id: "guardian" }]
    };
    const { result } = await run();
    expect(result).toMatchObject({ body: { ok: true } });
    const notices = calls.created.filter((row) => row.tableId === "notifications" && row.data.dedupe_key === "enrollment-draft:e1");
    expect(notices).toHaveLength(expectedRecipient ? 1 : 0);
    if (expectedRecipient) {
      expect(notices[0].data.action_url).toBe(url);
      expect(calls.created.filter((row) => row.tableId === "notification_recipients").map((row) => row.data.profile_id)).toEqual([expectedRecipient]);
    }
  });
  it("usa o dia de Brasília e recupera os dias locais mesmo quando UTC já virou", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-21T01:15:00.000Z"));
    calls.extra.automation_runs = [{ status: "completed", started_at: "2026-11-18T01:15:00.000Z" }];
    const { result } = await run();
    expect(result).toMatchObject({ body: { ok: true, idempotencyKey: "daily-operations-20261120" } });
    const saved = calls.created.find((row) => row.tableId === "automation_runs");
    expect(JSON.parse(saved!.data.details as string).covered_days).toBe(3);
  });
});

describe("daily-operations lê a política da academia", () => {
  it("consulta academy_policies uma única vez por execução", async () => {
    calls.policyRows = [{ section: "notifications", data_json: JSON.stringify({ payment_stages: [-5, 0], overdue_weekly_from_day: 9 }) }];
    await run();
    expect(calls.listed.filter((tableId) => tableId === "academy_policies")).toHaveLength(1);
    expect(calls.listed[0]).toBe("academy_policies");
  });

  it("sem linhas de política a rotina conclui com os defaults", async () => {
    const { result } = await run();
    expect(result).toMatchObject({ body: { ok: true } });
    expect(calls.created.some((item) => item.tableId === "automation_runs")).toBe(true);
  });

  it("a antecedência de geração da mensalidade vem da política", async () => {
    // 15/03/2027: faltam 17 dias para a competência de abril.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-15T12:00:00.000Z"));
    const nextMonth = "2027-04";
    const daysToNextMonth = 17;
    calls.contracts = [{ $id: "c1", enrollment_id: "e1", student_id: "s1", status: "signed", starts_at: "2027-03-01T00:00:00.000Z", ends_at: "2028-03-01T00:00:00.000Z", monthly_fee_cents: 15000 }];
    calls.enrollments = [{ $id: "e1", student_id: "s1", status: "active", approved_due_day: 10 }];

    const nextCompetenceCreated = () => calls.created.some((item) => item.tableId === "charges" && item.data.competence === nextMonth);

    calls.policyRows = [{ section: "billing", data_json: JSON.stringify({ charge_lead_days: daysToNextMonth - 1 }) }];
    await run();
    expect(nextCompetenceCreated()).toBe(false);

    calls.created = [];
    calls.policyRows = [{ section: "billing", data_json: JSON.stringify({ charge_lead_days: daysToNextMonth }) }];
    await run();
    expect(nextCompetenceCreated()).toBe(true);
    vi.useRealTimers();
  });
});

describe("incentivo automático de frequência", () => {
  it("recupera no dia seguinte o aviso da família sem duplicar o aviso do menor", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-03T12:00:00Z"));
    calls.enrollments = [{ $id: "e", student_id: "s", status: "active", created_at: "2027-04-01" }];
    calls.extra = {
      failFamily: [{}],
      students: [{ $id: "s", profile_id: "p", status: "active" }],
      profiles: [{ $id: "p", role: "minor_student", status: "active" }, { $id: "g", role: "guardian", status: "active" }],
      guardian_student_links: [{ student_profile_id: "p", guardian_profile_id: "g", status: "active" }],
      lessons: ["2027-04-01", "2027-04-02"].map(day => ({ $id: day, lesson_date: day, status: "completed" })),
      attendance_records: ["2027-04-01", "2027-04-02"].map(day => ({ lesson_id: day, enrollment_id: "e", status: "absent" }))
    };
    expect((await run()).result).toMatchObject({ body: { ok: false } });
    vi.setSystemTime(new Date("2027-04-04T12:00:00Z"));
    expect((await run()).result).toMatchObject({ body: { ok: true } });
    const notices = calls.extra.notifications.filter(row => String(row.dedupe_key).startsWith("retention:"));
    expect(notices).toHaveLength(2);
    expect(notices.map(row => row.dedupe_key)).toEqual([
      "retention:s:2027-04-01:warning:student", "retention:s:2027-04-01:warning:family"
    ]);
  });
  it("avisa o menor e os responsáveis ativos, respeita o intervalo e reinicia após o retorno", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const onDay = async (day: string) => {
      vi.setSystemTime(new Date(day + "T12:00:00Z"));
      const { result } = await run();
      expect(result).toMatchObject({ body: { ok: true } });
    };
    calls.enrollments = [{ $id: "e", student_id: "s", status: "active", created_at: "2027-04-01" }];
    calls.extra = {
      students: [{ $id: "s", profile_id: "p", status: "active" }],
      profiles: [
        { $id: "p", role: "minor_student", status: "active" },
        { $id: "g", role: "guardian", status: "active" },
        { $id: "x", role: "guardian", status: "inactive" }
      ],
      guardian_student_links: ["g", "x"].map((id) => ({ student_profile_id: "p", guardian_profile_id: id, status: "active" })),
      lessons: [], attendance_records: []
    };
    const lesson = (day: string, status = "absent") => {
      calls.extra.lessons.push({ $id: day, lesson_date: day, status: "completed" });
      calls.extra.attendance_records.push({ lesson_id: day, enrollment_id: "e", student_id: "s", status });
    };
    const notices = () => (calls.extra.notifications ?? []).filter((row) => String(row.dedupe_key).startsWith("retention:"));
    lesson("2027-04-01");
    lesson("2027-04-02");
    await onDay("2027-04-03");
    await onDay("2027-04-03");
    expect(notices().map((row) => row.action_url)).toEqual(["/aluno/frequencia", "/responsavel/dependentes/p/frequencia"]);
    const ids = notices().map((row) => row.$id);
    expect(calls.extra.notification_recipients.filter((row) => ids.includes(row.notification_id)).map((row) => row.profile_id)).toEqual(["p", "g"]);
    lesson("2027-04-04");
    await onDay("2027-04-09");
    expect(notices()).toHaveLength(2);
    await onDay("2027-04-10");
    expect(notices()[2].dedupe_key).toContain(":critical:");
    await onDay("2027-04-18");
    expect(notices()).toHaveLength(4);
    lesson("2027-04-19", "present");
    await onDay("2027-04-20");
    expect(notices()).toHaveLength(4);
    lesson("2027-04-21");
    lesson("2027-04-22");
    await onDay("2027-04-23");
    expect(notices()).toHaveLength(6);
  });
});

describe("daily-operations consolida as faltas do check-in", () => {
  it("grava falta automática para quem ficou sem registro e conclui a aula", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-20T03:15:00.000Z"));
    calls.extra = {
      lessons: [
        { $id: "ontem", training_class_id: "t1", status: "open", lesson_date: "2026-11-19T12:00:00.000Z" },
        { $id: "hoje", training_class_id: "t1", status: "open", lesson_date: "2026-11-20T12:00:00.000Z" }
      ],
      class_enrollments: [
        { $id: "link-a", training_class_id: "t1", enrollment_id: "e-a", student_id: "s-a", started_at: "2026-01-01T00:00:00.000Z" },
        { $id: "link-b", training_class_id: "t1", enrollment_id: "e-b", student_id: "s-b", started_at: "2026-01-01T00:00:00.000Z" }
      ],
      attendance_records: [{ lesson_id: "ontem", class_enrollment_id: "link-a", status: "present" }]
    };
    const { result } = await run();
    expect(result).toMatchObject({ body: { ok: true, absencesRecorded: 1, lessonsClosed: 1 } });
    const absences = calls.created.filter((item) => item.tableId === "attendance_records");
    expect(absences).toEqual([{ tableId: "attendance_records", data: expect.objectContaining({ lesson_id: "ontem", class_enrollment_id: "link-b", student_id: "s-b", status: "absent", source: "auto" }) }]);
    expect(calls.updated.filter((item) => item.tableId === "lessons")).toEqual([{ tableId: "lessons", rowId: "ontem", data: expect.objectContaining({ status: "completed" }) }]);
    vi.useRealTimers();
  });
});

describe("lembretes automáticos do campeonato", () => {
  it("separa os links da família, protege pagamentos e não repete a mesma etapa", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-04-01T09:00:00Z"));
    calls.extra = {
      events: [{ $id: "estadual", title: "Estadual", status: "published" }],
      event_deadlines: ["weigh_in", "payment"].map((kind) => ({
        $id: kind, kind, label: kind, event_id: "estadual", due_at: "2027-04-03T12:00:00Z"
      })),
      event_registrations: [{ student_id: "a" }, { student_id: "b" }, { student_id: "a" }],
      students: [{ $id: "a", profile_id: "menor" }, { $id: "b", profile_id: "adulto" }],
      profiles: [
        { $id: "menor", role: "minor_student", status: "active" },
        { $id: "adulto", role: "adult_student", status: "active" },
        { $id: "pai", role: "guardian", status: "active" },
        { $id: "inativo", role: "guardian", status: "inactive" }
      ],
      guardian_student_links: ["pai", "inativo"].map((guardian_profile_id) => ({
        student_profile_id: "menor", guardian_profile_id, status: "active"
      }))
    };
    const messages = () => calls.extra.notifications.filter((n) => !String(n.dedupe_key).endsWith(":admin")).map((n) => [
      n.dedupe_key, n.action_url,
      calls.extra.notification_recipients.filter((r) => r.notification_id === n.$id).map((r) => r.profile_id)
    ]);
    await run();
    await run();
    expect(messages()).toEqual([
      ["event-deadline:weigh_in:upcoming:a:minor", "/aluno/eventos/estadual", ["menor"]],
      ["event-deadline:weigh_in:upcoming:a", "/responsavel/dependentes/menor/eventos/estadual", ["pai"]],
      ["event-deadline:weigh_in:upcoming:b", "/aluno/eventos/estadual", ["adulto"]],
      ["event-deadline:payment:upcoming:a", "/responsavel/dependentes/menor/eventos/estadual", ["pai"]],
      ["event-deadline:payment:upcoming:b", "/aluno/eventos/estadual", ["adulto"]]
    ]);
    vi.setSystemTime(new Date("2027-04-03T09:00:00Z"));
    await run();
    expect(messages().filter(([key]) => String(key).includes(":today:"))).toHaveLength(5);
  });
});
