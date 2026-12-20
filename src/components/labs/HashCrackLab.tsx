"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Hash, Loader2, Lock, Play } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

const LEAK = [
  { user: "alice", hash: "ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f" },
  { user: "bob", hash: "1c8bfe8f801d79745c4631d09fff36c82aa37fc4cce4fc946683d7b336b63032" },
  { user: "carol", hash: "a9c43be948c5cabd56ef2bacffb77cdaa5eec49dd5eb0cc4129cf3eda5f0e74c" },
  { user: "dave", hash: "284fff3bd254b48cca05a8bfc4fad69e05cad0d086513a034a66a118829e6fa4" },
  { user: "admin", hash: "0152f3fd74b6db860b84b8c6063888767931aa352549ae73a6dd829b0a1d6442" },
];

const DEFAULT_WORDLIST = [
  "123456", "password", "123456789", "12345678", "12345", "qwerty", "abc123", "football", "monkey", "letmein",
  "dragon", "111111", "baseball", "iloveyou", "trustno1", "sunshine", "master", "welcome", "shadow", "ashley",
  "jesus", "michael", "ninja", "mustang", "password1", "password123", "admin", "princess", "solo", "starwars",
  "winter", "summer", "autumn", "spring", "hello", "charlie", "donald", "freedom", "whatever", "qazwsx",
].join("\n");

const RULES = [
  { id: "cap", label: "Capitalize", example: "winter → Winter" },
  { id: "digit", label: "Append digit 0-9", example: "sunshine → sunshine1" },
  { id: "year", label: "Append year 2019-2025", example: "winter → winter2024" },
  { id: "bang", label: "Append !", example: "winter → winter!" },
  { id: "leet", label: "Leetspeak", example: "password → p455w0rd" },
] as const;
type RuleId = (typeof RULES)[number]["id"];

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function candidates(words: string[], rules: Set<RuleId>) {
  const out = new Set<string>();
  const suffixes = [""];
  if (rules.has("digit")) for (let d = 0; d <= 9; d++) suffixes.push(String(d));
  if (rules.has("year")) for (let y = 2019; y <= 2025; y++) suffixes.push(String(y));
  for (const w of words) {
    const bases = new Set([w]);
    if (rules.has("cap")) bases.add(w.charAt(0).toUpperCase() + w.slice(1));
    if (rules.has("leet")) for (const b of [...bases]) bases.add(b.replace(/a/gi, "4").replace(/e/gi, "3").replace(/o/gi, "0").replace(/i/gi, "1").replace(/s/gi, "5"));
    for (const b of bases)
      for (const s of suffixes) {
        out.add(b + s);
        if (rules.has("bang")) out.add(b + s + "!");
      }
  }
  return [...out];
}

