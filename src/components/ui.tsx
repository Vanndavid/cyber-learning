import type { Difficulty, Topic } from "@/lib/content/types";
import { TOPICS } from "@/lib/content/topics";

export const topicStyles: Record<Topic, { text: string; bg: string; border: string; gradient: string; dot: string }> = {
  ai: {
    text: "text-ai",
    bg: "bg-ai/10",
    border: "border-ai/30",
    gradient: "from-ai-strong/40 via-ai-strong/10 to-transparent",
    dot: "bg-ai",
  },
  cyber: {
    text: "text-cyber",
    bg: "bg-cyber/10",
    border: "border-cyber/30",
    gradient: "from-cyber-strong/40 via-cyber-strong/10 to-transparent",
    dot: "bg-cyber",
  },
  "ai-security": {
    text: "text-aisec",
    bg: "bg-aisec/10",
    border: "border-aisec/30",
    gradient: "from-aisec-strong/40 via-aisec-strong/10 to-transparent",
    dot: "bg-aisec",
  },
};

export function TopicBadge({ topic }: { topic: Topic }) {
  const s = topicStyles[topic];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.text} ${s.bg} ${s.border}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {TOPICS[topic].short}
    </span>
  );
}

const difficultyStyle: Record<Difficulty, string> = {
  Beginner: "text-sky-300 bg-sky-400/10 border-sky-400/25",
  Intermediate: "text-amber-300 bg-amber-400/10 border-amber-400/25",
  Advanced: "text-rose-300 bg-rose-400/10 border-rose-400/25",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${difficultyStyle[difficulty]}`}>
      {difficulty}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">{eyebrow}</p>}
      <h2 className="text-2xl font-semibold tracking-tight text-ink-100 sm:text-3xl">{title}</h2>
      {children && <p className="mt-3 text-ink-300">{children}</p>}
    </div>
  );
}

export function ProgressBar({ value, className = "", color = "bg-cyber" }: { value: number; className?: string; color?: string }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-ink-700 ${className}`}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }} />
    </div>
  );
}
