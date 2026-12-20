"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Shell, type Scenario } from "./shell";

type Line =
  | { kind: "input"; user: string; path: string; text: string }
  | { kind: "out"; text: string }
  | { kind: "sys"; text: string; tone?: "ok" | "bad" | "hint" };

const ANSI: Record<string, string> = {
  "1;34": "text-sky-400 font-semibold",
  "32": "text-emerald-400",
  "31": "text-rose-400",
  "35": "text-fuchsia-400",
  "33": "text-amber-300",
  "1;31": "text-rose-400 font-semibold",
};

function renderAnsi(text: string): ReactNode {
  const parts = text.split(/\x1b\[([\d;]+)m/);
  const out: ReactNode[] = [];
  let cls = "";
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) {
      cls = parts[i] === "0" ? "" : (ANSI[parts[i]] ?? "");
    } else if (parts[i]) {
      out.push(cls ? <span key={i} className={cls}>{parts[i]}</span> : <Fragment key={i}>{parts[i]}</Fragment>);
    }
  }
  return out;
}

export function Terminal({
  makeScenario,
  onFlag,
  solved,
}: {
  makeScenario: () => Scenario;
  /** called on `submit`; return true if correct */
  onFlag: (value: string) => boolean;
  solved: boolean;
}) {
  const shell = useMemo(() => new Shell(makeScenario()), [makeScenario]);
  const [lines, setLines] = useState<Line[]>(() => shell.scenario.motd.map((text) => ({ kind: "sys", text })));
  const [input, setInput] = useState("");
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [hintIdx, setHintIdx] = useState(0);
  const [prompt, setPrompt] = useState(() => shell.prompt());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  function submit() {
    const text = input;
    const echo: Line = { kind: "input", ...prompt, text };
    setInput("");
    setHistIdx(null);
    const res = shell.exec(text);
    if (res.clear) {
      setLines([]);
      setPrompt(shell.prompt());
      return;
    }
    const next: Line[] = [echo, ...res.out.map((t) => ({ kind: "out", text: t }) as Line)];
    if (res.hint) {
      const hints = shell.scenario.hints;
      const i = Math.min(hintIdx, hints.length - 1);
      next.push({ kind: "sys", tone: "hint", text: `hint ${i + 1}/${hints.length}: ${hints[i]}` });
      setHintIdx(i + 1);
    }
    if (res.submitted !== undefined) {
      const ok = onFlag(res.submitted);
      next.push(
        ok
          ? { kind: "sys", tone: "ok", text: "✔ Correct flag! Objective complete." }
          : { kind: "sys", tone: "bad", text: "✘ That's not the flag. Keep digging. (type `hint` for help)" },
      );
    }
    setLines((l) => [...l, ...next].slice(-800));
    setPrompt(shell.prompt());
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const h = shell.history;
      if (!h.length) return;
      const idx = histIdx === null ? h.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(h[idx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const h = shell.history;
      if (histIdx === null) return;
      const idx = histIdx + 1;
      if (idx >= h.length) {
        setHistIdx(null);
        setInput("");
      } else {
        setHistIdx(idx);
        setInput(h[idx]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const m = input.match(/^(.*?)(\S*)$/);
      if (!m) return;
      const [, before, word] = m;
      const options = shell.complete(word);
      if (options.length === 1) setInput(before + options[0]);
      else if (options.length > 1) {
        let common = options[0];
        for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
        if (common.length > word.length) setInput(before + common);
        else setLines((l) => [...l, { kind: "input", ...prompt, text: input }, { kind: "out", text: options.map((o) => o.split("/").filter(Boolean).pop() + (o.endsWith("/") ? "/" : "")).join("  ") }]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      setLines((l) => [...l, { kind: "input", ...prompt, text: input + "^C" }]);
      setInput("");
    }
  }

  return (
    <div
      className="overflow-hidden rounded-xl border border-ink-700 bg-[#05080f] font-mono text-[13px] leading-[1.55] shadow-inner"
      onClick={() => {
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div className="flex items-center gap-1.5 border-b border-ink-700 bg-ink-900 px-3 py-2">
        <span className="size-2.5 rounded-full bg-rose-400/80" />
        <span className="size-2.5 rounded-full bg-amber-400/80" />
        <span className="size-2.5 rounded-full bg-emerald-400/80" />
        <span className="ml-3 text-xs text-ink-400">
          {prompt.user}: {prompt.path}
        </span>
        {solved && <span className="ml-auto rounded bg-cyber/15 px-2 py-0.5 text-[11px] text-cyber">FLAG CAPTURED</span>}
      </div>
      <div ref={scrollRef} className="h-[420px] overflow-y-auto px-4 py-3 text-ink-100">
        {lines.map((l, i) =>
          l.kind === "input" ? (
            <div key={i} className="whitespace-pre-wrap break-all">
              <PromptView user={l.user} path={l.path} />
              {l.text}
            </div>
          ) : l.kind === "out" ? (
            <div key={i} className="min-h-[1.55em] whitespace-pre-wrap break-all text-ink-300">
              {renderAnsi(l.text)}
            </div>
          ) : (
            <div
              key={i}
              className={`min-h-[1.55em] whitespace-pre-wrap ${
                l.tone === "ok" ? "text-emerald-400" : l.tone === "bad" ? "text-rose-400" : l.tone === "hint" ? "text-amber-300" : "text-ink-400"
              }`}
            >
              {l.text}
            </div>
          ),
        )}
        <div className="flex items-center">
          <PromptView user={prompt.user} path={prompt.path} />
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Terminal input"
            className="min-w-0 flex-1 bg-transparent text-ink-100 caret-emerald-400 outline-none"
          />
        </div>
      </div>
    </div>
  );
}

function PromptView({ user, path }: { user: string; path: string }) {
  return (
    <span className="whitespace-pre">
      <span className="text-emerald-400">{user}</span>
      <span className="text-ink-400">:</span>
      <span className="text-sky-400">{path}</span>
      <span className="text-ink-400">$ </span>
    </span>
  );
}
