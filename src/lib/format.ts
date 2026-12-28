/** Format a number with Latin digits and thousands separators (used with mono). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

const jalaliDateFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

/**
 * Format an ISO date/timestamp as a Persian (Jalali) date: YYYY-M-D with
 * Latin digits and no zero padding (e.g. 2026-12-28 -> 1405-10-7). Uses UTC
 * so static builds and tests match regardless of the host timezone; returns
 * an empty string for missing or unparseable input. Data, sorting, URL params
 * and JSON-LD keep ISO Gregorian values.
 */
export function formatJalaliDate(value: string | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const parts = jalaliDateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) return '';

  return `${year}-${month}-${day}`;
}
