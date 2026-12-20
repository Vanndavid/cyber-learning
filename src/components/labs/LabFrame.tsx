"use client";

import { useCallback, useState, type ReactNode } from "react";
import { CheckCircle2, Circle, Flag, FlaskConical, Zap } from "lucide-react";
import { getLab, labXp, type LabMeta } from "@/lib/labs";
import { useProgress } from "@/lib/progress";
import { toast } from "@/components/Toaster";
import { topicStyles } from "@/components/ui";

export function useLab(id: string) {
  const lab = getLab(id) as LabMeta;
  const { state, solve } = useProgress();
  const solved = lab.objectives.map((_, i) => !!state.solved[`lab:${id}:${i + 1}`]);
  /** n is 1-based */
  const complete = useCallback(
    (n: number) => {
      const meta = getLab(id) as LabMeta;
      if (solve(`lab:${id}:${n}`, meta.xpPerObjective)) {
        toast(`Objective complete: ${meta.objectives[n - 1]}`, meta.xpPerObjective);
      }
    },
    [id, solve],
  );
  return { lab, solved, allSolved: solved.every(Boolean), complete };
}

export function LabFrame({ id, children }: { id: string; children: ReactNode }) {
  const { lab, solved } = useLab(id);
  const s = topicStyles[lab.topic];
  const count = solved.filter(Boolean).length;
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-700 bg-ink-850">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-700 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FlaskConical className={`size-5 ${s.text}`} />
          <h3 className="font-semibold">{lab.title}</h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className={`rounded-full px-2.5 py-0.5 font-medium ${count === solved.length ? "bg-cyber/10 text-cyber" : "bg-ink-700 text-ink-300"}`}>
            {count === solved.length ? "Lab complete" : `${count}/${solved.length} objectives`}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-yellow-300/10 px-2.5 py-0.5 font-medium text-yellow-300">
            <Zap className="size-3" />
            {labXp(lab)} XP
          </span>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 border-b border-ink-700 bg-ink-900/40 px-5 py-3 text-sm">
        {lab.objectives.map((o, i) => (
          <li key={o} className={`flex items-center gap-1.5 ${solved[i] ? "text-cyber" : "text-ink-300"}`}>
            {solved[i] ? <CheckCircle2 className="size-4" /> : <Circle className="size-4 text-ink-600" />}
            {o}
          </li>
        ))}
      </ul>
      <div className="p-5">{children}</div>
    </div>
  );
}

export function FlagForm({
  onSubmit,
  placeholder = "FLAG{...}",
  label = "Submit flag",
}: {
  /** return true if accepted */
  onSubmit: (value: string) => boolean;
  placeholder?: string;
  label?: string;
}) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "bad">("idle");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        setStatus(onSubmit(value.trim()) ? "ok" : "bad");
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <label className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-ink-950 px-3 py-2 ${status === "bad" ? "border-rose-400/60" : status === "ok" ? "border-cyber/60" : "border-ink-700"}`}>
        <Flag className="size-4 shrink-0 text-ink-400" />
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setStatus("idle");
          }}
          placeholder={placeholder}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent font-mono text-sm text-ink-100 outline-none placeholder:text-ink-600"
        />
      </label>
      <button className="rounded-lg bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">{label}</button>
      {status === "bad" && <p className="w-full text-sm text-rose-300">Not quite. Keep digging.</p>}
      {status === "ok" && <p className="w-full text-sm text-cyber">Correct!</p>}
    </form>
  );
}

export function Callout({ tone = "info", title, children }: { tone?: "info" | "success" | "warn"; title?: string; children: ReactNode }) {
  const cls =
    tone === "success"
      ? "border-cyber/30 bg-cyber/5"
      : tone === "warn"
        ? "border-amber-300/30 bg-amber-300/5"
        : "border-ink-600 bg-ink-900/50";
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm text-ink-300 ${cls}`}>
      {title && <p className="mb-1 font-semibold text-ink-100">{title}</p>}
      {children}
    </div>
  );
}
