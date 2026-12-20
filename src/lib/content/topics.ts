import type { Topic } from "./types";

export const TOPICS: Record<Topic, { label: string; short: string }> = {
  ai: { label: "Artificial Intelligence", short: "AI" },
  cyber: { label: "Cybersecurity", short: "Cyber" },
  "ai-security": { label: "AI Security", short: "AI Security" },
};
