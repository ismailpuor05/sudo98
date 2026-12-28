/** Visual tiers for GitHub star counts (see the star tokens in global.css). */
export type StarTier = 'default' | 'gold' | 'gold-glow';

export function getStarTier(stars: number | null | undefined): StarTier {
  if (typeof stars !== 'number' || !Number.isFinite(stars)) return 'default';
  if (stars >= 10000) return 'gold-glow';
  if (stars >= 1000) return 'gold';
  return 'default';
}
