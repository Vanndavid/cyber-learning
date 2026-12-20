import type { Block } from "@/lib/content/types";
import { Quiz } from "./Quiz";
import { CodeChallenge } from "./CodeChallenge";
import { LabRenderer } from "@/components/labs/LabRenderer";

export function BlockRenderer({ block }: { block: Block }) {
  switch (block.type) {
    case "quiz":
      return <Quiz id={block.id} title={block.title} questions={block.questions} />;
    case "code":
      return (
        <CodeChallenge
          id={block.id}
          title={block.title}
          prompt={block.prompt}
          starter={block.starter}
          tests={block.tests}
          hints={block.hints ?? []}
          solution={block.solution}
        />
      );
    case "lab":
      return <LabRenderer id={block.id} />;
  }
}
