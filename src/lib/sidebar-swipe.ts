/** Horizontal travel (px) before a touch starts dragging the mobile drawer. */
export const SIDEBAR_SWIPE_START_DISTANCE = 20;

/** Backwards-compatible alias for the old swipe threshold name. */
export const SIDEBAR_SWIPE_MIN_DISTANCE = SIDEBAR_SWIPE_START_DISTANCE;

/** Horizontal travel must clearly dominate vertical movement. */
export const SIDEBAR_SWIPE_DIRECTION_RATIO = 1.5;

/** Drawer width fraction that commits an open/close when released slowly. */
export const SIDEBAR_SWIPE_COMMIT_RATIO = 0.35;

/** Fast flick velocity in px/ms (positive = rightward, negative = leftward). */
export const SIDEBAR_SWIPE_FLICK_VELOCITY = 0.45;

export type SidebarSwipeAction = 'open' | 'close' | null;

/**
 * True once a gesture has moved clearly horizontally (~20px) and is not a
 * mostly-vertical scroll.
 */
export function isSidebarSwipeStart(dx: number, dy: number): boolean {
  const horizontal = Math.abs(dx);
  return (
    horizontal >= SIDEBAR_SWIPE_START_DISTANCE &&
    horizontal > Math.abs(dy) * SIDEBAR_SWIPE_DIRECTION_RATIO
  );
}

/**
 * Classify a committed swipe direction in physical viewport pixels. Opening
 * the drawer swipes rightward (dx > 0), while closing swipes leftward (dx < 0).
 */
export function classifySidebarSwipe(dx: number, dy: number): SidebarSwipeAction {
  if (!isSidebarSwipeStart(dx, dy)) return null;
  return dx > 0 ? 'open' : 'close';
}

/**
 * Convert finger travel to the drawer's visible fraction (0 closed, 1 open).
 * `startOpen` is the drawer state when the gesture began.
 */
export function sidebarSwipeProgress(dx: number, width: number, startOpen: boolean): number {
  if (width <= 0) return startOpen ? 1 : 0;
  const raw = (startOpen ? 1 : 0) + dx / width;
  return Math.min(1, Math.max(0, raw));
}

/**
 * Decide whether a released drag commits in its intended direction (open when
 * starting closed, close when starting open). Position past ~35% commits, and
 * a quick flick in that direction also commits.
 */
export function shouldCommitSidebarSwipe(
  progress: number,
  velocity: number,
  opening: boolean,
): boolean {
  if (Math.abs(velocity) >= SIDEBAR_SWIPE_FLICK_VELOCITY) {
    return opening ? velocity > 0 : velocity < 0;
  }
  return opening
    ? progress >= SIDEBAR_SWIPE_COMMIT_RATIO
    : progress <= 1 - SIDEBAR_SWIPE_COMMIT_RATIO;
}
