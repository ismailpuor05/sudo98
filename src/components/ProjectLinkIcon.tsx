import {
  BookOpen,
  Globe,
  HeartHandshake,
  Send,
  Store,
} from 'lucide-preact';
import {
  siChromewebstore,
  siFdroid,
  siFirefoxbrowser,
  siFlathub,
  siGoogleplay,
  type SimpleIcon,
} from 'simple-icons';
import type { LinkType } from '../lib/types';

interface Props {
  type: LinkType;
  size?: number;
  class?: string;
}

const lucideIcons: Partial<Record<LinkType, typeof Globe>> = {
  website: Globe,
  docs: BookOpen,
  telegram: Send,
  donate: HeartHandshake,
  microsoft_store: Store,
  cafebazaar: Store,
  myket: Store,
};

// Only the brand icons needed for store links are imported from simple-icons
// (never redraw logos by hand). Icons absent from the package use lucide.
const brandIcons: Partial<Record<LinkType, SimpleIcon>> = {
  google_play: siGoogleplay,
  fdroid: siFdroid,
  flathub: siFlathub,
  firefox_addon: siFirefoxbrowser,
  chrome_extension: siChromewebstore,
};

export default function ProjectLinkIcon({
  type,
  size = 15,
  class: className,
}: Props) {
  const brand = brandIcons[type];
  if (brand) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
        class={['shrink-0', className].filter(Boolean).join(' ')}
      >
        <path d={brand.path} />
      </svg>
    );
  }

  const Icon = lucideIcons[type] ?? Globe;
  return (
    <Icon
      size={size}
      strokeWidth={1.75}
      class={['shrink-0', className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  );
}
