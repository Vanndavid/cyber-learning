import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Code2, FlaskConical, ListChecks } from "lucide-react";
import { SERIES, episodeKey, getEpisode } from "@/lib/content";
import { getLab } from "@/lib/labs";
import { Markdown } from "@/components/Markdown";
import { VideoPlayer } from "@/components/episode/VideoPlayer";
import { BlockRenderer } from "@/components/episode/BlockRenderer";
import { CompleteEpisodeButton, SidebarEpisodeLink } from "@/components/EpisodeProgress";
import { DifficultyBadge, TopicBadge } from "@/components/ui";

export function generateStaticParams() {
  return SERIES.flatMap((s) => s.episodes.map((e) => ({ slug: s.slug, episode: e.slug })));
}

export async function generateMetadata({ params }: PageProps<"/series/[slug]/[episode]">): Promise<Metadata> {
  const { slug, episode } = await params;
  const found = getEpisode(slug, episode);
  return found ? { title: `${found.episode.title} · ${found.series.title}`, description: found.episode.summary } : {};
}

export default async function EpisodePage({ params }: PageProps<"/series/[slug]/[episode]">) {
  const { slug, episode: episodeSlug } = await params;
  const found = getEpisode(slug, episodeSlug);
  if (!found) notFound();
  const { series, episode, index, prev, next } = found;
  const key = episodeKey(series.slug, episode.slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-sm text-ink-400">
        <Link href="/series" className="hover:text-ink-100">Series</Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/series/${series.slug}`} className="hover:text-ink-100">{series.title}</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-ink-300">Episode {index + 1}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <VideoPlayer video={episode.video} title={episode.title} duration={episode.duration} topic={series.topic} seriesSlug={series.slug} />

          <header className="mt-8">
            <div className="flex flex-wrap gap-2">
              <TopicBadge topic={series.topic} />
              <DifficultyBadge difficulty={series.difficulty} />
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{episode.title}</h1>
            <p className="mt-3 text-lg text-ink-300">{episode.summary}</p>
          </header>

          <section id="notes" className="mt-10 scroll-mt-24 rounded-2xl border border-ink-700 bg-ink-850/60 p-6 sm:p-8">
            <h2 className="mb-6 text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Lesson notes</h2>
            <Markdown>{episode.notes}</Markdown>
          </section>

          {episode.blocks.length > 0 && (
            <section className="mt-12">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Hands-on</h2>
              <div className="mt-5 space-y-8">
                {episode.blocks.map((block, i) => (
                  <BlockRenderer key={i} block={block} />
                ))}
              </div>
            </section>
          )}

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink-700 pt-8">
            <CompleteEpisodeButton k={key} nextHref={next ? `/series/${series.slug}/${next.slug}` : undefined} />
            <div className="flex gap-2">
              {prev && (
                <Link href={`/series/${series.slug}/${prev.slug}`} className="inline-flex items-center gap-1 rounded-xl border border-ink-700 px-3 py-2.5 text-sm text-ink-300 hover:text-ink-100">
                  <ChevronLeft className="size-4" /> Previous
                </Link>
              )}
              {next ? (
                <Link href={`/series/${series.slug}/${next.slug}`} className="inline-flex items-center gap-1 rounded-xl border border-ink-700 px-3 py-2.5 text-sm text-ink-300 hover:text-ink-100">
                  Next <ChevronRight className="size-4" />
                </Link>
              ) : (
                <Link href={`/series/${series.slug}`} className="inline-flex items-center gap-1 rounded-xl border border-ink-700 px-3 py-2.5 text-sm text-ink-300 hover:text-ink-100">
                  Back to series
                </Link>
              )}
            </div>
          </div>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-ink-700 bg-ink-850 p-3">
            <Link href={`/series/${series.slug}`} className="block px-3 pb-3 pt-2">
              <p className="text-xs uppercase tracking-wider text-ink-400">Series</p>
              <p className="mt-1 font-semibold text-ink-100 hover:underline">{series.title}</p>
            </Link>
            <ol className="space-y-0.5">
              {series.episodes.map((e, i) => (
                <li key={e.slug}>
                  <SidebarEpisodeLink
                    href={`/series/${series.slug}/${e.slug}`}
                    k={episodeKey(series.slug, e.slug)}
                    index={i}
                    title={e.title}
                    duration={e.duration}
                    active={e.slug === episode.slug}
                  />
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-4 rounded-2xl border border-ink-700 bg-ink-850 p-5">
            <p className="text-xs uppercase tracking-wider text-ink-400">In this episode</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-300">
              {episode.blocks.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  {b.type === "lab" ? <FlaskConical className="size-4 text-cyber" /> : b.type === "code" ? <Code2 className="size-4 text-aisec" /> : <ListChecks className="size-4 text-ai" />}
                  {b.type === "lab" ? getLab(b.id)?.title : b.type === "code" ? b.title : b.title ?? "Knowledge check"}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
