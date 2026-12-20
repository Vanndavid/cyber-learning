"use client";

import { useState } from "react";
import { CheckCircle2, ListChecks, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/lib/content/types";
import { useProgress } from "@/lib/progress";
import { XP } from "@/lib/xp";
import { toast } from "@/components/Toaster";

export function Quiz({ id, title, questions }: { id: string; title?: string; questions: QuizQuestion[] }) {
  const { state, solve } = useProgress();
  const solveId = `quiz:${id}`;
  const alreadySolved = !!state.solved[solveId];
  // index of the chosen option per question; null = unanswered
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  // questions the learner has answered correctly at least once
  const [correct, setCorrect] = useState<boolean[]>(() => questions.map(() => false));

  function choose(qi: number, oi: number) {
    if (picked[qi] !== null) return;
    const nextPicked = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(nextPicked);
    if (oi === questions[qi].answer) {
      const nextCorrect = correct.map((c, i) => (i === qi ? true : c));
      setCorrect(nextCorrect);
      if (nextCorrect.every(Boolean) && solve(solveId, XP.quiz)) {
        toast("Quiz aced!", XP.quiz);
      }
    }
  }

  function retry(qi: number) {
    setPicked((p) => p.map((v, i) => (i === qi ? null : v)));
  }

  const score = correct.filter(Boolean).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-700 bg-ink-850">
      <div className="flex items-center justify-between gap-4 border-b border-ink-700 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <ListChecks className="size-5 text-ai" />
          <h3 className="font-semibold">{title ?? "Knowledge check"}</h3>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${alreadySolved ? "bg-cyber/10 text-cyber" : "bg-ink-700 text-ink-300"}`}>
          {alreadySolved ? "Completed" : `${score}/${questions.length} correct`}
        </span>
      </div>
      <ol className="divide-y divide-ink-700">
        {questions.map((q, qi) => {
          const choice = picked[qi];
          const answered = choice !== null;
          const isRight = answered && choice === q.answer;
          return (
            <li key={qi} className="p-5">
              <p className="font-medium text-ink-100">
                <span className="mr-2 text-ink-400">{qi + 1}.</span>
                {q.q}
              </p>
              <div className="mt-4 grid gap-2">
                {q.options.map((opt, oi) => {
                  let cls = "border-ink-700 bg-ink-900/50 hover:border-ink-500 text-ink-300";
                  if (answered) {
                    if (oi === choice && isRight) cls = "border-cyber/60 bg-cyber/10 text-ink-100";
                    else if (oi === choice) cls = "border-rose-400/60 bg-rose-400/10 text-ink-100";
                    else cls = "border-ink-700 bg-ink-900/30 text-ink-400";
                  }
                  return (
                    <button
                      key={oi}
                      onClick={() => choose(qi, oi)}
                      disabled={answered}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                    >
                      <span className="mt-px font-mono text-xs text-ink-400">{String.fromCharCode(65 + oi)}</span>
                      <span className="flex-1">{opt}</span>
                      {answered && oi === choice && (isRight ? <CheckCircle2 className="size-4 text-cyber" /> : <XCircle className="size-4 text-rose-400" />)}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${isRight ? "bg-cyber/5 text-ink-300" : "bg-rose-400/5 text-ink-300"}`}>
                  {isRight ? (
                    <p>
                      <span className="font-semibold text-cyber">Correct. </span>
                      {q.explain}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p>
                        <span className="font-semibold text-rose-300">Not quite.</span> Think it through and try again.
                      </p>
                      <button onClick={() => retry(qi)} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-1.5 text-xs text-ink-100 hover:border-ink-400">
                        <RotateCcw className="size-3.5" /> Retry
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
