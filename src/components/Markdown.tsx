import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-cl">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children.trim()}</ReactMarkdown>
    </div>
  );
}
