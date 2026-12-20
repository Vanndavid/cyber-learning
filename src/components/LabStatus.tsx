"use client";

import { CheckCircle2, Flag } from "lucide-react";
import type { LabMeta } from "@/lib/labs";
import { useProgress } from "@/lib/progress";

export function LabStatus({ lab }: { lab: LabMeta }) {
  const { state } = useProgress();
  const done = lab.objectives.filter((_, i) => state.solved[`lab:${lab.id}:${i + 1}`]).length;
  if (done === lab.objectives.length) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-cyber/10 px-2 py-0.5 text-xs font-medium text-cyber">
        <CheckCircle2 className="size-3.5" /> Pwned
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 rounded-full bg-ink-700/60 px-2 py-0.5 text-xs text-ink-300">
      <Flag className="size-3.5" /> {done}/{lab.objectives.length}
    </span>
  );
}