export default function HashCrackLab() {
  const { complete } = useLab("hash-cracking");
  const [wordlist, setWordlist] = useState(DEFAULT_WORDLIST);
  const [rules, setRules] = useState<Set<RuleId>>(new Set());
  const [cracked, setCracked] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<{ done: number; total: number; ms: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [guess, setGuess] = useState("");
  const [guessHash, setGuessHash] = useState("");

  const words = useMemo(() => wordlist.split(/\s+/).filter(Boolean), [wordlist]);
  const planned = useMemo(() => candidates(words, rules).length, [words, rules]);

  async function attack() {
    setRunning(true);
    const list = candidates(words, rules);
    const targets = new Map(LEAK.map((l) => [l.hash, l.user]));
    const found: Record<string, string> = { ...cracked };
    const start = performance.now();
    const CHUNK = 400;
    for (let i = 0; i < list.length; i += CHUNK) {
      const batch = list.slice(i, i + CHUNK);
      const hashes = await Promise.all(batch.map(sha256));
      hashes.forEach((h, j) => {
        const user = targets.get(h);
        if (user) found[user] = batch[j];
      });
      setCracked({ ...found });
      setProgress({ done: Math.min(list.length, i + CHUNK), total: list.length, ms: performance.now() - start });
      await new Promise((r) => setTimeout(r, 0));
    }
    setRunning(false);
    if (found.admin) complete(1);
  }

  async function testGuess(v: string) {
    setGuess(v);
    const h = v ? await sha256(v) : "";
    setGuessHash(h);
    const user = LEAK.find((l) => l.hash === h)?.user;
    if (user) {
      setCracked((c) => ({ ...c, [user]: v }));
      if (user === "admin") complete(1);
    }
  }

  const matchUser = LEAK.find((l) => l.hash === guessHash)?.user;

  return (
    <LabFrame id="hash-cracking">
      <p className="text-sm text-ink-300">
        A breach dumped this user table. Passwords were stored as <b className="text-ink-100">unsalted SHA-256</b>. Crack them,
        especially <b className="text-ink-100">admin</b>.
      </p>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-800 text-xs uppercase tracking-wider text-ink-400">
            <tr>
              <th className="px-3 py-2">user</th>
              <th className="px-3 py-2">sha256(password)</th>
              <th className="px-3 py-2">cracked</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {LEAK.map((l) => (
              <tr key={l.user} className="border-t border-ink-700">
                <td className="px-3 py-2 text-ink-100">{l.user}</td>
                <td className="max-w-[280px] truncate px-3 py-2 text-ink-400" title={l.hash}>{l.hash}</td>
                <td className="px-3 py-2">
                  {cracked[l.user] ? (
                    <span className="flex items-center gap-1.5 text-cyber"><CheckCircle2 className="size-3.5" />{cracked[l.user]}</span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-ink-600"><Lock className="size-3.5" />unknown</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-400">
          Wordlist ({words.length} words, editable)
          <textarea value={wordlist} onChange={(e) => setWordlist(e.target.value)} rows={9} spellCheck={false} className="mt-2 w-full rounded-lg border border-ink-700 bg-ink-950 p-2 font-mono text-xs font-normal normal-case tracking-normal text-ink-100 outline-none focus:border-ink-500" />
        </label>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Mangling rules</p>
          <div className="mt-2 space-y-1.5">
            {RULES.map((r) => (
              <label key={r.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-ink-700 px-3 py-2 text-sm hover:border-ink-500">
                <input
                  type="checkbox"
                  checked={rules.has(r.id)}
                  onChange={(e) =>
                    setRules((prev) => {
                      const next = new Set(prev);
                      if (e.target.checked) next.add(r.id);
                      else next.delete(r.id);
                      return next;
                    })
                  }
                />
                <span className="text-ink-100">{r.label}</span>
                <span className="ml-auto font-mono text-xs text-ink-400">{r.example}</span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={attack} disabled={running} className="inline-flex items-center gap-2 rounded-lg bg-cyber-strong px-4 py-2 text-sm font-medium text-ink-950 hover:bg-cyber disabled:opacity-60">
              {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Run attack
            </button>
            <span className="text-xs text-ink-400">{planned.toLocaleString()} candidates</span>
          </div>
          {progress && (
            <p className="mt-2 font-mono text-xs text-ink-300">
              {progress.done.toLocaleString()}/{progress.total.toLocaleString()} hashed in {Math.round(progress.ms)}ms (≈
              {Math.round(progress.done / Math.max(progress.ms / 1000, 0.001)).toLocaleString()} H/s in your browser)
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-ink-700 bg-ink-900/50 p-4">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400"><Hash className="size-3.5" /> Try a single guess</p>
        <input value={guess} onChange={(e) => testGuess(e.target.value)} placeholder="type a password…" spellCheck={false} className="mt-2 w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500" />
        {guessHash && (
          <p className="mt-2 break-all font-mono text-xs">
            <span className="text-ink-400">sha256 = </span>
            <span className={matchUser ? "text-cyber" : "text-ink-300"}>{guessHash}</span>
            {matchUser && <span className="ml-2 text-cyber">← matches {matchUser}!</span>}
          </p>
        )}
      </div>

      {cracked.admin && (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Callout tone="success" title="Admin cracked">
            &quot;{cracked.admin}&quot; looks complex (capital, digits, symbol), but it&apos;s a dictionary word plus predictable
            mutations. Real tools like hashcat apply thousands of such rules at billions of guesses per second on a GPU.
          </Callout>
          <Callout title="How it should have been stored">
            With a unique <b>salt</b> per user, precomputed tables and cross-user reuse stop working. With <b>Argon2id</b> tuned to
            ~100ms per hash, this attack would need roughly {(planned * 0.1).toFixed(0)}s per user instead of milliseconds for all of them.
          </Callout>
        </div>
      )}
    </LabFrame>
  );
}
