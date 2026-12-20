import type { Metadata } from "next";
import { LABS } from "@/lib/labs";
import { LabCard } from "@/components/LabCard";
import { FilterGrid } from "@/components/FilterGrid";

export const metadata: Metadata = {
  title: "Labs",
  description: "Hands-on, in-browser labs: terminal CTFs, SQL injection, XSS, JWT forgery, prompt injection and neural networks.",
};

export default function LabsIndex() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Labs</h1>
      <p className="mt-3 max-w-2xl text-ink-300">
        Every lab runs entirely in your browser, so there&apos;s nothing to install and no real systems get harmed. Capture flags,
        complete objectives and earn XP. Each lab is also embedded in the lesson that teaches it.
      </p>
      <div className="mt-10">
        <FilterGrid
          noun="labs"
          items={LABS.map((l) => ({
            id: l.id,
            topic: l.topic,
            difficulty: l.difficulty,
            text: `${l.title} ${l.summary} ${l.kind}`,
            node: <LabCard lab={l} />,
          }))}
        />
      </div>
    </div>
  );
}
