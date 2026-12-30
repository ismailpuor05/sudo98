import {
  Code,
  Gamepad2,
  Globe,
  Library,
  Monitor,
  Puzzle,
  SquareTerminal,
} from 'lucide-preact';
import { siAndroid, siApple, siLinux, siObsidian, type SimpleIcon } from 'simple-icons';
import type { ProjectBadgeId } from '../lib/project-badges';

type LucideIcon = typeof Globe;

/** Badge icons plus the Apple glyph used for the iOS platform row. */
export type BadgeIconKey = ProjectBadgeId | 'ios';

const lucideIcons: Partial<Record<BadgeIconKey, LucideIcon>> = {
  windows: Monitor,
  web: Globe,
  terminal: SquareTerminal,
  vscode: Code,
  'browser-extension': Puzzle,
  library: Library,
  game: Gamepad2,
};

// Existing installed brand icons only; missing brands use a generic Lucide icon.
const brandIcons: Partial<Record<BadgeIconKey, SimpleIcon>> = {
  linux: siLinux,
  macos: siApple,
  ios: siApple,
  android: siAndroid,
  obsidian: siObsidian,
};

// Full class strings keep Tailwind's scanner happy; colors live in global.css.
export const badgeToneClasses: Record<ProjectBadgeId, string> = {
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

export function ProjectBadgeIcon({ id, size }: { id: BadgeIconKey; size: number }) {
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
