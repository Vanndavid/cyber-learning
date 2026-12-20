"use client";

import Link from "next/link";
import { Flame, Zap } from "lucide-react";
import { computeStreak, computeXp, levelFor, useProgress } from "@/lib/progress";

export function XpPill() {
  const { state } = useProgress();
  const xp = computeXp(state);
  const streak = computeStreak(state);
  const level = levelFor(xp);
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-3 rounded-full border border-ink-700 bg-ink-850 py-1 pl-3 pr-1 text-sm hover:border-ink-600"
      title={`Level ${level.index}: ${level.name}`}
    >
      <span className="flex items-center gap-1 text-orange-300" aria-label={`${streak} day streak`}>
        <Flame className="size-4" />
        {streak}
      </span>
      <span className="flex items-center gap-1.5 rounded-full bg-ink-700 px-2.5 py-0.5 font-medium">
        <Zap className="size-3.5 text-yellow-300" />
        {xp} XP
      </span>
    </Link>
  );
}
