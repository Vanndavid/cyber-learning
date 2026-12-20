import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Clock, Code2, FlaskConical, ListChecks, PlayCircle, Zap } from "lucide-react";
import { SERIES, episodeKey, getSeries, seriesStats } from "@/lib/content";
import { getLab } from "@/lib/labs";
import { DifficultyBadge, TopicBadge, topicStyles } from "@/components/ui";
import { SeriesIcon } from "@/components/icons";
import { ContinueButton, EpisodeCheck } from "@/components/EpisodeProgress";
import { SeriesProgress } from "@/components/SeriesProgress";

export function generateStaticParams() {
  return SERIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeries(slug);
  return series ? { title: series.title, description: series.tagline } : {};
}

export default async function SeriesPage({ params }: PageProps<"/series/[slug]">) {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) notFound();
  const stats = seriesStats(series);
  const s = topicStyles[series.topic];
  const keys = series.episodes.map((e) => episodeKey(series.slug, e.slug));

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-700/70">
        <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-70`} />
        <div className="grid-bg absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <SeriesIcon slug={series.slug} className={`absolute -right-10 top-6 size-80 opacity-[0.07] ${s.text}`} />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <Link href="/series" className="inline-flex items-center gap-1 text-sm text-ink-300 hover:text-ink-100">
            <ChevronLeft className="size-4" /> All series
          </Link>
          <div className="mt-6 flex flex-wrap gap-2">
            <TopicBadge topic={series.topic} />
            <DifficultyBadge difficulty={series.difficulty} />
          </div>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{series.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-300">{series.description}</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-300">
            <span className="flex items-center gap-1.5"><PlayCircle className="size-4" />{series.episodes.length} episodes</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4" />{stats.minutes} min of video</span>
            <span className="flex items-center gap-1.5"><FlaskConical className="size-4" />{stats.labs} labs</span>
            <span className="flex items-center gap-1.5"><ListChecks className="size-4" />{stats.challenges} challenges</span>
            <span className="flex items-center gap-1.5 text-yellow-300/90"><Zap className="size-4" />{stats.xp} XP</span>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <ContinueButton seriesSlug={series.slug} episodes={series.episodes.map((e) => ({ slug: e.slug, title: e.title }))} />
            <SeriesProgress keys={keys} className="w-56" />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_300px]">
        <ol className="space-y-3">
          {series.episodes.map((ep, i) => (
            <li key={ep.slug}>
              <Link
                href={`/series/${series.slug}/${ep.slug}`}
                className="group flex gap-5 rounded-2xl border border-ink-700 bg-ink-850 p-5 transition hover:border-ink-500"
              >
                <div className="flex flex-col items-center gap-2">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full border ${s.border} ${s.bg} font-mono text-sm ${s.text}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <EpisodeCheck k={keys[i]} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h2 className="font-semibold text-ink-100 group-hover:underline group-hover:underline-offset-4">{ep.title}</h2>
                    <span className="font-mono text-xs text-ink-400">{ep.duration}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-300">{ep.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ep.blocks.map((b, j) => (
                      <span key={j} className="inline-flex items-center gap-1.5 rounded-md bg-ink-700/60 px-2 py-0.5 text-xs text-ink-300">
                        {b.type === "lab" ? <FlaskConical className="size-3" /> : b.type === "code" ? <Code2 className="size-3" /> : <ListChecks className="size-3" />}
                        {b.type === "lab" ? getLab(b.id)?.title ?? "Lab" : b.type === "code" ? b.title : "Quiz"}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
        <aside className="space-y-6">
          <div className="rounded-2xl border border-ink-700 bg-ink-850 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-400">You&apos;ll learn</h3>
            <ul className="mt-4 space-y-2.5">
              {series.skills.map((skill) => (
                <li key={skill} className="flex items-center gap-2.5 text-sm text-ink-100">
                  <span className={`size-1.5 rounded-full ${s.dot}`} /> {skill}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
