"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Loader2 } from "lucide-react";

function Loading() {
  return (
    <div className="grid h-72 place-items-center rounded-2xl border border-ink-700 bg-ink-850 text-sm text-ink-400">
      <span className="flex items-center gap-2">
        <Loader2 className="size-4 animate-spin" /> Booting lab environment…
      </span>
    </div>
  );
}

const LABS: Record<string, ComponentType> = {
  "prompt-injection": dynamic(() => import("./PromptInjectionLab"), { ssr: false, loading: Loading }),
  "sql-injection": dynamic(() => import("./SqlInjectionLab"), { ssr: false, loading: Loading }),
  xss: dynamic(() => import("./XssLab"), { ssr: false, loading: Loading }),
  jwt: dynamic(() => import("./JwtLab"), { ssr: false, loading: Loading }),
  "hash-cracking": dynamic(() => import("./HashCrackLab"), { ssr: false, loading: Loading }),
  cipher: dynamic(() => import("./CipherLab"), { ssr: false, loading: Loading }),
  "neural-net": dynamic(() => import("./NeuralNetLab"), { ssr: false, loading: Loading }),
  tokenizer: dynamic(() => import("./TokenizerLab"), { ssr: false, loading: Loading }),
  sampling: dynamic(() => import("./SamplingLab"), { ssr: false, loading: Loading }),
  "term-basics": dynamic(() => import("./terminal/TerminalLab").then((m) => m.TermBasics), { ssr: false, loading: Loading }),
  "term-grep": dynamic(() => import("./terminal/TerminalLab").then((m) => m.TermGrep), { ssr: false, loading: Loading }),
  "term-encoding": dynamic(() => import("./terminal/TerminalLab").then((m) => m.TermEncoding), { ssr: false, loading: Loading }),
  "term-forensics": dynamic(() => import("./terminal/TerminalLab").then((m) => m.TermForensics), { ssr: false, loading: Loading }),
};

export function LabRenderer({ id }: { id: string }) {
  const Lab = LABS[id];
  if (!Lab) return <p className="text-rose-300">Unknown lab: {id}</p>;
  return <Lab />;
}
