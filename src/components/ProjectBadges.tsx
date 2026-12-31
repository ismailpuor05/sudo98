import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { PROJECT_BADGES } from '../lib/project-badges';
import { badgeToneClasses, ProjectBadgeIcon } from './ProjectBadgeIcon';
import ProjectBadgePopover from './ProjectBadgePopover';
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

const badgeDescriptions = new Map(PROJECT_BADGES.map((badge) => [badge.id, badge.description]));

interface OpenBadge {
  badge: ProjectBadgeItem;
  anchor: HTMLElement;
}

// One shared module-level closer keeps only a single badge popover open.
let activeBadgeCloser: (() => void) | null = null;

/**
 * Shared icon-only badge row. Every badge opens the same portaled popover
 * (label, one-line Persian explanation, «دیدن همه» filter link) on hover,
 * keyboard focus or tap. Inert previews keep a title/aria-label only.
 */
export default function ProjectBadges({ badges, preview = false, inline = false }: Props) {
  const [open, setOpen] = useState<OpenBadge | null>(null);
  const openRef = useRef<OpenBadge | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  openRef.current = open;

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const close = useCallback(() => {
    cancelClose();
    if (activeBadgeCloser === close) activeBadgeCloser = null;
    setOpen(null);
  }, [cancelClose]);

  useEffect(
    () => () => {
      cancelClose();
      if (activeBadgeCloser === close) activeBadgeCloser = null;
    },
    [cancelClose, close],
  );

  const openBadge = (badge: ProjectBadgeItem, anchor: HTMLElement) => {
    if (activeBadgeCloser && activeBadgeCloser !== close) {
      const previous = activeBadgeCloser;
      activeBadgeCloser = null;
      previous();
    }
    activeBadgeCloser = close;
    cancelClose();
    setOpen({ badge, anchor });
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      const current = openRef.current;
      if (!current) return;
      const active = document.activeElement;
      if (
        active &&
        (current.anchor.contains(active) || popoverRef.current?.contains(active))
      ) {
        return;
      }
      close();
    }, 160);
  };

  if (badges.length === 0) return null;

  const osBadges = badges.filter((badge) => badge.kind === 'os');
  const otherBadges = badges.filter((badge) => badge.kind === 'other');

  const renderBadge = (badge: ProjectBadgeItem) => {
    const className = [
      'relative z-10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm transition-colors',
      'hover:bg-surface-hover hover:text-fg',
      badgeToneClasses[badge.id],
    ].join(' ');

    if (preview || !badge.href) {
      return (
        <span
          key={badge.id}
          class={className}
          title={badge.label}
          role="img"
          aria-label={badge.label}
        >
          <ProjectBadgeIcon id={badge.id} size={14} />
        </span>
      );
    }

    return (
      <button
        key={badge.id}
        type="button"
        class={className}
        aria-label={badge.label}
        aria-haspopup="dialog"
        aria-expanded={open?.badge.id === badge.id}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          cancelClose();
          openBadge(badge, event.currentTarget);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return;
          scheduleClose();
        }}
        onFocus={(event) => {
          cancelClose();
          openBadge(badge, event.currentTarget);
        }}
        onClick={(event) => {
          cancelClose();
          openBadge(badge, event.currentTarget);
        }}
      >
        <ProjectBadgeIcon id={badge.id} size={14} />
      </button>
    );
  };

  const osGroup =
    osBadges.length > 0 ? (
      <div class="inline-flex shrink-0 items-center gap-1" role="group" aria-label="Platforms">
        {osBadges.map(renderBadge)}
      </div>
    ) : null;

  const popover =
    open && !preview ? (
      <ProjectBadgePopover
        badge={open.badge}
        anchor={open.anchor}
        description={badgeDescriptions.get(open.badge.id) ?? ''}
        panelRef={popoverRef}
        onClose={close}
        onPointerEnter={() => cancelClose()}
        onPointerLeave={scheduleClose}
      />
    ) : null;

  if (inline) {
    return (
      <>
        <div class="contents">
          {osGroup}
          {otherBadges.map(renderBadge)}
        </div>
        {popover}
      </>
    );
  }

  return (
    <>
      <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
        {osGroup}
        {otherBadges.length > 0 && (
          <div class="flex min-w-0 flex-wrap items-center gap-1.5">
            {otherBadges.map(renderBadge)}
          </div>
        )}
      </div>
      {popover}
    </>
  );
}
