"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import type { Difficulty, Topic } from "@/lib/content/types";
import { TOPICS } from "@/lib/content/topics";

export type FilterItem = {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  text: string;
  node: ReactNode;
};

const TOPIC_FILTERS: (Topic | "all")[] = ["all", "ai", "cyber", "ai-security"];
const DIFFICULTIES: (Difficulty | "all")[] = ["all", "Beginner", "Intermediate", "Advanced"];

export function FilterGrid({ items, noun }: { items: FilterItem[]; noun: string }) {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [q, setQ] = useState("");

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (topic === "all" || i.topic === topic) &&
        (difficulty === "all" || i.difficulty === difficulty) &&
        (!query || i.text.toLowerCase().includes(query)),
    );
  }, [items, topic, difficulty, q]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {TOPIC_FILTERS.map((t) => (
            <Chip key={t} active={topic === t} onClick={() => setTopic(t)}>
              {t === "all" ? "All topics" : TOPICS[t].label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty | "all")}
            className="rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm text-ink-100 outline-none focus:border-ink-500"
            aria-label="Difficulty"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d === "all" ? "Any difficulty" : d}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm focus-within:border-ink-500">
            <Search className="size-4 text-ink-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${noun}…`}
              className="w-44 bg-transparent text-ink-100 outline-none placeholder:text-ink-400"
            />
          </label>
        </div>
      </div>
      <p className="mt-6 text-sm text-ink-400">
        {visible.length} {noun}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((i) => (
          <div key={i.id} className="flex [&>*]:flex-1">
            {i.node}
          </div>
        ))}
      </div>
      {visible.length === 0 && (
        <p className="mt-10 rounded-2xl border border-dashed border-ink-700 p-10 text-center text-ink-400">
          Nothing matches those filters yet.
        </p>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
        active ? "border-ink-100 bg-ink-100 text-ink-900" : "border-ink-700 bg-ink-850 text-ink-300 hover:border-ink-500 hover:text-ink-100"
      }`}
    >
      {children}
    </button>
  );
}
