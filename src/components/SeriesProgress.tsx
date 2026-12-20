"use client";

import { useProgress } from "@/lib/progress";
import { ProgressBar } from "./ui";

export function SeriesProgress({ keys, className = "" }: { keys: string[]; className?: string }) {
  const { state } = useProgress();
  const done = keys.filter((k) => state.episodes[k]).length;
  if (done === 0) return null;
  return (
    <div className={className}>
      <div className="mb-1.5 flex justify-between text-xs text-ink-400">
        <span>{done === keys.length ? "Completed" : "In progress"}</span>
        <span>
          {done}/{keys.length}
        </span>
      </div>
      <ProgressBar value={done / keys.length} />
    </div>
  );
}
