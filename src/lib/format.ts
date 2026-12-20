/** Format a number with Latin digits and thousands separators (used with mono). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
