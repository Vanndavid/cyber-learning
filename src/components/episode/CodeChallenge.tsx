"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CheckCircle2, Code2, Eye, Lightbulb, Loader2, Play, RotateCcw, XCircle } from "lucide-react";
import type { CodeTest } from "@/lib/content/types";
import { runTests, type RunResult } from "@/lib/runner";
import { useProgress } from "@/lib/progress";
import { XP } from "@/lib/xp";
import { toast } from "@/components/Toaster";

const Editor = dynamic(() => import("./Editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <div className="h-[260px] animate-pulse bg-ink-950" />,
});

export function CodeChallenge({
  id,
  title,
  prompt,
  starter,
  tests,
  hints,
  solution,
}: {
  id: string;
  title: string;
  prompt: string;
  starter: string;
  tests: CodeTest[];
  hints: string[];
  solution: string;
}) {
  const storageKey = `cyberlearn.code.${id}`;
  const { state, solve } = useProgress();
  const solveId = `code:${id}`;
  const solved = !!state.solved[solveId];

  const [code, setCode] = useState(() => {
    if (typeof window === "undefined") return starter;
    return window.localStorage.getItem(storageKey) ?? starter;
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [failedRuns, setFailedRuns] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  function update(value: string) {
    setCode(value);
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {}
  }

  async function run() {
    setRunning(true);
    const r = await runTests(code, tests);
    setResult(r);
    setRunning(false);
    const allPass = r.results.length === tests.length && r.results.every((t) => t.pass);
    if (allPass) {
      if (solve(solveId, XP.code)) toast(`${title}: all tests passing!`, XP.code);
    } else {
      setFailedRuns((n) => n + 1);
    }
  }

  const passed = result?.results.filter((r) => r.pass).length ?? 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-700 bg-ink-850">
      <div className="flex items-center justify-between gap-4 border-b border-ink-700 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Code2 className="size-5 text-aisec" />
          <h3 className="font-semibold">{title}</h3>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${solved ? "bg-cyber/10 text-cyber" : "bg-ink-700 text-ink-300"}`}>
          {solved ? "Solved" : `Code challenge · ${XP.code} XP`}
        </span>
      </div>
      <p className="px-5 py-4 text-sm leading-relaxed text-ink-300">{renderInlineCode(prompt)}</p>

      <div className="cm-theme-cl border-y border-ink-700">
        <Editor value={code} onChange={update} />
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <button
          onClick={run}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-lg bg-cyber-strong px-4 py-2 text-sm font-medium text-ink-950 hover:bg-cyber disabled:opacity-60"
        >
          {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Run tests
        </button>
        <button
          onClick={() => {
            update(starter);
            setResult(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-300 hover:text-ink-100"
        >
          <RotateCcw className="size-3.5" /> Reset
        </button>
        {hints.length > 0 && hintsShown < hints.length && (
          <button
            onClick={() => setHintsShown((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-300 hover:text-ink-100"
          >
            <Lightbulb className="size-3.5" /> Hint ({hintsShown + 1}/{hints.length})
          </button>
        )}
        {(failedRuns >= 2 || solved) && (
          <button
            onClick={() => setShowSolution((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-300 hover:text-ink-100"
          >
            <Eye className="size-3.5" /> {showSolution ? "Hide" : "Show"} solution
          </button>
        )}
        {result && !result.syntaxError && (
          <span className={`ml-auto text-sm font-medium ${passed === tests.length ? "text-cyber" : "text-ink-300"}`}>
            {passed}/{tests.length} tests passing
          </span>
        )}
      </div>

      {hintsShown > 0 && (
        <ul className="mx-5 mb-4 space-y-1.5 rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-sm text-amber-100/90">
          {hints.slice(0, hintsShown).map((h, i) => (
            <li key={i} className="flex gap-2">
              <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-300" /> {renderInlineCode(h)}
            </li>
          ))}
        </ul>
      )}

      {showSolution && (
        <pre className="mx-5 mb-4 overflow-x-auto rounded-xl border border-ink-700 bg-ink-950 p-4 font-mono text-[13px] leading-relaxed text-ink-100">{solution}</pre>
      )}

      {result && (
        <div className="border-t border-ink-700 bg-ink-900/60 px-5 py-4 font-mono text-[13px]">
          {result.syntaxError ? (
            <p className="text-rose-300">SyntaxError: {result.syntaxError}</p>
          ) : (
            <ul className="space-y-1.5">
              {result.results.map((r) => (
                <li key={r.name} className="flex items-start gap-2">
                  {r.pass ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyber" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-rose-400" />}
                  <span className={r.pass ? "text-ink-300" : "text-ink-100"}>
                    {r.name}
                    {r.error && <span className="block text-rose-300/90">{r.error}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {result.timedOut && <p className="mt-2 text-amber-300">Your code ran for more than 3 seconds. Is there an infinite loop?</p>}
          {result.logs.length > 0 && (
            <div className="mt-3 border-t border-ink-700 pt-3 text-ink-400">
              <p className="mb-1 text-xs uppercase tracking-wider">console</p>
              {result.logs.slice(0, 50).map((l, i) => (
                <p key={i} className="whitespace-pre-wrap text-ink-300">{l}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Renders `backtick` spans as inline code. */
export function renderInlineCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") ? (
      <code key={i} className="rounded bg-ink-700/70 px-1.5 py-0.5 font-mono text-[0.85em] text-fuchsia-200">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}
