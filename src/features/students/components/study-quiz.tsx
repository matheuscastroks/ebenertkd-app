"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { StudyQuizQuestion } from "../study-catalog";

export function StudyQuiz({ questions }: { questions: readonly StudyQuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const question = questions[index];

  function advance() {
    setIndex(index + 1);
    setChoice(null);
    setChecked(false);
    headingRef.current?.focus();
  }

  function retry() {
    setIndex(0);
    setScore(0);
    headingRef.current?.focus();
  }

  return (
    <div className="max-w-2xl space-y-5 rounded-xl bg-card p-4 sm:p-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">Quiz de revisão</h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            {question ? `Questão ${index + 1} de ${questions.length}` : "Revisão concluída"}
          </p>
        </div>
        <Progress value={((index + Number(checked)) / questions.length) * 100} aria-label="Progresso do quiz" />
      </div>
      {question ? (
        <>
          <fieldset className="min-w-0 space-y-2" disabled={checked} key={question.id}>
            <legend className="mb-2 font-medium">{question.question}</legend>
            {question.options.map((option, optionIndex) => (
              <label key={option} className={cn("flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm", checked && optionIndex === question.correctIndex ? "border-success/50 bg-success-soft text-success-foreground" : "border-border", !checked && "cursor-pointer has-checked:border-primary has-checked:bg-muted")}>
                <input
                  type="radio"
                  name="study-answer"
                  className="size-4 shrink-0 accent-primary"
                  checked={choice === optionIndex}
                  onChange={() => setChoice(optionIndex)}
                />
                {option}
              </label>
            ))}
          </fieldset>
          {checked ? (
            <div className="space-y-3">
              <p role="status" className="text-sm leading-relaxed"><strong>{choice === question.correctIndex ? "Correto." : "Resposta correta."}</strong> {question.explanation}</p>
              <Button type="button" className="min-h-11" onClick={advance}>{index + 1 === questions.length ? "Ver resultado" : "Próxima pergunta"}</Button>
            </div>
          ) : (
            <Button type="button" className="min-h-11" disabled={choice === null} onClick={() => {
              if (choice === question.correctIndex) setScore(score + 1);
              setChecked(true);
            }}>Conferir resposta</Button>
          )}
        </>
      ) : (
        <div className="space-y-3" aria-live="polite">
          <p className="text-2xl font-semibold tabular-nums">{score} de {questions.length} acertos</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={retry}>Refazer quiz</Button>
        </div>
      )}
    </div>
  );
}
