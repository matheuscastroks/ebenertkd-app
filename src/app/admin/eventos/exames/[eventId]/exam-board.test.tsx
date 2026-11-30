import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/app/actions/exams", () => ({ cancelExamEventAction: vi.fn(), cancelExamParticipantAction: vi.fn() }));
vi.mock("@/features/exams/service", () => ({ getExamEventBundle: vi.fn() }));
vi.mock("@/features/academy/config-service", () => ({
  getBeltRanks: vi.fn(async () => []),
  getPolicy: vi.fn(async (key: string) =>
    key === "belts" ? { level_label: "Gub" } : { allow_skip_grades: false }
  ),
}));
vi.mock("@/features/academy/belt-rules", () => ({ examTargetRanks: () => ["gub-8"], toPublicRank: (rank: unknown) => rank }));
vi.mock("@/features/billing/components/exam-result-actions", () => ({ ExamResultActions: () => null }));
vi.mock("@/features/exams/components/enroll-participant-form", () => ({ EnrollParticipantForm: () => null }));
vi.mock("@/features/students/components/student-avatar", () => ({ StudentAvatar: () => null }));
vi.mock("@/features/students/components/belt-badge", () => ({ BeltBadge: () => null }));
import { getExamEventBundle } from "@/features/exams/service";
import { ExamBundleSections } from "./exam-board";

vi.mock("@/app/actions/exam-study", () => ({ publishExamStudyAction: vi.fn() }));

const bundle = (status: string) => ({
  event: { $id: "e1", name: "Exame de novembro", status, event_date: "2099-11-30", default_fee_cents: 8000 },
  participants: [],
  eligibleStudents: [{ student: { $id: "s1", full_name: "Ana Silva", rank_key: "gub-9" }, photoDocumentId: null }],
});

describe("banca de exame", () => {
  it("não repete os indicadores num resumo e liga a inscrição à Aptidão", async () => {
    vi.mocked(getExamEventBundle).mockResolvedValue(bundle("open") as never);
    render(await ExamBundleSections({ eventId: "e1" }));
    expect(screen.queryByText("Resumo do exame")).not.toBeInTheDocument();
    expect(screen.getAllByText("Arrecadação prevista")).toHaveLength(1);
    expect(screen.getByText("Convidar alunos")).toBeInTheDocument();
    expect(screen.getByText(/Taxa padrão R\$\s?80,00/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver quem cumpriu tempo e presenças/ })).toHaveAttribute("href", "/admin/eventos/exames/elegibilidade?status=eligible");
    expect(screen.getByText("Cancelar exame")).toBeInTheDocument();
  });

  it("conta na arrecadação e nos inscritos apenas quem aceitou", async () => {
    const candidates = [
      { id: "pending", name: "Paulo", status: "invited", fee: 20000 },
      { id: "declined", name: "Lia", status: "declined", fee: 30000 },
      { id: "registered", name: "Bia", status: "registered", fee: 8000 }
    ];
    vi.mocked(getExamEventBundle).mockResolvedValue({
      ...bundle("planned"),
      participants: candidates.map(({ id, name, status, fee }) => ({
        student: { $id: id, full_name: name, rank_key: "gub-9" },
        participant: {
          $id: "p-" + id, status, target_rank_key: "gub-8", fee_cents: fee, reply_due_on: "2099-11-29"
        },
        photoDocumentId: null
      }))
    } as never);
    render(await ExamBundleSections({ eventId: "e1" }));
    expect(screen.getByText("Inscritos").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByText("Arrecadação prevista").nextElementSibling).toHaveTextContent(/80,00/);
    expect(screen.getByText("Aguardando resposta")).toBeInTheDocument();
    expect(screen.getByText("Convite recusado")).toBeInTheDocument();
    expect(screen.getByText("Participação confirmada")).toBeInTheDocument();
  });

  it("esconde o cancelamento quando a banca já terminou", async () => {
    vi.mocked(getExamEventBundle).mockResolvedValue(bundle("completed") as never);
    render(await ExamBundleSections({ eventId: "e1" }));
    expect(screen.queryByText("Cancelar exame")).not.toBeInTheDocument();
    expect(screen.getByText("Convites encerrados.")).toBeInTheDocument();
    expect(screen.queryByText(/Homologada/)).not.toBeInTheDocument();
  });
});
