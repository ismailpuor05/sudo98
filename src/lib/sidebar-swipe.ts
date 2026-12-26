/** Minimum horizontal travel (px) before a touch counts as a sidebar swipe. */
export const SIDEBAR_SWIPE_MIN_DISTANCE = 60;

/** Horizontal travel must clearly dominate vertical movement. */
export const SIDEBAR_SWIPE_DIRECTION_RATIO = 1.5;

export type SidebarSwipeAction = 'open' | 'close' | null;

/**
 * Classify a touch gesture in physical viewport pixels. Opening the sidebar is
 * a swipe from left to right (dx > 0) and closing it is right to left (dx < 0).
 * Short or mostly-vertical gestures return null so scrolling stays untouched.
 */
export function classifySidebarSwipe(dx: number, dy: number): SidebarSwipeAction {
  const horizontal = Math.abs(dx);
  if (horizontal < SIDEBAR_SWIPE_MIN_DISTANCE) return null;
  if (horizontal <= Math.abs(dy) * SIDEBAR_SWIPE_DIRECTION_RATIO) return null;
  return dx > 0 ? 'open' : 'close';
}
