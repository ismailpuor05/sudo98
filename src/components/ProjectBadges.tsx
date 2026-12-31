import { badgeToneClasses, ProjectBadgeIcon } from './ProjectBadgeIcon';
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
  /** Flatten badges into the parent wrapping row (used by compact list rows). */
  inline?: boolean;
}

/**
 * Shared badge row: compact icon-only OS badges grouped first, then labelled
 * icon badges. Links sit above the card/list overlay; previews are inert.
 */
export default function ProjectBadges({ badges, preview = false, inline = false }: Props) {
  if (badges.length === 0) return null;

  const osBadges = badges.filter((badge) => badge.kind === 'os');
  const otherBadges = badges.filter((badge) => badge.kind === 'other');

  const renderBadge = (badge: ProjectBadgeItem) => {
    const isOs = badge.kind === 'os';
    const className = [
      'relative z-10 inline-flex items-center rounded-sm text-xs transition-colors',
      'hover:bg-surface-hover hover:text-fg',
      badgeToneClasses[badge.id],
      isOs ? 'h-6 w-6 justify-center' : 'gap-1 px-2 py-0.5',
    ].join(' ');
    const content = (
      <>
        <ProjectBadgeIcon id={badge.id} size={isOs ? 14 : 13} />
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

  const osGroup =
    osBadges.length > 0 ? (
      <div class="inline-flex shrink-0 items-center gap-1" role="group" aria-label="Platforms">
        {osBadges.map(renderBadge)}
      </div>
    ) : null;

  if (inline) {
    return (
      <div class="contents">
        {osGroup}
        {otherBadges.map(renderBadge)}
      </div>
    );
  }

  return (
    <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
      {osGroup}
      {otherBadges.length > 0 && (
        <div class="flex min-w-0 flex-wrap items-center gap-1.5">
          {otherBadges.map(renderBadge)}
        </div>
      )}
    </div>
  );
}
