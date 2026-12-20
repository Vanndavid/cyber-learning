"use client";

import Link from "next/link";
import { ArrowRight, Code2, Flag, Flame, PlayCircle, Trophy, Zap } from "lucide-react";
import type { Topic } from "@/lib/content/types";
import type { LabMeta } from "@/lib/labs";
import { LEVELS, computeStreak, computeXp, levelFor, useIsClient, useProgress } from "@/lib/progress";
import { ProgressBar, topicStyles } from "./ui";
import { LAB_ICONS, SeriesIcon } from "./icons";

export type SeriesSummary = {
  slug: string;
  title: string;
  topic: Topic;
  episodes: { key: string; slug: string; title: string }[];
  challengeIds: string[];
};

export function Dashboard({ series, labs }: { series: SeriesSummary[]; labs: LabMeta[] }) {
  const { state, reset } = useProgress();
  const xp = computeXp(state);
  const level = levelFor(xp);
  const streak = computeStreak(state);
  const episodesDone = Object.keys(state.episodes).length;
  const flags = Object.keys(state.solved).filter((k) => k.startsWith("lab:")).length;
  const totalFlags = labs.reduce((n, l) => n + l.objectives.length, 0);
  const challenges = Object.keys(state.solved).filter((k) => k.startsWith("quiz:") || k.startsWith("code:")).length;
  const totalChallenges = series.reduce((n, s) => n + s.challengeIds.length, 0);
  const totalEpisodes = series.reduce((n, s) => n + s.episodes.length, 0);

  const inProgress = series
    .map((s) => {
      const done = s.episodes.filter((e) => state.episodes[e.key]).length;
      const next = s.episodes.find((e) => !state.episodes[e.key]);
      return { ...s, done, next };
    })
    .filter((s) => s.done > 0 && s.next);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-400">Your dashboard</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Level {level.index}: <span className="bg-gradient-to-r from-ai via-aisec to-cyber bg-clip-text text-transparent">{level.name}</span>
          </h1>
        </div>
        <p className="text-xs text-ink-400">Progress is saved in this browser.</p>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-700 bg-ink-850 p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 font-medium text-yellow-300"><Zap className="size-4" />{xp} XP</span>
          <span className="text-ink-400">{level.next ? `${level.next.xp - xp} XP to ${level.next.name}` : "Max level. Respect."}</span>
        </div>
        <ProgressBar value={level.pct} className="mt-3 h-2" color="bg-gradient-to-r from-ai via-aisec to-cyber" />
        <div className="mt-3 flex justify-between text-[11px] text-ink-400">
          {LEVELS.map((l, i) => (
            <span key={l.name} className={i + 1 <= level.index ? "text-ink-100" : ""}>{l.name}</span>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<Flame className="size-5 text-orange-300" />} label="Day streak" value={String(streak)} />
        <StatCard icon={<PlayCircle className="size-5 text-ai" />} label="Episodes" value={`${episodesDone}/${totalEpisodes}`} />
        <StatCard icon={<Flag className="size-5 text-cyber" />} label="Lab objectives" value={`${flags}/${totalFlags}`} />
        <StatCard icon={<Code2 className="size-5 text-aisec" />} label="Challenges" value={`${challenges}/${totalChallenges}`} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <h2 className="text-lg font-semibold">Continue learning</h2>
          {inProgress.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-ink-700 p-8 text-center">
              <p className="text-ink-300">Nothing in progress yet.</p>
              <Link href="/series" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">
                Pick a series <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {inProgress.map((s) => (
                <li key={s.slug}>
                  <Link href={`/series/${s.slug}/${s.next!.slug}`} className="group flex items-center gap-4 rounded-2xl border border-ink-700 bg-ink-850 p-4 hover:border-ink-500">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl border ${topicStyles[s.topic].border} ${topicStyles[s.topic].bg}`}>
                      <SeriesIcon slug={s.slug} className={`size-5 ${topicStyles[s.topic].text}`} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-ink-100">{s.title}</span>
                      <span className="block truncate text-sm text-ink-400">Next: {s.next!.title}</span>
                      <ProgressBar value={s.done / s.episodes.length} className="mt-2" />
                    </span>
                    <ArrowRight className="size-4 text-ink-400 group-hover:text-ink-100" />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-10 text-lg font-semibold">Activity</h2>
          <Heatmap days={state.days} />
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Trophy className="size-5 text-yellow-300" /> Labs</h2>
          <ul className="mt-4 space-y-2">
            {labs.map((lab) => {
              const done = lab.objectives.filter((_, i) => state.solved[`lab:${lab.id}:${i + 1}`]).length;
              const Icon = LAB_ICONS[lab.kind];
              return (
                <li key={lab.id}>
                  <Link href={`/labs/${lab.id}`} className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3 py-2.5 hover:border-ink-500">
                    <Icon className={`size-4 shrink-0 ${topicStyles[lab.topic].text}`} />
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-100">{lab.title}</span>
                    <span className={`font-mono text-xs ${done === lab.objectives.length ? "text-cyber" : "text-ink-400"}`}>
                      {done}/{lab.objectives.length}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <button
            onClick={() => {
              if (window.confirm("Reset all progress, XP and streaks? This can't be undone.")) reset();
            }}
            className="mt-6 text-xs text-ink-400 underline underline-offset-4 hover:text-rose-300"
          >
            Reset progress
          </button>
        </section>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-850 p-4">
      {icon}
      <p className="mt-3 font-mono text-2xl text-ink-100">{value}</p>
      <p className="text-sm text-ink-400">{label}</p>
    </div>
  );
}

function Heatmap({ days }: { days: string[] }) {
  const isClient = useIsClient();
  if (!isClient) return <div className="mt-4 h-[136px] rounded-2xl border border-ink-700 bg-ink-850" />;
  const set = new Set(days);
  const weeks = 16;
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (weeks * 7 - 1) - today.getUTCDay()));
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-700 bg-ink-850 p-4">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {cells.map((d) => (
          <span key={d} title={d} className={`size-3 rounded-[3px] ${set.has(d) ? "bg-cyber" : d > today.toISOString().slice(0, 10) ? "bg-transparent" : "bg-ink-700"}`} />
        ))}
      </div>
    </div>
  );
}
