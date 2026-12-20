import {
  Bot,
  Brain,
  Bug,
  Globe,
  KeyRound,
  ShieldAlert,
  Sparkles,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react";
import type { LabMeta } from "@/lib/labs";

export const SERIES_ICONS: Record<string, LucideIcon> = {
  "neural-networks-from-scratch": Brain,
  "how-llms-work": Sparkles,
  "building-with-llms": Bot,
  "ai-red-teaming": ShieldAlert,
  "linux-ctf-essentials": SquareTerminal,
  "web-hacking-fundamentals": Globe,
  "practical-cryptography": KeyRound,
};

export const LAB_ICONS: Record<LabMeta["kind"], LucideIcon> = {
  terminal: SquareTerminal,
  web: Bug,
  ai: Sparkles,
  crypto: KeyRound,
};

export function SeriesIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = SERIES_ICONS[slug] ?? Sparkles;
  return <Icon className={className} />;
}
