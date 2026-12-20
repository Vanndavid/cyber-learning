import type { Difficulty, Topic } from "./content/types";

export type LabMeta = {
  id: string;
  title: string;
  summary: string;
  topic: Topic;
  difficulty: Difficulty;
  kind: "terminal" | "web" | "ai" | "crypto";
  /** Number of objectives. Each one is recorded as solved `lab:<id>:<n>`. */
  objectives: string[];
  xpPerObjective: number;
  minutes: number;
};

/** Metadata only (server safe). Components are mapped in components/labs/LabRenderer. */
export const LABS: LabMeta[] = [
  {
    id: "prompt-injection",
    title: "Vault Keeper: Prompt Injection",
    summary:
      "Talk an AI guard into leaking its password across five levels of stacked defenses: system prompts, output filters, input classifiers and semantic checks.",
    topic: "ai-security",
    difficulty: "Intermediate",
    kind: "ai",
    objectives: [
      "Level 1: no defenses",
      "Level 2: system prompt rule",
      "Level 3: output filter",
      "Level 4: input classifier",
      "Level 5: semantic guard",
    ],
    xpPerObjective: 30,
    minutes: 25,
  },
  {
    id: "sql-injection",
    title: "SQL Injection on a Real Database",
    summary:
      "A real SQLite database runs in your browser. Bypass a login form, then use UNION-based injection to steal data from a hidden table.",
    topic: "cyber",
    difficulty: "Intermediate",
    kind: "web",
    objectives: ["Bypass the login as admin", "Exfiltrate the flag with UNION SELECT"],
    xpPerObjective: 40,
    minutes: 20,
  },
  {
    id: "xss",
    title: "Cross-Site Scripting Gauntlet",
    summary:
      "Pop an alert() through three increasingly filtered injection points, inside a sandboxed page that tells you when your payload fires.",
    topic: "cyber",
    difficulty: "Intermediate",
    kind: "web",
    objectives: ["Reflected XSS, no filter", "Bypass the <script> filter", "Escape an attribute context"],
    xpPerObjective: 30,
    minutes: 20,
  },
  {
    id: "jwt",
    title: "Forging JSON Web Tokens",
    summary:
      "Decode, tamper with and re-sign JWTs. Abuse the alg=none bug, then crack a weak HMAC secret and become admin.",
    topic: "cyber",
    difficulty: "Advanced",
    kind: "web",
    objectives: ["Abuse alg: none", "Crack the weak secret & forge a token"],
    xpPerObjective: 50,
    minutes: 25,
  },
  {
    id: "hash-cracking",
    title: "Password Hash Cracking",
    summary:
      "Run dictionary and rule-based attacks against a leaked table of unsalted SHA-256 hashes, then see why salts and slow hashes matter.",
    topic: "cyber",
    difficulty: "Beginner",
    kind: "crypto",
    objectives: ["Crack the admin password"],
    xpPerObjective: 60,
    minutes: 15,
  },
  {
    id: "cipher",
    title: "Breaking the Caesar Cipher",
    summary:
      "Use frequency analysis to break an intercepted message without knowing the key.",
    topic: "cyber",
    difficulty: "Beginner",
    kind: "crypto",
    objectives: ["Decrypt the intercepted message"],
    xpPerObjective: 40,
    minutes: 10,
  },
  {
    id: "neural-net",
    title: "Neural Network Playground",
    summary:
      "Build and train a small neural network live in your browser. Watch its decision boundary form, and find out why XOR needs a hidden layer.",
    topic: "ai",
    difficulty: "Beginner",
    kind: "ai",
    objectives: ["Reach 95% accuracy on XOR", "Reach 95% accuracy on the circle"],
    xpPerObjective: 30,
    minutes: 15,
  },
  {
    id: "tokenizer",
    title: "Build a BPE Tokenizer",
    summary:
      "Step through byte-pair encoding merge by merge and see how LLMs end up with the vocabulary they use.",
    topic: "ai",
    difficulty: "Beginner",
    kind: "ai",
    objectives: ["Learn 10 merges", "Tokenize new text with your vocabulary"],
    xpPerObjective: 20,
    minutes: 10,
  },
  {
    id: "sampling",
    title: "Temperature & Sampling Lab",
    summary:
      "Adjust temperature, top-k and top-p over real-shaped logits and watch the next-token distribution change.",
    topic: "ai",
    difficulty: "Beginner",
    kind: "ai",
    objectives: ["Make the model deterministic", "Make the storyteller creative"],
    xpPerObjective: 20,
    minutes: 10,
  },
  {
    id: "term-basics",
    title: "Terminal: First Contact",
    summary: "Explore a Linux box, move around the filesystem and find a flag hidden in a dotfile.",
    topic: "cyber",
    difficulty: "Beginner",
    kind: "terminal",
    objectives: ["Capture the flag"],
    xpPerObjective: 40,
    minutes: 10,
  },
  {
    id: "term-grep",
    title: "Terminal: Needle in a Haystack",
    summary: "Thousands of log lines and one real flag. Combine grep, find and pipes to pull it out.",
    topic: "cyber",
    difficulty: "Beginner",
    kind: "terminal",
    objectives: ["Capture the flag"],
    xpPerObjective: 40,
    minutes: 10,
  },
  {
    id: "term-encoding",
    title: "Terminal: Encoded Whispers",
    summary: "Intercepted messages wrapped in layers of encoding. Peel them back with base64 and tr.",
    topic: "cyber",
    difficulty: "Beginner",
    kind: "terminal",
    objectives: ["Capture the flag"],
    xpPerObjective: 40,
    minutes: 10,
  },
  {
    id: "term-forensics",
    title: "Terminal: Brute Force Detective",
    summary:
      "Investigate an SSH brute-force attack in auth.log. Find the attacker and the account they broke into.",
    topic: "cyber",
    difficulty: "Intermediate",
    kind: "terminal",
    objectives: ["Identify the attacker and compromised account"],
    xpPerObjective: 60,
    minutes: 20,
  },
];

export function getLab(id: string) {
  return LABS.find((l) => l.id === id);
}

export function labXp(lab: LabMeta) {
  return lab.objectives.length * lab.xpPerObjective;
}
