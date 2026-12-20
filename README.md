# CyberLearn

**AI & cybersecurity, learned by doing.** A Laracasts-style learning platform focused only on AI and security, where
every lesson pairs a short video and notes with something you *do*: a quiz, a code challenge or a live lab.

## What's inside

**7 series · 27 episodes · 13 labs · 24 challenges**

| Track | Series |
| --- | --- |
| AI | Neural Networks from Scratch · How LLMs Actually Work · Building with LLMs: RAG & Agents |
| AI Security | AI Red Teaming: Attacking LLM Apps |
| Cyber | Linux & CTF Essentials · Web Hacking Fundamentals · Practical Cryptography |

Three learning paths string the series together: **AI Engineer**, **Penetration Tester** and **AI Security Specialist**.

### Interactive learning (all in the browser, nothing to install)

| Lab | What's real about it |
| --- | --- |
| **Terminal CTFs** (4) | A simulated Linux shell with pipes, globbing, quoting, tab-completion and history. It supports `grep -rioE`, `find`, `sort`, `uniq -c`, `cut`, `awk`, `tr`, `base64`, `rev` and more, over generated filesystems and logs. |
| **SQL injection** | A **real SQLite database** (sql.js / WebAssembly). Bypass a login, UNION-exfiltrate a hidden table, then flip to *patched mode* to watch parameterized queries stop it. |
| **XSS gauntlet** | Payloads render in a sandboxed `iframe` (unique origin) that reports back when `alert()` fires. Three filter levels. |
| **JWT forging** | Real HMAC-SHA256 via WebCrypto. Abuse `alg: none`, crack a weak secret offline with a wordlist, then forge an admin token. |
| **Hash cracking** | Real SHA-256. Dictionary attack plus mangling rules (capitalize, years, `!`, leetspeak) against a leaked table. |
| **Prompt injection** | "Vault Keeper": 5 levels of stacked defenses (system prompt → output filter → input classifier → semantic guard). It's a deterministic simulation of real LLM failure modes. |
| **Neural net playground** | A real MLP with backprop trained live on canvas. Learners find out why XOR needs a hidden layer. |
| **BPE tokenizer** | Step through byte-pair-encoding merges on your own corpus. |
| **Sampling** | Temperature, top-k and top-p over next-token logits, with live sampling. |
| **Caesar / frequency analysis** | Break a cipher by lining up letter frequencies with English. |

**Code challenges** run learner JavaScript against tests in a throwaway Web Worker with a 3-second timeout, so infinite
loops are killed. **Progress** (XP, levels, streaks, completed episodes, captured flags) is kept in `localStorage`.

## Stack

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · Tailwind CSS v4 · TypeScript · CodeMirror 6 · sql.js · react-markdown

All content pages are statically prerendered, and labs load client-side with `next/dynamic` and `ssr: false`.

## Getting started

```bash
npm install        # also copies the sql.js .wasm into public/sqljs (postinstall)
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Project layout

```
src/
  app/                         routes: / /series /series/[slug] /series/[slug]/[episode] /labs /labs/[slug] /paths /dashboard
  lib/
    content/series/*.ts        ← course content (one file per series)
    content/index.ts           series registry, learning paths, helpers
    labs.ts                    lab metadata (objectives, XP, difficulty)
    progress.ts                client progress store (localStorage + useSyncExternalStore)
    runner.ts                  Web Worker test runner for code challenges
  components/
    episode/                   VideoPlayer, Quiz, CodeChallenge, BlockRenderer
    labs/                      every lab + LabFrame (objectives/XP) + LabRenderer (registry)
    labs/terminal/             shell.ts (the shell), scenarios.ts (CTF machines), Terminal.tsx (UI)
```

## Adding content

**An episode** is an object in `src/lib/content/series/<series>.ts`:

```ts
{
  slug: "my-episode",
  title: "My Episode",
  summary: "One-line summary",
  duration: "12:30",
  video: { kind: "youtube", id: "..." },   // or { kind: "vimeo", id } / { kind: "file", src }
  notes: `Markdown lesson notes (GFM tables supported)`,
  blocks: [
    { type: "quiz", id: "unique-id", questions: [{ q, options, answer, explain }] },
    { type: "code", id: "unique-id", title, prompt, starter, solution, hints, tests: [{ name, code: "assertEqual(fn(1), 2)" }] },
    { type: "lab", id: "sql-injection" },
  ],
}
```

Episodes without `video` show a branded "recording in production" poster that points learners at the notes and labs.
Test helpers available in `code` tests: `assert(cond, msg)`, `assertEqual(actual, expected)` (deep, key-order-insensitive) and
`assertClose(actual, expected, eps?)`.

**A series**: create the file, then register it in `SERIES` (and optionally in `PATHS`) in `src/lib/content/index.ts`.

**A lab**: add metadata to `LABS` in `src/lib/labs.ts`, build the component inside `<LabFrame id="...">`, call
`useLab(id).complete(n)` when objective *n* is met, and register it in `components/labs/LabRenderer.tsx`.

**A terminal CTF**: write a scenario factory in `labs/terminal/scenarios.ts` (filesystem built with `dir()`/`file()`, MOTD,
hints and flag), then export a wrapper from `TerminalLab.tsx`.

## Roadmap

- Accounts and server-side progress (swap `lib/progress.ts` for an API-backed store; the hook shape stays the same)
- Record and attach the episode videos
- An AI tutor that can explain a failing test or give a nudge on a lab without spoiling it
- Real LLM-backed prompt-injection levels alongside the deterministic ones
- Server-side flag verification for competitive and leaderboard modes (flags are currently checked client-side)
- Comments and discussion per episode, and completion certificates

## Safety

Every lab targets sandboxed, simulated systems that run in the learner's own browser. Only test systems you have
explicit permission to test.
