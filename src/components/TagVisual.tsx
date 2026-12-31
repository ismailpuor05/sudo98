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
}: {
  groupId: string;
  nodeId: string;
  mobileHidden?: boolean;
}) {
  const key = tagVisualKey(groupId, nodeId);
  const hiddenClass = mobileHidden ? ' tags-generic-visual' : '';

  if (key.startsWith('badge:')) {
    const id = key.slice('badge:'.length) as BadgeIconKey;
    const box =
      id === 'ios'
        ? 'bg-tone-farsi-soft text-tone-farsi'
        : (badgeToneClasses[id as keyof typeof badgeToneClasses] ?? neutralBox);
    return (
      <span
        aria-hidden="true"
        class={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ${box}${hiddenClass}`}
      >
        <ProjectBadgeIcon id={id} size={14} />
      </span>
    );
  }

  const visual = lucideVisuals[key] ?? lucideVisuals['lucide:tag'];
  return (
    <span
      aria-hidden="true"
      class={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ${visual.box}${hiddenClass}`}
    >
      <visual.Icon size={14} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
