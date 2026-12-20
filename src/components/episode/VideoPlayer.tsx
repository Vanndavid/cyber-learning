import { PlayCircle } from "lucide-react";
import type { Topic, Video } from "@/lib/content/types";
import { topicStyles } from "@/components/ui";
import { SeriesIcon } from "@/components/icons";

export function VideoPlayer({
  video,
  title,
  duration,
  topic,
  seriesSlug,
}: {
  video?: Video;
  title: string;
  duration: string;
  topic: Topic;
  seriesSlug: string;
}) {
  const frame = "aspect-video w-full overflow-hidden rounded-2xl border border-ink-700 bg-ink-950";

  if (video?.kind === "youtube") {
    return (
      <div className={frame}>
        <iframe
          className="size-full"
          src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (video?.kind === "vimeo") {
    return (
      <div className={frame}>
        <iframe className="size-full" src={`https://player.vimeo.com/video/${video.id}`} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
      </div>
    );
  }
  if (video?.kind === "file") {
    return (
      <div className={frame}>
        <video className="size-full" controls preload="metadata" poster={video.poster}>
          <source src={video.src} />
        </video>
      </div>
    );
  }

  // No recording attached yet: show a branded poster that points learners at the interactive content.
  const s = topicStyles[topic];
  return (
    <div className={`${frame} relative`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient}`} />
      <div className="grid-bg absolute inset-0 opacity-70" />
      <SeriesIcon slug={seriesSlug} className={`absolute -bottom-10 -right-6 size-72 opacity-10 ${s.text}`} />
      <div className="relative flex h-full flex-col items-center justify-center gap-2 px-4 text-center sm:gap-4 sm:px-6">
        <span className="grid size-11 place-items-center rounded-full border border-ink-500/50 bg-ink-900/70 backdrop-blur sm:size-16">
          <PlayCircle className="size-6 text-ink-100 sm:size-8" />
        </span>
        <div>
          <p className="font-semibold text-ink-100 sm:text-lg">{title}</p>
          <p className="mt-1 text-xs text-ink-300 sm:text-sm">
            Video lesson · {duration} · <span className="text-ink-100">recording in production</span>
          </p>
        </div>
        <a href="#notes" className="rounded-full border border-ink-500/60 bg-ink-900/60 px-3 py-1 text-xs text-ink-100 hover:border-ink-300 sm:px-4 sm:py-1.5 sm:text-sm">
          Notes & hands-on lab ↓
        </a>
      </div>
    </div>
  );
}
