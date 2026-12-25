/**
 * Shared geometry for the explorer chrome.
 *
 * SidebarHeader and Topbar render the same toggle button at the same viewport
 * coordinates, so the control never moves when the sidebar opens or closes.
 * The 4px upward shift (pt-0.5 instead of py-1.5) is mirrored in both headers;
 * pb-2.5 keeps their total height unchanged.
 */
export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

export const HEADER_OUTER = 'px-4 pb-2.5 pt-0.5';
export const HEADER_ROW = 'flex h-9 items-center gap-1.5';
