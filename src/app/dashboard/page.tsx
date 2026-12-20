import type { Metadata } from "next";
import { SERIES, blockSolveIds, episodeKey } from "@/lib/content";
import { LABS } from "@/lib/labs";
import { Dashboard, type SeriesSummary } from "@/components/Dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  const series: SeriesSummary[] = SERIES.map((s) => ({
    slug: s.slug,
    title: s.title,
    topic: s.topic,
    episodes: s.episodes.map((e) => ({ key: episodeKey(s.slug, e.slug), slug: e.slug, title: e.title })),
    challengeIds: s.episodes.flatMap((e) => e.blocks.filter((b) => b.type !== "lab").flatMap(blockSolveIds)),
  }));
  return <Dashboard series={series} labs={LABS} />;
}
