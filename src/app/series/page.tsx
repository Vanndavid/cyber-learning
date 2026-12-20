import type { Metadata } from "next";
import { SERIES } from "@/lib/content";
import { SeriesCard } from "@/components/SeriesCard";
import { FilterGrid } from "@/components/FilterGrid";

export const metadata: Metadata = {
  title: "Series",
  description: "Video series with hands-on labs covering AI, cybersecurity and AI security.",
};

export default function SeriesIndex() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">All series</h1>
      <p className="mt-3 max-w-2xl text-ink-300">
        Each series is a sequence of short lessons. Every episode has notes and something to do: a quiz, a code challenge
        or a live lab.
      </p>
      <div className="mt-10">
        <FilterGrid
          noun="series"
          items={SERIES.map((s) => ({
            id: s.slug,
            topic: s.topic,
            difficulty: s.difficulty,
            text: `${s.title} ${s.tagline} ${s.skills.join(" ")}`,
            node: <SeriesCard series={s} />,
          }))}
        />
      </div>
    </div>
  );
}
