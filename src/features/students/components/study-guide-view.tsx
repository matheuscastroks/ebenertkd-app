"use client";

import { useState } from "react";
import { BookOpen, CircleHelp, Languages, ListChecks, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBeltLabels, useBeltRanks } from "@/components/academy-config-provider";
import { findRank } from "@/features/academy/belt-rules";
import { rankShortLabel, type RankKey } from "@/features/academy/ranks";
import { BeltBadge } from "@/features/students/components/belt-badge";
import { KOREAN_COMMANDS, KOREAN_NUMBERS, TAEKWONDO_TENETS, type AnnotatedStudyModule } from "../study-catalog";
import { DOJANG_ETIQUETTE, FOUNDATIONS_QUIZ, KUKKIWON_CHANNEL, poomsaeVideoUrl } from "../study-resources";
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
  const [tab, setTab] = useState("poomsae");
  const activeModule = modules.find((item) => item.rankKey === selectedKey)
    ?? modules.findLast((item) => item.accessState !== "preview")
    ?? modules[0];

  if (!activeModule) return <p className="text-sm text-muted-foreground">Nenhum estudo disponível.</p>;

  const title = findRank(ranks, activeModule.rankKey)?.form_name || activeModule.poomsae;
  const video = poomsaeVideoUrl(title);
  const showsCatalogForm = title === activeModule.poomsae;
  const topics = [
    { key: "poomsae", label: formLabel, icon: BookOpen },
    { key: "vocabulary", label: "Vocabulário", icon: Languages },
    { key: "tenets", label: "Princípios e etiqueta", icon: ListChecks },
    { key: "quiz", label: "Quiz", icon: CircleHelp },
  ];

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-5">
      <TabsList aria-label="Áreas de estudo" className="grid h-auto w-full max-w-3xl grid-cols-2 gap-1 sm:grid-cols-4">
        {topics.map(({ key, label, icon: Icon }) => (
          <TabsTrigger key={key} value={key} className="min-h-11 gap-1.5 whitespace-normal px-2 text-center">
            <Icon aria-hidden="true" className="size-4 shrink-0" />{label}
          </TabsTrigger>
        ))}
      </TabsList>

      {tab === "poomsae" || tab === "quiz" ? (
        <div className="max-w-sm space-y-1.5">
          <label htmlFor="study-rank" className="text-sm font-medium">Faixa de estudo</label>
          <select id="study-rank" value={activeModule.rankKey} onChange={(event) => setSelectedKey(event.target.value as RankKey)} className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            {modules.map(({ rankKey, accessState }) => (
              <option key={rankKey} value={rankKey}>{findRank(ranks, rankKey)?.display_name ?? rankShortLabel(rankKey, levelLabel)} · {accessState === "current" ? "Atual" : accessState === "review" ? "Revisão" : "Prévia"}</option>
            ))}
          </select>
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
            <Button asChild variant="outline" className="min-h-11">
              <a href={video ?? KUKKIWON_CHANNEL} target="_blank" rel="noreferrer">
                <Play aria-hidden="true" className="size-4" />{video ? "Ver demonstração no YouTube" : "Ver canal da Kukkiwon"}
              </a>
            </Button>
          </header>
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
      <TabsContent value="vocabulary"><Vocabulary /></TabsContent>
      <TabsContent value="tenets"><Principles /></TabsContent>
      <TabsContent value="quiz" forceMount className="data-[state=inactive]:hidden">
        <StudyQuiz key={activeModule.rankKey} questions={showsCatalogForm ? [...activeModule.quiz, ...FOUNDATIONS_QUIZ] : FOUNDATIONS_QUIZ} />
      </TabsContent>
    </Tabs>
  );
}
