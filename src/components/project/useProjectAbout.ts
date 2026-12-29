import { useCallback, useEffect, useState } from 'preact/hooks';
import { readStoredAboutOpen, saveStoredAboutOpen } from '../../lib/prefs';

export const PROJECT_ABOUT_EVENT = 'sudo98:project-about-open';
export const PROJECT_ABOUT_SHEET_EVENT = 'sudo98:project-about-sheet';

interface AboutEventDetail {
  open: boolean;
}

export interface ProjectAboutState {
  /** Desktop docked panel state (persisted). */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Mobile floating sheet state (not persisted; starts closed). */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
}

/**
 * Shared About-panel state for the header and page islands. Both islands
 * hydrate separately, so changes travel through window CustomEvents while the
 * desktop preference is persisted in localStorage.
 */
export function useProjectAbout(): ProjectAboutState {
  const [open, setOpenState] = useState(true);
  const [sheetOpen, setSheetOpenState] = useState(false);

  useEffect(() => {
    const stored = readStoredAboutOpen();
    if (stored !== null) {
      setOpenState(stored);
      document.documentElement.dataset.projectAbout = stored ? '1' : '0';
    }

    const onAboutChange = (event: Event) => {
      const detail = (event as CustomEvent<AboutEventDetail>).detail;
      if (detail && typeof detail.open === 'boolean') setOpenState(detail.open);
    };
    const onSheetChange = (event: Event) => {
      const detail = (event as CustomEvent<AboutEventDetail>).detail;
      if (detail && typeof detail.open === 'boolean') setSheetOpenState(detail.open);
    };

    window.addEventListener(PROJECT_ABOUT_EVENT, onAboutChange);
    window.addEventListener(PROJECT_ABOUT_SHEET_EVENT, onSheetChange);
    return () => {
      window.removeEventListener(PROJECT_ABOUT_EVENT, onAboutChange);
      window.removeEventListener(PROJECT_ABOUT_SHEET_EVENT, onSheetChange);
    };
  }, []);

  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.projectAbout = next ? '1' : '0';
    }
    saveStoredAboutOpen(next);
    window.dispatchEvent(
      new CustomEvent<AboutEventDetail>(PROJECT_ABOUT_EVENT, { detail: { open: next } }),
    );
  }, []);

  const setSheetOpen = useCallback((next: boolean) => {
    setSheetOpenState(next);
    window.dispatchEvent(
      new CustomEvent<AboutEventDetail>(PROJECT_ABOUT_SHEET_EVENT, {
        detail: { open: next },
      }),
    );
  }, []);

  return { open, setOpen, sheetOpen, setSheetOpen };
}
