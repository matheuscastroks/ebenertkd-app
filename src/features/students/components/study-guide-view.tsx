"use client";

import { SelectField, SelectItem } from "@/components/ui/select";
import { useState } from "react";
import { BookOpen, CircleHelp, Languages, ListChecks, LockKeyhole, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBeltLabels, useBeltRanks } from "@/components/academy-config-provider";
import { findRank } from "@/features/academy/belt-rules";
import { rankShortLabel, type RankKey } from "@/features/academy/ranks";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { KOREAN_COMMANDS, KOREAN_NUMBERS, TAEKWONDO_TENETS } from "../study-foundations";
import type { AnnotatedStudyModule } from "../study-catalog";
import { DOJANG_ETIQUETTE, FOUNDATIONS_QUIZ } from "../study-resources";
import { PoomsaePlayer } from "./poomsae-player";
import { StudyQuiz } from "./study-quiz";

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");

function Vocabulary() {
  const [query, setQuery] = useState("");
  const filter = normalize(query.trim());
  const commands = KOREAN_COMMANDS.filter(({ term, meaning }) => normalize(`${term} ${meaning}`).includes(filter));
  const numbers = KOREAN_NUMBERS.filter(({ number, term }) => normalize(`${number} ${term}`).includes(filter));

  return (
    <div className="space-y-5">
      <div className="max-w-sm space-y-1.5">
        <label htmlFor="study-vocabulary" className="text-sm font-medium">Buscar no vocabulário</label>
        <Input id="study-vocabulary" type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="h-11" placeholder="Ex.: saudação, Joonbi ou 3" />
      </div>
      {commands.length === 0 && numbers.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">Nenhum termo encontrado.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {commands.length > 0 ? (
            <section className="min-w-0 space-y-2">
              <h2 className="text-base font-semibold">Comandos e termos do dojang</h2>
              <dl className="divide-y divide-border rounded-xl bg-card">
                {commands.map(({ term, meaning }) => (
                  <div key={term} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-3 text-sm">
                    <dt className="font-semibold">{term}</dt>
                    <dd className="text-muted-foreground">{meaning}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {numbers.length > 0 ? (
            <section className="min-w-0 space-y-2">
              <h2 className="text-base font-semibold">Contagem de 1 a 10</h2>
              <dl className="divide-y divide-border rounded-xl bg-card">
                {numbers.map(({ number, term }) => (
                  <div key={number} className="flex items-center gap-4 px-4 py-3 text-sm">
                    <dt className="w-6 tabular-nums text-muted-foreground">{number}</dt>
                    <dd className="font-semibold">{term}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Principles() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Princípios do Taekwondo</h2>
        <dl className="divide-y divide-border rounded-xl bg-card">
          {TAEKWONDO_TENETS.map(({ korean, name, description }) => (
            <div key={korean} className="space-y-1 px-4 py-3">
              <dt className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{name}</span>
                <span className="text-xs text-muted-foreground">{korean}</span>
              </dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Etiqueta no dojang</h2>
        <ol className="divide-y divide-border rounded-xl bg-card">
          {DOJANG_ETIQUETTE.map(({ title, detail }) => (
            <li key={title} className="space-y-1 px-4 py-3">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function StudyGuideView({ modules, currentRankKey }: {
  modules: AnnotatedStudyModule[];
  currentRankKey: RankKey;
}) {
  const ranks = useBeltRanks();
  const { formLabel, levelLabel } = useBeltLabels();
  const [selectedKey, setSelectedKey] = useState<RankKey>(currentRankKey);
  const [tab, setTab] = useState("central");
  const activeModule = modules.find((item) => item.rankKey === selectedKey && item.accessState !== "preview")
    ?? modules.findLast((item) => item.accessState !== "preview");

  if (!activeModule) return <p className="text-sm text-muted-foreground">Nenhum estudo disponível.</p>;

  const title = findRank(ranks, activeModule.rankKey)?.form_name || activeModule.poomsae;

  const showsCatalogForm = title === activeModule.poomsae;
  const topics = [
    { key: "central", label: "Explorar", icon: BookOpen },
    { key: "poomsae", label: formLabel, icon: BookOpen },
    { key: "vocabulary", label: "Vocabulário", icon: Languages },
    { key: "tenets", label: "Princípios e etiqueta", icon: ListChecks },
    { key: "quiz", label: "Quiz", icon: CircleHelp },
  ];

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-5">
      <header className="academy-panel space-y-4 rounded-xl bg-card p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Taekwondo</p>
          <h2 className="text-2xl font-semibold tracking-tight">Sua central de estudos</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">Revise as formas da sua graduação, consulte termos do treino e pratique com o quiz.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <BeltBadge rankKey={currentRankKey} size="sm" />
          <Button type="button" variant="outline" onClick={() => { setSelectedKey(currentRankKey); setTab("poomsae"); }}>Estudar minha faixa</Button>
        </div>
      </header>
      <TabsList aria-label="Áreas de estudo" className="flex h-auto w-full flex-wrap justify-start gap-1">
        {topics.map(({ key, label, icon: Icon }) => (
          <TabsTrigger key={key} value={key} className="min-h-11 gap-1.5 whitespace-normal px-2 text-center">
            <Icon aria-hidden="true" className="size-4 shrink-0" />{label}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="central">
        <div className="grid items-stretch gap-4 sm:grid-cols-2">
          {[
            { key: "poomsae", label: formLabel, detail: "Veja a demonstração e revise as técnicas da sua graduação.", icon: Play },
            { key: "vocabulary", label: "Vocabulário do treino", detail: "Consulte comandos, significados e a contagem em coreano.", icon: Languages },
            { key: "tenets", label: "Princípios e etiqueta", detail: "Relembre os princípios do Taekwondo e os cuidados no dojang.", icon: ListChecks },
            { key: "quiz", label: "Teste seus conhecimentos", detail: "Pratique os fundamentos e receba uma explicação a cada resposta.", icon: CircleHelp },
          ].map(({ key, label, detail, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setTab(key)}
              className="group flex min-h-36 flex-col items-start gap-3 rounded-xl bg-card p-5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <span className="font-semibold">{label}</span>
              <span className="max-w-[48ch] text-sm leading-relaxed text-muted-foreground">{detail}</span>
            </button>
          ))}
        </div>
      </TabsContent>

      {tab === "poomsae" || tab === "quiz" ? (
        <div className="max-w-sm space-y-1.5">
          <label htmlFor="study-rank" className="text-sm font-medium">Faixa de estudo</label>
          <SelectField id="study-rank" value={activeModule.rankKey} onValueChange={(value) => setSelectedKey(value as RankKey)} className="min-h-11">
            {modules.map(({ rankKey, accessState }) => (
              <SelectItem key={rankKey} value={rankKey} disabled={accessState === "preview"}>{findRank(ranks, rankKey)?.display_name ?? rankShortLabel(rankKey, levelLabel)} · {accessState === "current" ? "Atual" : accessState === "review" ? "Revisão" : "Próxima graduação"}</SelectItem>
            ))}
          </SelectField>
        </div>
      ) : null}

      <TabsContent value="poomsae">
        <article className="divide-y divide-border rounded-xl bg-card">
          <header className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
            <div className="min-w-0 space-y-2">
              <BeltBadge rankKey={activeModule.rankKey} size="sm" />
              <h2 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">{title}</h2>
              {showsCatalogForm ? <p className="text-sm text-muted-foreground">{activeModule.trigram} · {activeModule.movements} movimentos</p> : null}
            </div>

          </header>
          <div className="p-4 sm:p-5">
            <PoomsaePlayer key={title} form={title} />
          </div>
          {showsCatalogForm ? (
            <div className="space-y-4 p-4 sm:p-5">
              <p className="max-w-[65ch] text-sm leading-relaxed">{activeModule.meaning}</p>
              <div className="grid gap-5 md:grid-cols-2">
                <section className="space-y-2">
                  <h3 className="font-semibold">Pontos de atenção</h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">{activeModule.focusPoints.map((point) => <li key={point}>{point}</li>)}</ul>
                </section>
                <section className="space-y-2">
                  <h3 className="font-semibold">Técnicas da faixa</h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">{activeModule.keyTechniques.map((technique) => <li key={technique}>{technique}</li>)}</ul>
                </section>
              </div>
            </div>
          ) : (
            <p className="p-4 text-sm text-muted-foreground sm:p-5">Confira com o professor o conteúdo da forma adotada pela academia.</p>
          )}
        </article>
      </TabsContent>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
        <p>Os conteúdos das próximas graduações são liberados conforme você avança de faixa.</p>
      </div>
      <TabsContent value="vocabulary"><Vocabulary /></TabsContent>
      <TabsContent value="tenets"><Principles /></TabsContent>
      <TabsContent value="quiz" forceMount className="data-[state=inactive]:hidden">
        <StudyQuiz key={activeModule.rankKey} questions={showsCatalogForm ? [...activeModule.quiz, ...FOUNDATIONS_QUIZ] : FOUNDATIONS_QUIZ} />
      </TabsContent>
    </Tabs>
  );
}
