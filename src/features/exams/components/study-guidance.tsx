import Link from "next/link";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { BELT_STUDY_MODULES } from "@/features/students/study-catalog";
import type { ExamStudyGuidance } from "@/features/exams/types";
import { ROUTES } from "@/lib/navigation/routes";

export function StudyRevision({ study }: { study: ExamStudyGuidance }) {
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" });
  return <span>Revisão {study.revision} · <time dateTime={study.publishedAt}>{date.format(new Date(study.publishedAt))}</time></span>;
}

export function ExamStudyGuidanceSection({ study, targetRankKey, linkToGuide }: {
  study: ExamStudyGuidance;
  targetRankKey: string;
  linkToGuide?: boolean;
}) {
  const studyModule = BELT_STUDY_MODULES.find((item) => item.rankKey === targetRankKey);
  return (
    <section aria-label="Preparação para o exame" className="min-w-0 space-y-2 break-words border-t border-border pt-3 text-sm">
      <h3 className="font-semibold">Orientações da banca</h3>
      <p className="text-xs text-muted-foreground"><StudyRevision study={study} /></p>
      <p className="whitespace-pre-wrap">{study.guidance}</p>
      {studyModule ? (
        <details>
          <summary className="min-h-11 cursor-pointer py-3 font-medium text-primary">Consultar o guia da faixa pretendida</summary>
          <div className="ml-3 space-y-2 border-l border-border pl-3 text-muted-foreground">
            <BeltBadge rankKey={studyModule.rankKey} size="sm" />
            <ul className="list-disc space-y-1 pl-5">
              {studyModule.focusPoints.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
        </details>
      ) : null}
      {linkToGuide ? <Link className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4" href={ROUTES.studentStudies}>Abrir guia de estudos</Link> : null}
    </section>
  );
}
