/**
 * Shared geometry for the explorer chrome.
 *
 * SidebarHeader, Topbar and the project header use the same 48px-tall wrapper
 * and 36px row, with the row vertically centered inside the wrapper. The
 * sidebar toggle therefore never shifts when the sidebar opens or closes, and
 * header buttons are centered instead of clipped toward the top edge.
 */
export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

export const HEADER_HEIGHT = 'h-12';
export const HEADER_OUTER = `flex ${HEADER_HEIGHT} items-center px-4`;
export const HEADER_ROW = 'flex h-9 w-full min-w-0 items-center gap-1.5';
