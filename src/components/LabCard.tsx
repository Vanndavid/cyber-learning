import Link from "next/link";
import { Clock, Zap } from "lucide-react";
import { labXp, type LabMeta } from "@/lib/labs";
import { DifficultyBadge, TopicBadge, topicStyles } from "./ui";
import { LAB_ICONS } from "./icons";
import { LabStatus } from "./LabStatus";

export function LabCard({ lab }: { lab: LabMeta }) {
  const Icon = LAB_ICONS[lab.kind];
  const s = topicStyles[lab.topic];
  return (
    <Link
      href={`/labs/${lab.id}`}
      className="group flex flex-col rounded-2xl border border-ink-700 bg-ink-850 p-5 transition hover:-translate-y-0.5 hover:border-ink-600"
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`grid size-10 place-items-center rounded-xl border ${s.border} ${s.bg}`}>
          <Icon className={`size-5 ${s.text}`} />
        </div>
        <LabStatus lab={lab} />
      </div>
      <h3 className="mt-4 font-semibold text-ink-100">{lab.title}</h3>
      <p className="mt-1.5 line-clamp-3 text-sm text-ink-300">{lab.summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-xs text-ink-400">
        <TopicBadge topic={lab.topic} />
        <DifficultyBadge difficulty={lab.difficulty} />
        <span className="ml-auto flex items-center gap-1"><Clock className="size-3.5" />{lab.minutes}m</span>
        <span className="flex items-center gap-1 text-yellow-300/90"><Zap className="size-3.5" />{labXp(lab)}</span>
      </div>
    </Link>
  );
}
