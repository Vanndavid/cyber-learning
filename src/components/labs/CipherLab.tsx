"use client";

import { useMemo, useState } from "react";
import { Callout, FlagForm, LabFrame, useLab } from "./LabFrame";

const caesar = (text: string, shift: number) =>
  text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((((ch.charCodeAt(0) - base + shift) % 26) + 26) % 26) + base);
  });

const PLAINTEXT =
  "MEET ME AT THE OLD LIGHTHOUSE AFTER MIDNIGHT. BRING THE DOCUMENTS AND TELL NO ONE. " +
  "IF ANYONE ASKS, WE ARE THERE TO WATCH THE SHIPS. THE PASSPHRASE FOR THE DROP IS " +
  "FLAG{FREQUENCY_ANALYSIS_WINS}. BURN THIS MESSAGE AFTER READING IT.";
const KEY = 11;
const CIPHERTEXT = caesar(PLAINTEXT, KEY);
const FLAG = "FLAG{FREQUENCY_ANALYSIS_WINS}";

// Relative letter frequency in English text (%)
const ENGLISH = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.07];
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function freq(text: string) {
  const counts = new Array(26).fill(0);
  let total = 0;
  for (const c of text.toUpperCase()) {
    const i = c.charCodeAt(0) - 65;
    if (i >= 0 && i < 26) {
      counts[i]++;
      total++;
    }
  }
  return counts.map((n) => (total ? (n / total) * 100 : 0));
}

export default function CipherLab() {
  const { solved, complete } = useLab("cipher");
  const [playText, setPlayText] = useState("Attack at dawn");
  const [playShift, setPlayShift] = useState(3);
  const [shift, setShift] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const decrypted = caesar(CIPHERTEXT, -shift);
  const f = useMemo(() => freq(decrypted), [decrypted]);
  const max = Math.max(...f, ...ENGLISH);

  return (
    <LabFrame id="cipher">
      <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Warm-up: Caesar playground</p>
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
          <input value={playText} onChange={(e) => setPlayText(e.target.value)} className="rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500" />
          <label className="flex items-center gap-2 text-sm text-ink-300">
            shift
            <input type="range" min={0} max={25} value={playShift} onChange={(e) => setPlayShift(+e.target.value)} />
            <span className="w-6 font-mono text-ink-100">{playShift}</span>
          </label>
          <p className="rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-amber-200">{caesar(playText, playShift)}</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-sm text-ink-300">
          <b className="text-ink-100">Intercepted message.</b> The key is unknown. Slide the shift until the{" "}
          <span className="text-aisec">message&apos;s letter frequencies</span> line up with{" "}
          <span className="text-ink-100">typical English</span>, then read the flag.
        </p>
        <p className="mt-3 break-words rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-xs leading-relaxed text-ink-400">{CIPHERTEXT}</p>

        <div className="mt-4 rounded-xl border border-ink-700 bg-ink-900/50 p-4">
          <div className="flex gap-[3px]">
            {ABC.split("").map((ch, i) => (
              <div key={ch} className="flex flex-1 flex-col items-center gap-1">
                <div className="relative h-28 w-full">
                  <div className="absolute bottom-0 w-full rounded-t-sm bg-ink-600/60" style={{ height: `${(ENGLISH[i] / max) * 100}%` }} title={`English ${ch}: ${ENGLISH[i]}%`} />
                  <div className="absolute bottom-0 left-1/2 w-[55%] -translate-x-1/2 rounded-t-sm bg-aisec transition-all duration-300" style={{ height: `${(f[i] / max) * 100}%` }} title={`Message ${ch}: ${f[i].toFixed(1)}%`} />
                </div>
                <span className="font-mono text-[10px] text-ink-400">{ch}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-400">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-ink-600" /> English</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-aisec" /> Decrypted message</span>
          </div>
          <label className="mt-4 flex items-center gap-3 text-sm text-ink-300">
            Decrypt with shift
            <input type="range" min={0} max={25} value={shift} onChange={(e) => setShift(+e.target.value)} className="flex-1" />
            <span className="w-8 font-mono text-lg text-ink-100">{shift}</span>
          </label>
          <p className={`mt-3 break-words rounded-lg border p-3 font-mono text-xs leading-relaxed ${shift === KEY ? "border-cyber/40 bg-cyber/5 text-cyber" : "border-ink-700 bg-ink-950 text-ink-300"}`}>{decrypted}</p>
        </div>

        <button onClick={() => setShowAll((s) => !s)} className="mt-3 text-sm text-ink-400 underline underline-offset-4 hover:text-ink-100">
          {showAll ? "Hide" : "Show"} brute force (all 25 keys)
        </button>
        {showAll && (
          <ol className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-[11px] leading-relaxed text-ink-400">
            {Array.from({ length: 25 }, (_, i) => i + 1).map((k) => (
              <li key={k} className="truncate">
                <span className="text-ink-100">{String(k).padStart(2)}:</span> {caesar(CIPHERTEXT, -k).slice(0, 90)}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4">
          <FlagForm
            onSubmit={(v) => {
              const ok = v.trim().toUpperCase() === FLAG;
              if (ok) complete(1);
              return ok;
            }}
          />
        </div>
        {solved[0] && (
          <div className="mt-4">
            <Callout tone="success" title="Why this works">
              Shifting letters changes which letter appears, but not how often. The most common ciphertext letter lined up with English
              &quot;E&quot;. Modern ciphers produce output that looks uniformly random, so there are no peaks to find.
            </Callout>
          </div>
        )}
      </div>
    </LabFrame>
  );
}
