import { useState } from 'preact/hooks';
import { ExternalLink, Play } from 'lucide-preact';
import { videoProviderLabels } from '../lib/videos';
import type { ProjectVideo } from '../lib/types';

interface Props {
  video: ProjectVideo;
  projectName: string;
}

/**
 * Click-to-load video player. No provider iframe or thumbnail is requested
 * until the visitor explicitly activates the card, and a plain watch link is
 * always available as a fallback.
 */
export default function VideoEmbed({ video, projectName }: Props) {
  const [active, setActive] = useState(false);
  const provider = videoProviderLabels[video.provider];
  const title = `ویدیوی ${projectName} در ${provider}`;

  return (
    <div class="flex flex-col gap-2">
      {active ? (
        <div class="aspect-video w-full overflow-hidden rounded-lg border border-border bg-canvas">
          <iframe
            src={video.embed_url}
            title={title}
            class="h-full w-full"
            loading="lazy"
            allowFullScreen
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          />
        </div>
      ) : (
        <button
          type="button"
          class="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 text-fg transition-colors hover:border-card-hover hover:bg-surface-hover"
          onClick={() => setActive(true)}
          title={`پخش ویدیو در ${provider}`}
          aria-label={`پخش ویدیو در ${provider}: ${title}`}
        >
          <span class="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border-strong bg-surface text-fg">
            <Play size={20} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span class="text-sm font-bold text-fg">{provider}</span>
          <span class="text-xs text-fg-muted">برای بارگذاری ویدیو کلیک کنید</span>
        </button>
      )}

      <a
        href={video.watch_url}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex w-fit items-center gap-1.5 text-xs text-fg-muted transition-colors hover:text-link-hover"
      >
        <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
        <span>تماشا در {provider}</span>
      </a>
    </div>
  );
}
