import { Star } from 'lucide-preact';
import { getStarTier } from '../lib/stars';

interface Props {
  stars: number | null | undefined;
  size?: number;
}

/**
 * Shared star glyph: 1k+ stars are filled gold; 10k+ add a quiet static glow.
 * No animation so the metric stays calm inside cards and the About panel.
 */
export default function StarIcon({ stars, size = 14 }: Props) {
  const tier = getStarTier(stars);
  const className =
    tier === 'gold-glow'
      ? 'star-gold-glow'
      : tier === 'gold'
        ? 'star-gold'
        : 'text-accent-text';

  return (
    <Star
      size={size}
      strokeWidth={1.75}
      class={className}
      fill={tier === 'default' ? 'none' : 'currentColor'}
      aria-hidden="true"
    />
  );
}
