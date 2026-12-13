"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";
import { recordOnboardingEvent } from "@/app/actions/onboarding-metrics";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ROUTES } from "@/lib/navigation/routes";
import type { OnboardingRole } from "../types";
import { OnboardingChecklist } from "./onboarding-checklist";
import { completeFirstStep, firstStepsChanged, firstStepsKey, readFirstSteps } from "./first-step-completion";

type Step = { label: string; href: string; hint: string; confirmsCompletion?: boolean };

const steps: Record<OnboardingRole, Step[]> = {
  admin: [
    { label: "Abrir turmas", href: ROUTES.adminClasses, hint: "Escolha a turma para abrir o treino e fazer a chamada." },
    { label: "Consultar elegíveis para exame", href: ROUTES.adminExamEligibility, hint: "Confira quem atende aos critérios de graduação.", confirmsCompletion: true },
    { label: "Conferir matrículas", href: ROUTES.adminEnrollments, hint: "Abra uma ficha para revisar os dados do aluno." }
  ],
  adult_student: [
    { label: "Salvar minha ficha", href: ROUTES.studentEnrollment, hint: "Você pode salvar um rascunho e continuar depois.", confirmsCompletion: true },
    { label: "Consultar agenda", href: ROUTES.studentCalendar, hint: "Selecione uma data para ver o treino da sua turma.", confirmsCompletion: true },
    { label: "Ver minha evolução", href: ROUTES.studentEvolution, hint: "Consulte sua faixa e o histórico de graduação.", confirmsCompletion: true }
  ],
  minor_student: [
    { label: "Ver minha evolução", href: ROUTES.studentEvolution, hint: "Veja sua faixa e seu histórico de graduação.", confirmsCompletion: true },
    { label: "Consultar meus treinos", href: ROUTES.studentAttendance, hint: "Confira as presenças registradas pelo professor." },
    { label: "Ver minhas conquistas", href: ROUTES.studentAchievements, hint: "Veja as conquistas que seus treinos já renderam." }
  ],
  guardian: [
    { label: "Abrir dependentes", href: ROUTES.guardianDependents, hint: "Selecione um dependente para consultar sua frequência." },
    { label: "Consultar avisos", href: ROUTES.notifications, hint: "Abra um aviso para consultar os detalhes." },
    { label: "Conferir minhas configurações", href: ROUTES.settings, hint: "Escolha quais notificações deseja receber." }
  ]
};

const home = { admin: ROUTES.admin, adult_student: ROUTES.student, minor_student: ROUTES.student, guardian: ROUTES.guardian };

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(firstStepsChanged, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(firstStepsChanged, listener);
  };
}

export function PortalFirstSteps({ role, profileId, capabilities }: { role: OnboardingRole; profileId: string; capabilities: string[] }) {
  const pathname = usePathname();
  const currentRole = pathname?.startsWith(ROUTES.guardian) && capabilities.includes("guardian") ? "guardian" : role;
  const storageKey = firstStepsKey(profileId);
  const focusKey = `${storageKey}:focus:${currentRole}`;
  const snapshot = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(storageKey) ?? "[]"; } catch { return "[]"; }
  }, () => null);
  const focus = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(focusKey); } catch { return null; }
  }, () => null);

  useEffect(() => {
    if (pathname && steps[currentRole].some((step) => step.href === pathname && !step.confirmsCompletion)) {
      completeFirstStep(profileId, pathname);
    }
  }, [profileId, pathname, currentRole]);

  const visited = readFirstSteps(snapshot);
  const items = steps[currentRole].map((step) => ({ ...step, id: step.href, completed: visited.includes(step.href) }));
  const chosen = items.find((item) => item.id === focus && !item.completed);
  const orderedItems = chosen ? [chosen, ...items.filter((item) => item.id !== chosen.id)] : items;
  const finished = items.every((item) => item.completed);
  useEffect(() => {
    if (finished && pathname === home[currentRole]) {
      void recordOnboardingEvent("finished").catch(() => undefined);
    }
  }, [finished, pathname, currentRole]);
  if (snapshot === null) return null;
  const current = items.find((item) => item.href === pathname);
  const isHome = pathname === home[currentRole];
  if (!current && (!isHome || finished)) return null;
  return createPortal(<Popover key={pathname} onOpenChange={(open) => {
    if (open && isHome) void recordOnboardingEvent("started").catch(() => undefined);
  }}>
    <PopoverTrigger asChild>
      <Button variant="secondary" className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 min-h-11 rounded-full border border-border px-4 shadow-md md:right-6 md:bottom-6">
        <CircleHelp aria-hidden="true" />{isHome ? "Primeiros passos" : "Ajuda nesta tela"}
      </Button>
    </PopoverTrigger>
    <PopoverContent side="top" align="end" sideOffset={8} collisionPadding={12} aria-label="Orientação" className="max-h-[var(--radix-popover-content-available-height)] w-96 max-w-[calc(100vw-1.5rem)] overflow-y-auto">
      {current ? <div className="space-y-1 p-2"><h2 className="font-semibold">{current.label}</h2><p>{current.hint}</p></div> :
        <OnboardingChecklist role={currentRole} prompt={chosen ? "Continue de onde parou" : "O que você quer fazer primeiro?"} items={orderedItems}
          onChoose={({ id }) => {
            try {
              localStorage.setItem(focusKey, id);
              window.dispatchEvent(new Event(firstStepsChanged));
            } catch { /* The chosen task still opens. */ }
          }} />}
    </PopoverContent>
  </Popover>, document.body);
}
