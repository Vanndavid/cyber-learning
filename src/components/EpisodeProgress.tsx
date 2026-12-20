"use client";

import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Circle, RotateCcw } from "lucide-react";
import { useProgress } from "@/lib/progress";

export function EpisodeCheck({ k }: { k: string }) {
  const { state } = useProgress();
  return state.episodes[k] ? (
    <CheckCircle2 className="size-4 text-cyber" aria-label="Completed" />
  ) : (
    <Circle className="size-4 text-ink-600" aria-label="Not completed" />
  );
}

export function ContinueButton({ seriesSlug, episodes }: { seriesSlug: string; episodes: { slug: string; title: string }[] }) {
  const { state } = useProgress();
  const done = episodes.filter((e) => state.episodes[`${seriesSlug}/${e.slug}`]).length;
  const next = episodes.find((e) => !state.episodes[`${seriesSlug}/${e.slug}`]);
  const target = next ?? episodes[0];
  const label = done === 0 ? "Start series" : next ? `Continue: ${next.title}` : "Watch again";
  return (
    <Link
      href={`/series/${seriesSlug}/${target.slug}`}
      className="inline-flex items-center gap-2 rounded-xl bg-ink-100 px-5 py-3 font-medium text-ink-900 transition hover:bg-white"
    >
      {next ? <ArrowRight className="size-4" /> : <RotateCcw className="size-4" />}
      <span className="max-w-[22rem] truncate">{label}</span>
    </Link>
  );
}

export function CompleteEpisodeButton({ k, nextHref }: { k: string; nextHref?: string }) {
  const { state, completeEpisode, uncompleteEpisode } = useProgress();
  const done = !!state.episodes[k];
  return (
    <div className="flex flex-wrap items-center gap-3">
      {done ? (
        <button
          onClick={() => uncompleteEpisode(k)}
          className="inline-flex items-center gap-2 rounded-xl border border-cyber/40 bg-cyber/10 px-4 py-2.5 text-sm font-medium text-cyber"
          title="Click to mark as not complete"
        >
          <Check className="size-4" /> Completed
        </button>
      ) : (
        <button
          onClick={() => completeEpisode(k)}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-800 px-4 py-2.5 text-sm font-medium text-ink-100 hover:border-ink-400"
        >
          <Circle className="size-4" /> Mark complete <span className="text-yellow-300/90">+10 XP</span>
        </button>
      )}
      {nextHref && (
        <Link
          href={nextHref}
          onClick={() => completeEpisode(k)}
          className="inline-flex items-center gap-2 rounded-xl bg-ink-100 px-4 py-2.5 text-sm font-medium text-ink-900 hover:bg-white"
        >
          Complete & continue <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

export function SidebarEpisodeLink({
  href,
  k,
  index,
  title,
  duration,
  active,
}: {
  href: string;
  k: string;
  index: number;
  title: string;
  duration: string;
  active: boolean;
}) {
  const { state } = useProgress();
  const done = !!state.episodes[k];
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-start gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
        active ? "bg-ink-700/70 text-ink-100" : "text-ink-300 hover:bg-ink-800 hover:text-ink-100"
      }`}
    >
      <span className="mt-0.5 shrink-0">
        {done ? (
          <CheckCircle2 className="size-4 text-cyber" />
        ) : (
          <span className={`grid size-4 place-items-center rounded-full border text-[9px] ${active ? "border-ink-100" : "border-ink-600"}`}>{index + 1}</span>
        )}
      </span>
      <span className="flex-1 leading-snug">{title}</span>
      <span className="font-mono text-xs text-ink-400">{duration}</span>
    </Link>
  );
}
