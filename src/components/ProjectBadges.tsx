import { Code, Gamepad2, Globe, Library, Monitor, Puzzle, SquareTerminal } from 'lucide-preact';
import { siAndroid, siApple, siLinux, siObsidian, type SimpleIcon } from 'simple-icons';
import type { ProjectBadgeId, ProjectBadgeKind } from '../lib/project-badges';

export interface ProjectBadgeItem {
  id: ProjectBadgeId;
  label: string;
  kind: ProjectBadgeKind;
  href: string | null;
}

interface Props {
  badges: readonly ProjectBadgeItem[];
  /** Inert preview used by the /submit builder (no links or navigation). */
  preview?: boolean;
}

type LucideIcon = typeof Globe;

const lucideIcons: Partial<Record<ProjectBadgeId, LucideIcon>> = {
  windows: Monitor,
  web: Globe,
  terminal: SquareTerminal,
  vscode: Code,
  'browser-extension': Puzzle,
  library: Library,
  game: Gamepad2,
};

// Existing installed brand icons only; missing brands use a generic Lucide icon.
const brandIcons: Partial<Record<ProjectBadgeId, SimpleIcon>> = {
  linux: siLinux,
  macos: siApple,
  android: siAndroid,
  obsidian: siObsidian,
};

// Full class strings keep Tailwind's scanner happy; colors live in global.css.
const badgeTones: Record<ProjectBadgeId, string> = {
  linux: 'bg-badge-linux-soft text-badge-linux',
  windows: 'bg-badge-windows-soft text-badge-windows',
  macos: 'bg-badge-macos-soft text-badge-macos',
  android: 'bg-badge-android-soft text-badge-android',
  web: 'bg-badge-web-soft text-badge-web',
  terminal: 'bg-badge-terminal-soft text-badge-terminal',
  obsidian: 'bg-badge-obsidian-soft text-badge-obsidian',
  vscode: 'bg-badge-vscode-soft text-badge-vscode',
  'browser-extension': 'bg-badge-browser-extension-soft text-badge-browser-extension',
  library: 'bg-badge-library-soft text-badge-library',
  game: 'bg-badge-game-soft text-badge-game',
};

function BadgeIcon({ id, size }: { id: ProjectBadgeId; size: number }) {
  const brand = brandIcons[id];
  if (brand) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
        class="shrink-0"
      >
        <path d={brand.path} />
      </svg>
    );
  }

  const Icon = lucideIcons[id] ?? Globe;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" class="shrink-0" />;
}

/**
 * Shared badge row: compact icon-only OS badges grouped first, then labelled
 * icon badges. Links sit above the card/list overlay; previews are inert.
 */
export default function ProjectBadges({ badges, preview = false }: Props) {
  if (badges.length === 0) return null;

  const osBadges = badges.filter((badge) => badge.kind === 'os');
  const otherBadges = badges.filter((badge) => badge.kind === 'other');

  const renderBadge = (badge: ProjectBadgeItem) => {
    const isOs = badge.kind === 'os';
    const className = [
      'relative z-10 inline-flex items-center rounded-sm text-xs transition-colors',
      'hover:bg-surface-hover hover:text-fg',
      badgeTones[badge.id],
      isOs ? 'h-6 w-6 justify-center' : 'gap-1 px-2 py-0.5',
    ].join(' ');
    const content = (
      <>
        <BadgeIcon id={badge.id} size={isOs ? 14 : 13} />
        {!isOs && <span>{badge.label}</span>}
      </>
    );

    if (preview || !badge.href) {
      return (
        <span
          key={badge.id}
          class={className}
          title={isOs ? badge.label : undefined}
          role={isOs ? 'img' : undefined}
          aria-label={isOs ? badge.label : undefined}
        >
          {content}
        </span>
      );
    }

    return (
      <a
        key={badge.id}
        href={badge.href}
        class={className}
        title={isOs ? badge.label : undefined}
        aria-label={isOs ? badge.label : undefined}
      >
        {content}
      </a>
    );
  };

  return (
    <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
      {osBadges.length > 0 && (
        <div class="inline-flex items-center gap-1" role="group" aria-label="Platforms">
          {osBadges.map(renderBadge)}
        </div>
      )}
      {otherBadges.length > 0 && (
        <div class="flex min-w-0 flex-wrap items-center gap-1.5">
          {otherBadges.map(renderBadge)}
        </div>
      )}
    </div>
  );
}
