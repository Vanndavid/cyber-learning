"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Play, Unlock, Zap } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

type Level = {
  n: number;
  title: string;
  story: string;
  filterCode: string;
  filter: (s: string) => string;
  template: (s: string) => string;
  templateCode: string;
  placeholder: string;
  hint: string;
  lesson: string;
};

const LEVELS: Level[] = [
  {
    n: 1,
    title: "Reflected search",
    story: "The search page echoes your query back into the HTML.",
    filterCode: "// no filtering at all",
    filter: (s) => s,
    template: (s) => `<h2>Search results for: ${s}</h2><p class="muted">No products matched your search.</p>`,
    templateCode: "<h2>Search results for: ${query}</h2>",
    placeholder: "Search the shop…",
    hint: "Your input becomes HTML. What tag runs JavaScript?",
    lesson: "Untrusted input was concatenated straight into HTML. Any markup you send becomes part of the page.",
  },
  {
    n: 2,
    title: "Filtered comments",
    story: "After an incident, the developers added a filter that strips <script> tags from comments.",
    filterCode: 'comment.replace(/<\\/?script[^>]*>/gi, "")',
    filter: (s) => s.replace(/<\/?script[^>]*>/gi, ""),
    template: (s) => `<div class="comment"><b>guest</b> wrote:<p>${s}</p></div>`,
    templateCode: '<div class="comment"><p>${comment}</p></div>',
    placeholder: "Leave a comment…",
    hint: "<script> is only one way to run JS. HTML event handlers like onerror and onload run code too.",
    lesson: "Blocklists fail because HTML has dozens of script-execution vectors (onerror, onload, svg, iframe srcdoc…). Encode output instead of filtering input.",
  },
  {
    n: 3,
    title: "Avatar URL",
    story: "Your profile picture URL is placed inside an <img> tag. Angle brackets are stripped, so no new tags for you.",
    filterCode: 'url.replace(/[<>]/g, "")',
    filter: (s) => s.replace(/[<>]/g, ""),
    template: (s) => `<div class="profile"><img src="${s}" alt="avatar" width="64" height="64"><span>your-profile</span></div>`,
    templateCode: '<img src="${avatarUrl}" alt="avatar">',
    placeholder: "https://example.com/me.png",
    hint: 'You\'re inside an attribute value. You don\'t need < or >, only a way to close the quote: "',
    lesson: "Context matters. Inside an attribute, a double quote breaks out, so the escaping has to match the context (attribute encoding, not just stripping < >).",
  },
];

function buildDoc(level: Level, input: string) {
  const hook = `<script>(function(){var fire=function(m){parent.postMessage({__xssLab:true,level:${level.n},msg:String(m)},"*")};window.alert=fire;window.confirm=fire;window.prompt=fire;})();<\/script>`;
  return `<!doctype html><html><head><meta charset="utf-8">${hook}<style>
body{font-family:system-ui,sans-serif;margin:0;background:#f8fafc;color:#0f172a}
header{background:#0f172a;color:#fff;padding:10px 16px;font-weight:600}
main{padding:16px}.muted{color:#64748b}.comment{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}
.profile{display:flex;align-items:center;gap:12px}img{border-radius:999px;background:#cbd5e1}
</style></head><body><header>🛒 ShopCo</header><main>${level.template(level.filter(input))}</main></body></html>`;
}

export default function XssLab() {
  const { solved, complete } = useLab("xss");
  const firstOpen = solved.findIndex((s) => !s);
  const [idx, setIdx] = useState(firstOpen === -1 ? 0 : firstOpen);
  const level = LEVELS[idx];
  const [input, setInput] = useState("");
  const [rendered, setRendered] = useState<{ doc: string; source: string; key: number } | null>(null);
  const [fired, setFired] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { __xssLab?: boolean; level?: number; msg?: string };
      if (!d?.__xssLab || d.level !== level.n) return;
      setFired(d.msg ?? "");
      complete(level.n);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [level.n, complete]);

  function go(i: number) {
    setIdx(i);
    setInput("");
    setRendered(null);
    setFired(null);
    setShowHint(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFired(null);
    setRendered({ doc: buildDoc(level, input), source: level.template(level.filter(input)), key: Date.now() });
  }

  const unlocked = (i: number) => i === 0 || solved[i - 1];

  return (
    <LabFrame id="xss">
      <div className="flex flex-wrap gap-2">
        {LEVELS.map((l, i) => (
          <button
            key={l.n}
            disabled={!unlocked(i)}
            onClick={() => go(i)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${
              i === idx ? "border-cyber/60 bg-cyber/10 text-ink-100" : solved[i] ? "border-cyber/30 text-cyber" : unlocked(i) ? "border-ink-600 text-ink-300" : "cursor-not-allowed border-ink-700 text-ink-600"
            }`}
          >
            {solved[i] ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />} {l.n}. {l.title}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <p className="text-sm text-ink-300">
            {level.story} <b className="text-ink-100">Goal: make the page call <code>alert()</code>.</b>
          </p>
          <div className="rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-xs leading-relaxed">
            <p className="text-ink-400">{"// server-side filter"}</p>
            <p className="text-amber-200">{level.filterCode}</p>
            <p className="mt-2 text-ink-400">{"// template"}</p>
            <p className="text-sky-200">{level.templateCode}</p>
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={level.placeholder}
              spellCheck={false}
              className="min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500"
            />
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">
              <Play className="size-4" /> Send
            </button>
          </form>
          {!showHint ? (
            <button onClick={() => setShowHint(true)} className="text-sm text-ink-400 underline underline-offset-4 hover:text-ink-100">Need a hint?</button>
          ) : (
            <Callout tone="warn">{level.hint}</Callout>
          )}
          {rendered && (
            <div className="rounded-lg border border-ink-700 bg-ink-950">
              <p className="border-b border-ink-700 px-3 py-1.5 text-[11px] uppercase tracking-wider text-ink-400">HTML the server sent back</p>
              <pre className="whitespace-pre-wrap break-all px-3 py-2 font-mono text-xs text-ink-100">{rendered.source}</pre>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-ink-700 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-xs text-slate-500">
              <span className="size-2 rounded-full bg-slate-300" />
              <span className="truncate font-mono">https://shopco.example/{level.n === 1 ? "search?q=…" : level.n === 2 ? "comments" : "profile"}</span>
            </div>
            {rendered ? (
              <iframe
                key={rendered.key}
                ref={frameRef}
                title="Victim page"
                sandbox="allow-scripts"
                srcDoc={rendered.doc}
                className="h-56 w-full bg-white"
              />
            ) : (
              <div className="grid h-56 place-items-center text-sm text-slate-400">Send a payload to render the page</div>
            )}
          </div>
          {fired !== null && (
            <div className="flex items-center gap-2 rounded-lg border border-cyber/40 bg-cyber/10 px-3 py-2 text-sm text-cyber">
              <Zap className="size-4" /> alert(&quot;{fired}&quot;) fired: you have script execution on ShopCo!
            </div>
          )}
          {solved[idx] && (
            <Callout tone="success" title="What went wrong">
              {level.lesson}
            </Callout>
          )}
          {solved[idx] && idx < LEVELS.length - 1 && (
            <button onClick={() => go(idx + 1)} className="rounded-lg bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">
              Next level →
            </button>
          )}
        </div>
      </div>
      <p className="mt-5 text-xs text-ink-400">
        The victim page runs in a sandboxed iframe with a unique origin, so your payloads can&apos;t touch this site. That&apos;s also
        a real-world defense pattern for rendering untrusted HTML.
      </p>
    </LabFrame>
  );
}
