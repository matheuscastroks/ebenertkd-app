import { confirmTrainingMissionAction, publishTrainingMissionAction } from "@/app/actions/missions";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { listMissionsForStudent, listOpenTrainingMissions } from "@/features/students/mission-service";
import { formatBusinessDateBr, saoPauloToday } from "@/lib/dates";

const formatMissionDeadline = (endsAt: string) => formatBusinessDateBr(saoPauloToday(new Date(endsAt)));

export async function TrainingMissionSettings({ status }: { status?: string }) {
  const missions = await listOpenTrainingMissions();

  return (
    <section className="max-w-2xl space-y-5 rounded-xl bg-card p-5">
      <h2 className="text-base font-semibold">Missões de treino</h2>
      {status === "publicada" ? <p role="status" className="text-sm text-success-foreground">Missão publicada.</p> : null}
      {status === "erro" ? <p role="alert" className="text-sm text-destructive">Não foi possível publicar. Confira os campos e o prazo.</p> : null}
      <form action={publishTrainingMissionAction} className="grid gap-4">
        <label className="grid gap-2 text-sm">Título<Input name="title" required minLength={3} maxLength={128} /></label>
        <label className="grid gap-2 text-sm">O que o aluno precisa fazer<Textarea name="description" required minLength={3} maxLength={500} /></label>
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <legend className="mb-2">Tipo de missão</legend>
          <label className="inline-flex min-h-10 items-center gap-2"><input type="radio" name="kind" value="training" defaultChecked />Treino</label>
          <label className="inline-flex min-h-10 items-center gap-2"><input type="radio" name="kind" value="poomsae" />Poomsae</label>
        </fieldset>
        <label className="grid max-w-xs gap-2 text-sm">Prazo<Input name="day" type="date" min={saoPauloToday()} required /></label>
        <FormSubmitButton className="justify-self-start">Publicar missão</FormSubmitButton>
      </form>
      {missions.length ? (
        <ul aria-label="Missões publicadas" className="divide-y divide-border border-t border-border">
          {missions.map((mission) => <li key={mission.$id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
            <span className="font-medium">{mission.title}</span>
            <span className="text-muted-foreground">Até {formatMissionDeadline(mission.ends_at)}</span>
          </li>)}
        </ul>
      ) : null}
    </section>
  );
}

export async function TrainingMissions({ studentId, coach = false }: { studentId: string; coach?: boolean }) {
  const now = new Date();
  const missions = (await listMissionsForStudent(studentId)).filter((mission) => !coach || new Date(mission.ends_at) >= now);
  if (!missions.length) return null;

  return (
    <section className="space-y-3 rounded-xl bg-card p-5">
      <h2 className="text-base font-semibold">Missões</h2>
      <ul className="divide-y divide-border">
        {missions.map((mission) => (
          <li key={mission.$id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 space-y-1">
              <h3 className="break-words text-sm font-medium">{mission.title}</h3>
              <p className="break-words text-sm text-muted-foreground">{mission.description}</p>
              <p className="text-xs text-muted-foreground">{mission.kind === "poomsae" ? "Poomsae" : "Treino"} · Até {formatMissionDeadline(mission.ends_at)}</p>
            </div>
            {mission.completed ? <span className="text-sm font-medium text-success-foreground">Concluída</span> : coach ? (
              <form action={confirmTrainingMissionAction.bind(null, studentId, mission.$id)}>
                <FormSubmitButton variant="outline" size="sm">Confirmar conclusão</FormSubmitButton>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
