"use client";

import { useEffect, useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

const PROMPTS = [
  {
    id: "fact",
    text: "The capital of France is",
    logits: { " Paris": 9.0, " a": 5.6, " the": 5.2, " located": 4.4, " known": 4.0, " not": 3.0, " Lyon": 2.6, " beautiful": 2.2, " home": 2.0, " pizza": -0.5 },
  },
  {
    id: "story",
    text: "Once upon a time, there was a",
    logits: { " little": 4.2, " young": 3.9, " king": 3.6, " girl": 3.5, " dragon": 3.2, " princess": 3.1, " man": 3.0, " robot": 2.4, " very": 2.2, " wizard": 2.1 },
  },
] as const;

type Row = { token: string; base: number; p: number; kept: boolean };

function distribution(logits: Record<string, number>, T: number, k: number, topP: number): Row[] {
  const entries = Object.entries(logits);
  const scaled = entries.map(([, l]) => l / T);
  const m = Math.max(...scaled);
  const exps = scaled.map((z) => Math.exp(z - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  const rows = entries
    .map(([token], i) => ({ token, base: exps[i] / sum, p: 0, kept: false }))
    .sort((a, b) => b.base - a.base);
  // top-k, then top-p over what's left
  const topK = rows.slice(0, k);
  const kSum = topK.reduce((s, r) => s + r.base, 0);
  let cum = 0;
  for (const r of topK) {
    if (cum < topP || cum === 0) r.kept = true;
    cum += r.base / kSum;
  }
  const keptSum = rows.filter((r) => r.kept).reduce((s, r) => s + r.base, 0);
  for (const r of rows) r.p = r.kept ? r.base / keptSum : 0;
  return rows;
}

function sample(rows: Row[]) {
  let x = Math.random();
  for (const r of rows) {
    if (!r.kept) continue;
    x -= r.p;
    if (x <= 0) return r.token;
  }
  return rows.find((r) => r.kept)!.token;
}

export default function SamplingLab() {
  const { solved, complete } = useLab("sampling");
  const [promptIdx, setPromptIdx] = useState(0);
  const [T, setT] = useState(1);
  const [k, setK] = useState(10);
  const [topP, setTopP] = useState(1);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [last, setLast] = useState<string | null>(null);

  const prompt = PROMPTS[promptIdx];
  const rows = useMemo(() => distribution(prompt.logits, T, k, topP), [prompt, T, k, topP]);
  const totalSamples = Object.values(counts).reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (prompt.id === "fact" && (rows.find((r) => r.token === " Paris")?.p ?? 0) >= 0.999) complete(1);
    if (prompt.id === "story" && rows.filter((r) => r.p >= 0.05).length >= 8) complete(2);
  }, [rows, prompt.id, complete]);

  function draw(n: number) {
    const next = { ...counts };
    let tok = "";
    for (let i = 0; i < n; i++) {
      tok = sample(rows);
      next[tok] = (next[tok] ?? 0) + 1;
    }
    setCounts(next);
    setLast(tok);
  }

  function resetSamples() {
    setCounts({});
    setLast(null);
  }

  return (
    <LabFrame id="sampling">
      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((p, i) => (
          <button
            key={p.id}
            onClick={() => {
              setPromptIdx(i);
              resetSamples();
            }}
            className={`rounded-lg border px-3 py-1.5 text-sm ${i === promptIdx ? "border-ai/60 bg-ai/10 text-ink-100" : "border-ink-600 text-ink-300 hover:border-ink-400"}`}
          >
            {i === 0 ? "Factual" : "Storyteller"}: “{p.text}…”
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Slider label="Temperature" value={T} min={0.05} max={2.5} step={0.05} onChange={(v) => { setT(v); resetSamples(); }} fmt={(v) => v.toFixed(2)} />
          <Slider label="Top-k" value={k} min={1} max={10} step={1} onChange={(v) => { setK(v); resetSamples(); }} fmt={(v) => String(v)} />
          <Slider label="Top-p" value={topP} min={0.05} max={1} step={0.05} onChange={(v) => { setTopP(v); resetSamples(); }} fmt={(v) => v.toFixed(2)} />
          <div className="space-y-2 text-sm">
            <p className={solved[0] ? "text-cyber" : "text-ink-300"}>{solved[0] ? "✓" : "○"} Factual: make <b>“ Paris”</b> ≥ 99.9% likely</p>
            <p className={solved[1] ? "text-cyber" : "text-ink-300"}>{solved[1] ? "✓" : "○"} Storyteller: get <b>8+ tokens</b> above 5%</p>
          </div>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-sm text-ink-300">
            {prompt.text}
            <span className="rounded bg-ai/20 px-1 text-ai">{last ?? "▁▁▁"}</span>
          </p>
          <ul className="mt-4 space-y-1.5">
            {rows.map((r) => (
              <li key={r.token} className="grid grid-cols-[90px_minmax(0,1fr)_56px_44px] items-center gap-3 text-sm">
                <span className={`truncate font-mono ${r.kept ? "text-ink-100" : "text-ink-600 line-through"}`}>{r.token.trim()}</span>
                <div className="relative h-5 overflow-hidden rounded bg-ink-800">
                  <div className="absolute inset-y-0 left-0 bg-ink-600/50" style={{ width: `${r.base * 100}%` }} />
                  <div className="absolute inset-y-0 left-0 bg-ai transition-all duration-300" style={{ width: `${r.p * 100}%` }} />
                </div>
                <span className={`text-right font-mono text-xs ${r.kept ? "text-ink-100" : "text-ink-600"}`}>{(r.p * 100).toFixed(1)}%</span>
                <span className="text-right font-mono text-xs text-ink-400">{totalSamples ? counts[r.token] ?? 0 : ""}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={() => draw(1)} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-2 text-sm font-medium text-ink-900 hover:bg-white">
              <Dices className="size-4" /> Sample once
            </button>
            <button onClick={() => draw(100)} className="rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-100 hover:border-ink-400">Sample ×100</button>
            {totalSamples > 0 && <span className="text-xs text-ink-400">{totalSamples} samples · right column shows counts</span>}
          </div>
        </div>
      </div>
      <div className="mt-5">
        <Callout title="Reading the bars">
          Grey shows the distribution after temperature only. Purple shows what actually gets sampled after top-k and top-p cut the tail
          and renormalize. Low temperature makes the model confident and repetitive; high temperature brings up unlikely tokens such as “pizza”.
        </Callout>
      </div>
    </LabFrame>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string }) {
  return (
    <label className="block text-sm text-ink-300">
      <span className="flex justify-between">
        {label} <span className="font-mono text-ink-100">{fmt(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="mt-2 w-full" />
    </label>
  );
}
