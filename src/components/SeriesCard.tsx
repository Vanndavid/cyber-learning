import Link from "next/link";
import { Clock, FlaskConical, PlayCircle } from "lucide-react";
import type { Series } from "@/lib/content/types";
import { episodeKey, seriesStats } from "@/lib/content";
import { DifficultyBadge, TopicBadge, topicStyles } from "./ui";
import { SeriesIcon } from "./icons";
import { SeriesProgress } from "./SeriesProgress";

export function SeriesCard({ series }: { series: Series }) {
  const stats = seriesStats(series);
  const s = topicStyles[series.topic];
  return (
    <Link
      href={`/series/${series.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-700 bg-ink-850 transition hover:-translate-y-0.5 hover:border-ink-600 hover:shadow-2xl hover:shadow-black/40"
    >
      <div className={`relative h-32 overflow-hidden bg-gradient-to-br ${s.gradient}`}>
        <div className="grid-bg absolute inset-0 opacity-60" />
        <SeriesIcon slug={series.slug} className={`absolute -bottom-6 -right-4 size-36 opacity-20 ${s.text} transition-transform duration-500 group-hover:scale-110`} />
        <div className={`absolute left-5 top-5 grid size-11 place-items-center rounded-xl border ${s.border} bg-ink-900/70 backdrop-blur`}>
          <SeriesIcon slug={series.slug} className={`size-5 ${s.text}`} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          <TopicBadge topic={series.topic} />
          <DifficultyBadge difficulty={series.difficulty} />
        </div>
        <h3 className="text-lg font-semibold leading-snug text-ink-100">{series.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-ink-300">{series.tagline}</p>
        <div className="mt-auto pt-5">
          <div className="flex items-center gap-4 text-xs text-ink-400">
            <span className="flex items-center gap-1.5"><PlayCircle className="size-3.5" />{series.episodes.length} episodes</span>
            <span className="flex items-center gap-1.5"><Clock className="size-3.5" />{stats.minutes} min</span>
            {stats.labs > 0 && <span className="flex items-center gap-1.5"><FlaskConical className="size-3.5" />{stats.labs} labs</span>}
          </div>
          <SeriesProgress keys={series.episodes.map((e) => episodeKey(series.slug, e.slug))} className="mt-4" />
        </div>
      </div>
    </Link>
  );
}
