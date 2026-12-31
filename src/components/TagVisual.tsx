import {
  AppWindow,
  Code,
  GraduationCap,
  Languages,
  LayoutGrid,
  Package,
  Scale,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-preact';
import { tagVisualKey } from '../lib/tag-presentation';
import {
  badgeToneClasses,
  ProjectBadgeIcon,
  type BadgeIconKey,
} from './ProjectBadgeIcon';

const neutralBox = 'bg-surface-2 text-fg-muted';

const lucideVisuals: Record<
  string,
  { Icon: typeof Tag; box: string }
> = {
  'lucide:app-window': {
    Icon: AppWindow,
    box: 'bg-tone-apps-soft text-tone-apps',
  },
  'lucide:code': {
    Icon: Code,
    box: 'bg-tone-dev-tools-soft text-tone-dev-tools',
  },
  'lucide:graduation-cap': {
    Icon: GraduationCap,
    box: 'bg-tone-learning-data-soft text-tone-learning-data',
  },
  'lucide:languages': {
    Icon: Languages,
    box: 'bg-tone-farsi-soft text-tone-farsi',
  },
  'lucide:layout-grid': {
    Icon: LayoutGrid,
    box: 'bg-tone-apps-soft text-tone-apps',
  },
  'lucide:package': { Icon: Package, box: neutralBox },
  'lucide:scale': { Icon: Scale, box: neutralBox },
  'lucide:shield-check': {
    Icon: ShieldCheck,
    box: 'bg-tone-network-security-soft text-tone-network-security',
  },
  'lucide:tag': { Icon: Tag, box: neutralBox },
  'lucide:user': { Icon: User, box: neutralBox },
};

/** Directory/sidebar tag glyph, using the shared semantic tone tokens. */
export function TagVisual({
  groupId,
  nodeId,
  mobileHidden = false,
  compact = false,
}: {
  groupId: string;
  nodeId: string;
  mobileHidden?: boolean;
  compact?: boolean;
}) {
  const key = tagVisualKey(groupId, nodeId);
  const hiddenClass = mobileHidden ? ' tags-generic-visual' : '';
  const boxClass = compact ? 'h-4 w-4' : 'h-6 w-6';
  const iconSize = compact ? 12 : 14;

  if (key.startsWith('badge:')) {
    const id = key.slice('badge:'.length) as BadgeIconKey;
    const box =
      id === 'ios'
        ? 'bg-tone-farsi-soft text-tone-farsi'
        : (badgeToneClasses[id as keyof typeof badgeToneClasses] ?? neutralBox);
    return (
      <span
        aria-hidden="true"
        class={`flex ${boxClass} shrink-0 items-center justify-center rounded-sm ${box}${hiddenClass}`}
      >
        <ProjectBadgeIcon id={id} size={iconSize} />
      </span>
    );
  }

  const visual = lucideVisuals[key] ?? lucideVisuals['lucide:tag'];
  return (
    <span
      aria-hidden="true"
      class={`flex ${boxClass} shrink-0 items-center justify-center rounded-sm ${visual.box}${hiddenClass}`}
    >
      <visual.Icon size={iconSize} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
