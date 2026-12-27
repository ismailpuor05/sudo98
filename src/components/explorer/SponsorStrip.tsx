import { HeartHandshake } from 'lucide-preact';
import { withBase } from '../../lib/url';
import type { Sponsor } from '../../lib/types';

interface Props {
  sponsors: Sponsor[];
}

export default function SponsorStrip({ sponsors }: Props) {
  return (
    <aside
      class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3 text-xs text-fg-muted"
      aria-label="حامیان"
    >
      {sponsors.length > 0 ? (
        <div class="flex flex-wrap items-center gap-2">
          <HeartHandshake size={15} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
          <span>حامیان sudo98:</span>
          {sponsors.map((sponsor) => (
            <a
              href={sponsor.url}
              target="_blank"
              rel="noopener noreferrer"
              class="font-bold text-fg transition-colors hover:text-link-hover hover:underline"
              title={sponsor.note ?? sponsor.name}
            >
              {sponsor.name}
            </a>
          ))}
        </div>
      ) : (
        <span class="flex items-center gap-2">
          <HeartHandshake size={15} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
          <span>حمایت مالی هیچ تأثیری در ترتیب یا امتیاز پروژه‌ها ندارد.</span>
        </span>
      )}
      <a href={withBase('sponsors')} class="font-bold text-fg transition-colors hover:text-link-hover hover:underline">
        حمایت از sudo98
      </a>
    </aside>
  );
}
