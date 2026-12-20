import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ChevronLeft, Clock } from "lucide-react";
import { LABS, getLab } from "@/lib/labs";
import { episodesForLab } from "@/lib/content";
import { LabRenderer } from "@/components/labs/LabRenderer";
import { DifficultyBadge, TopicBadge } from "@/components/ui";

export function generateStaticParams() {
  return LABS.map((l) => ({ slug: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/labs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lab = getLab(slug);
  return lab ? { title: lab.title, description: lab.summary } : {};
}

export default async function LabPage({ params }: PageProps<"/labs/[slug]">) {
  const { slug } = await params;
  const lab = getLab(slug);
  if (!lab) notFound();
  const lessons = episodesForLab(lab.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link href="/labs" className="inline-flex items-center gap-1 text-sm text-ink-300 hover:text-ink-100">
        <ChevronLeft className="size-4" /> All labs
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <TopicBadge topic={lab.topic} />
        <DifficultyBadge difficulty={lab.difficulty} />
        <span className="flex items-center gap-1 text-xs text-ink-400">
          <Clock className="size-3.5" /> ~{lab.minutes} min
        </span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{lab.title}</h1>
      <p className="mt-3 max-w-3xl text-ink-300">{lab.summary}</p>
      {lessons.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-400">
          <BookOpen className="size-4" /> Taught in:
          {lessons.map((l) => (
            <Link key={l.series.slug + l.episodeSlug} href={`/series/${l.series.slug}/${l.episodeSlug}`} className="text-ink-100 underline underline-offset-4 hover:text-white">
              {l.series.title} → {l.episodeTitle}
            </Link>
          ))}
        </p>
      )}
      <div className="mt-8">
        <LabRenderer id={lab.id} />
      </div>
    </div>
  );
}
