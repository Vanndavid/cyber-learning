"use client";

import { useEffect, useMemo, useState } from "react";
import { FastForward, RotateCcw, SkipForward } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

const DEFAULT_CORPUS =
  "the tokenizer splits text into tokens. tokens are not words. the tokenizer learns which tokens to merge by counting pairs. " +
  "lower lowest newer newest wider widest. tokenization tokenizes tokens.";

const SPACE = "▁";
type Merge = { a: string; b: string; count: number };

function words(text: string) {
  return text.toLowerCase().split(/\s+/).filter(Boolean);
}

function applyMerge(symbols: string[], a: string, b: string) {
  const out: string[] = [];
  for (let i = 0; i < symbols.length; i++) {
    if (i < symbols.length - 1 && symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(symbols[i]);
  }
  return out;
}

function train(corpus: string, steps: number) {
  let ws = words(corpus).map((w) => [SPACE, ...w]);
  const merges: Merge[] = [];
  for (let s = 0; s < steps; s++) {
    const counts = new Map<string, number>();
    for (const w of ws) for (let i = 0; i < w.length - 1; i++) {
      const k = w[i] + "\u0000" + w[i + 1];
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    let best: string | null = null;
    let bestN = 1;
    for (const [k, n] of counts) if (n > bestN) [best, bestN] = [k, n];
    if (!best) break;
    const [a, b] = best.split("\u0000");
    merges.push({ a, b, count: bestN });
    ws = ws.map((w) => applyMerge(w, a, b));
  }
  return { tokens: ws, merges };
}

function encode(text: string, merges: Merge[]) {
  return words(text).map((w) => merges.reduce((sym, m) => applyMerge(sym, m.a, m.b), [SPACE, ...w]));
}

const PALETTE = ["bg-violet-500/25 text-violet-100", "bg-emerald-500/25 text-emerald-100", "bg-sky-500/25 text-sky-100", "bg-amber-500/25 text-amber-100", "bg-rose-500/25 text-rose-100", "bg-fuchsia-500/25 text-fuchsia-100"];
function color(tok: string) {
  let h = 0;
  for (const c of tok) h = (h * 31 + c.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(h) % PALETTE.length];
}

function Chips({ tokens }: { tokens: string[][] }) {
  return (
    <div className="flex flex-wrap gap-y-1.5 font-mono text-[13px]">
      {tokens.flat().map((t, i) => (
        <span key={i} className={`rounded px-1 py-0.5 ${t.startsWith(SPACE) ? "ml-1.5" : "ml-px"} ${color(t)}`}>
          {t.replace(SPACE, "·")}
        </span>
      ))}
    </div>
  );
}

export default function TokenizerLab() {
  const { complete } = useLab("tokenizer");
  const [corpus, setCorpus] = useState(DEFAULT_CORPUS);
  const [steps, setSteps] = useState(0);
  const [probe, setProbe] = useState("");

  const { tokens, merges } = useMemo(() => train(corpus, steps), [corpus, steps]);
  const chars = words(corpus).reduce((n, w) => n + w.length + 1, 0);
  const tokenCount = tokens.reduce((n, w) => n + w.length, 0);
  const vocab = new Set(tokens.flat()).size;
  const probeTokens = useMemo(() => encode(probe, merges), [probe, merges]);

  useEffect(() => {
    if (merges.length >= 10) complete(1);
  }, [merges.length, complete]);
  useEffect(() => {
    if (merges.length >= 10 && probe.trim().length >= 3) complete(2);
  }, [merges.length, probe, complete]);

  return (
    <LabFrame id="tokenizer">
      <label className="block text-xs font-semibold uppercase tracking-wider text-ink-400">
        Training corpus (edit me)
        <textarea
          value={corpus}
          onChange={(e) => {
            setCorpus(e.target.value);
            setSteps(0);
          }}
          rows={3}
          className="mt-2 w-full rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-xs font-normal normal-case tracking-normal text-ink-100 outline-none focus:border-ink-500"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setSteps((s) => s + 1)} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-2 text-sm font-medium text-ink-900 hover:bg-white">
          <SkipForward className="size-4" /> Merge next pair
        </button>
        <button onClick={() => setSteps((s) => s + 10)} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-100 hover:border-ink-400">
          <FastForward className="size-4" /> ×10
        </button>
        <button onClick={() => setSteps(0)} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 text-sm text-ink-300 hover:text-ink-100">
          <RotateCcw className="size-3.5" /> Reset
        </button>
        <div className="ml-auto flex gap-4 font-mono text-xs text-ink-300">
          <span>merges <b className="text-ink-100">{merges.length}</b></span>
          <span>vocab <b className="text-ink-100">{vocab}</b></span>
          <span>
            tokens <b className="text-ink-100">{tokenCount}</b> / {chars} chars
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="rounded-xl border border-ink-700 bg-ink-950 p-4">
          <Chips tokens={tokens} />
          <p className="mt-3 text-xs text-ink-400">· marks the start of a word (like SentencePiece&apos;s ▁). Each colored chip is one token.</p>
        </div>
        <div className="max-h-72 overflow-y-auto rounded-xl border border-ink-700 bg-ink-900/50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Learned merges</p>
          {merges.length === 0 ? (
            <p className="mt-2 text-sm text-ink-400">None yet. Click “Merge next pair”.</p>
          ) : (
            <ol className="mt-2 space-y-1 font-mono text-xs">
              {merges.map((m, i) => (
                <li key={i} className="flex items-center gap-2 text-ink-300">
                  <span className="w-5 text-right text-ink-600">{i + 1}</span>
                  <span>
                    {m.a.replace(SPACE, "·")} + {m.b.replace(SPACE, "·")}
                  </span>
                  <span className="text-ink-600">→</span>
                  <span className={`rounded px-1 ${color(m.a + m.b)}`}>{(m.a + m.b).replace(SPACE, "·")}</span>
                  <span className="ml-auto text-ink-600">×{m.count}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-ink-700 bg-ink-900/50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Tokenize new text with your vocabulary</p>
        <input
          value={probe}
          onChange={(e) => setProbe(e.target.value)}
          placeholder="Try: tokenizers widen the newest lowest tokens"
          className="mt-2 w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500"
        />
        {probe.trim() && (
          <div className="mt-3">
            <Chips tokens={probeTokens} />
            <p className="mt-2 text-xs text-ink-400">
              {probeTokens.reduce((n, w) => n + w.length, 0)} tokens. Words that look like the corpus compress well, unfamiliar
              words fall apart into characters.
            </p>
          </div>
        )}
      </div>
      <div className="mt-4">
        <Callout title="What to notice">
          Frequent fragments (<code>·the</code>, <code>token</code>, <code>est</code>) become single tokens first. Real tokenizers run
          ~100k merges over terabytes of text, which is why common English is cheap and rare words or other scripts cost more tokens.
        </Callout>
      </div>
    </LabFrame>
  );
}
