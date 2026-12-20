import type { Block, LearningPath, Series } from "./types";
import { neuralNetworks } from "./series/neural-networks";
import { llms } from "./series/llms";
import { ragAgents } from "./series/rag-agents";
import { aiRedTeaming } from "./series/ai-red-teaming";
import { linuxCtf } from "./series/linux-ctf";
import { webHacking } from "./series/web-hacking";
import { cryptography } from "./series/cryptography";
import { LABS, getLab, labXp } from "../labs";
import { XP } from "../xp";

export const SERIES: Series[] = [
  neuralNetworks,
  llms,
  ragAgents,
  aiRedTeaming,
  linuxCtf,
  webHacking,
  cryptography,
];

export const PATHS: LearningPath[] = [
  {
    slug: "ai-engineer",
    title: "AI Engineer",
    description:
      "Go from a single neuron to production LLM apps. Understand the model deeply enough to build with it well.",
    topic: "ai",
    series: ["neural-networks-from-scratch", "how-llms-work", "building-with-llms"],
  },
  {
    slug: "penetration-tester",
    title: "Penetration Tester",
    description:
      "Command-line fluency, crypto fundamentals and the web vulnerabilities behind most real-world breaches.",
    topic: "cyber",
    series: ["linux-ctf-essentials", "practical-cryptography", "web-hacking-fundamentals"],
  },
  {
    slug: "ai-security-specialist",
    title: "AI Security Specialist",
    description:
      "Where the two fields meet. Understand LLM internals, attack them like a red-teamer, and secure the web apps around them.",
    topic: "ai-security",
    series: ["how-llms-work", "ai-red-teaming", "web-hacking-fundamentals"],
  },
];

export { TOPICS } from "./topics";

export function getSeries(slug: string) {
  return SERIES.find((s) => s.slug === slug);
}

export function getEpisode(seriesSlug: string, episodeSlug: string) {
  const series = getSeries(seriesSlug);
  if (!series) return undefined;
  const index = series.episodes.findIndex((e) => e.slug === episodeSlug);
  if (index === -1) return undefined;
  return {
    series,
    episode: series.episodes[index],
    index,
    prev: series.episodes[index - 1],
    next: series.episodes[index + 1],
  };
}

export function episodeKey(seriesSlug: string, episodeSlug: string) {
  return `${seriesSlug}/${episodeSlug}`;
}

/** Ids recorded in progress for each interactive block. */
export function blockSolveIds(block: Block): string[] {
  if (block.type === "quiz") return [`quiz:${block.id}`];
  if (block.type === "code") return [`code:${block.id}`];
  const lab = getLab(block.id);
  return lab ? lab.objectives.map((_, i) => `lab:${lab.id}:${i + 1}`) : [];
}

export { XP };

export function seriesStats(series: Series) {
  let minutes = 0;
  let labs = 0;
  let challenges = 0;
  let xp = 0;
  for (const ep of series.episodes) {
    const [m, s] = ep.duration.split(":").map(Number);
    minutes += m + s / 60;
    xp += XP.episode;
    for (const b of ep.blocks) {
      if (b.type === "lab") {
        labs++;
        const lab = getLab(b.id);
        if (lab) xp += labXp(lab);
      } else {
        challenges++;
        xp += b.type === "quiz" ? XP.quiz : XP.code;
      }
    }
  }
  return { minutes: Math.round(minutes), labs, challenges, xp };
}

/** Where a lab is taught, used to link standalone labs back to lessons. */
export function episodesForLab(labId: string) {
  const out: { series: Series; episodeSlug: string; episodeTitle: string }[] = [];
  for (const s of SERIES) {
    for (const e of s.episodes) {
      if (e.blocks.some((b) => b.type === "lab" && b.id === labId)) {
        out.push({ series: s, episodeSlug: e.slug, episodeTitle: e.title });
      }
    }
  }
  return out;
}

export function totals() {
  const episodes = SERIES.reduce((n, s) => n + s.episodes.length, 0);
  const challenges = SERIES.reduce(
    (n, s) => n + s.episodes.reduce((m, e) => m + e.blocks.filter((b) => b.type !== "lab").length, 0),
    0,
  );
  return { series: SERIES.length, episodes, labs: LABS.length, challenges };
}
