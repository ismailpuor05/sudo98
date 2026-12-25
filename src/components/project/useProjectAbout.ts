import { useCallback, useEffect, useState } from 'preact/hooks';
import { readStoredAboutOpen, saveStoredAboutOpen } from '../../lib/prefs';

export const PROJECT_ABOUT_EVENT = 'sudo98:project-about-open';

interface AboutEventDetail {
  open: boolean;
}

/**
 * Shared About-panel open state for the header and page islands. Both islands
 * hydrate separately, so changes travel through a window CustomEvent while the
 * preference is persisted in localStorage.
 */
export function useProjectAbout(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const stored = readStoredAboutOpen();
    if (stored !== null) setOpen(stored);

    const onAboutChange = (event: Event) => {
      const detail = (event as CustomEvent<AboutEventDetail>).detail;
      if (detail && typeof detail.open === 'boolean') setOpen(detail.open);
    };

    window.addEventListener(PROJECT_ABOUT_EVENT, onAboutChange);
    return () => window.removeEventListener(PROJECT_ABOUT_EVENT, onAboutChange);
  }, []);

  const update = useCallback((next: boolean) => {
    setOpen(next);
    saveStoredAboutOpen(next);
    window.dispatchEvent(
      new CustomEvent<AboutEventDetail>(PROJECT_ABOUT_EVENT, { detail: { open: next } }),
    );
  }, []);

  return [open, update];
}
