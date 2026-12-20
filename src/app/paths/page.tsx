import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PATHS, episodeKey, getSeries, seriesStats } from "@/lib/content";
import { TopicBadge, DifficultyBadge, topicStyles } from "@/components/ui";
import { SeriesIcon } from "@/components/icons";
import { SeriesProgress } from "@/components/SeriesProgress";

export const metadata: Metadata = {
  title: "Learning paths",
  description: "Guided sequences of series that take you from fundamentals to job-ready skills.",
};

export default function PathsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Learning paths</h1>
      <p className="mt-3 max-w-2xl text-ink-300">Follow a path in order. Each series builds on the one before it.</p>
      <div className="mt-12 space-y-14">
        {PATHS.map((path) => {
          const series = path.series.map((s) => getSeries(s)!).filter(Boolean);
          const minutes = series.reduce((n, s) => n + seriesStats(s).minutes, 0);
          const s = topicStyles[path.topic];
          return (
            <section key={path.slug} id={path.slug} className="scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3">
                <TopicBadge topic={path.topic} />
                <span className="text-sm text-ink-400">
                  {series.length} series · {Math.round(minutes / 6) / 10} hours of video + labs
                </span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold">{path.title}</h2>
              <p className="mt-2 max-w-2xl text-ink-300">{path.description}</p>
              <ol className="relative mt-6 space-y-4 border-l border-ink-700 pl-8">
                {series.map((ser, i) => (
                  <li key={ser.slug} className="relative">
                    <span className={`absolute -left-[45px] top-5 grid size-7 place-items-center rounded-full border ${s.border} bg-ink-900 font-mono text-xs ${s.text}`}>{i + 1}</span>
                    <Link href={`/series/${ser.slug}`} className="group flex items-center gap-4 rounded-2xl border border-ink-700 bg-ink-850 p-5 transition hover:border-ink-500">
                      <span className={`grid size-12 shrink-0 place-items-center rounded-xl border ${topicStyles[ser.topic].border} ${topicStyles[ser.topic].bg}`}>
                        <SeriesIcon slug={ser.slug} className={`size-6 ${topicStyles[ser.topic].text}`} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink-100">{ser.title}</span>
                          <DifficultyBadge difficulty={ser.difficulty} />
                        </span>
                        <span className="mt-1 block text-sm text-ink-300">{ser.tagline}</span>
                        <SeriesProgress keys={ser.episodes.map((e) => episodeKey(ser.slug, e.slug))} className="mt-3 max-w-xs" />
                      </span>
                      <ArrowRight className="size-5 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-100" />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
