export type Topic = "ai" | "cyber" | "ai-security";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export type QuizQuestion = {
  q: string;
  options: string[];
  /** index into options */
  answer: number;
  explain: string;
};

export type CodeTest = {
  name: string;
  /** JS run after the learner's code. Use assertEqual / assertClose / assert. */
  code: string;
};

export type Block =
  | { type: "quiz"; id: string; title?: string; questions: QuizQuestion[] }
  | {
      type: "code";
      id: string;
      title: string;
      prompt: string;
      starter: string;
      tests: CodeTest[];
      hints?: string[];
      solution: string;
    }
  | { type: "lab"; id: string };

export type Video =
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string }
  | { kind: "file"; src: string; poster?: string };

export type Episode = {
  slug: string;
  title: string;
  summary: string;
  /** mm:ss runtime of the video lesson */
  duration: string;
  video?: Video;
  /** Markdown lesson notes */
  notes: string;
  blocks: Block[];
};

export type Series = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  topic: Topic;
  difficulty: Difficulty;
  skills: string[];
  episodes: Episode[];
};

export type LearningPath = {
  slug: string;
  title: string;
  description: string;
  topic: Topic;
  series: string[];
};
