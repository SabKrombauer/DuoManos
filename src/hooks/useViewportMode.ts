import { useEffect, useState } from 'react';
import {
  applyViewportClassesToRoot,
  classifyViewport,
  readBrowserViewportMetrics,
  type ViewportClassification,
} from '../utils/viewportMode';

type LockableScreenOrientation = ScreenOrientation & {
  lock?: (orientation: 'portrait' | 'portrait-primary') => Promise<void>;
  unlock?: () => void;
};

export async function tryLockMobilePortrait(requestFullscreenIfNeeded = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    if (
      requestFullscreenIfNeeded &&
      !document.fullscreenElement &&
      typeof document.documentElement.requestFullscreen === 'function'
    ) {
      await document.documentElement.requestFullscreen().catch(() => undefined);
    }

    const orientation = window.screen?.orientation as LockableScreenOrientation | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('portrait-primary');
      return true;
    }
  } catch {
    // Browsers frequently block orientation.lock outside fullscreen or installed PWAs
  }
  return false;
}

export function useViewportMode(): ViewportClassification {
  const [classification, setClassification] = useState<ViewportClassification>(() => {
    const initial = classifyViewport(readBrowserViewportMetrics());
    applyViewportClassesToRoot(initial);
    return initial;
  });

  useEffect(() => {
    const update = () => {
      const next = classifyViewport(readBrowserViewportMetrics());
      applyViewportClassesToRoot(next);
      setClassification((prev) =>
        prev.mode === next.mode &&
        prev.isLandscape === next.isLandscape &&
        prev.isTouchDevice === next.isTouchDevice &&
        prev.isMobileLandscapeLocked === next.isMobileLandscapeLocked
          ? prev
          : next
      );
    };

    update();

    const pointerQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: none) and (pointer: coarse)')
        : null;

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    pointerQuery?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      pointerQuery?.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    if (classification.mode !== 'mobile') {
      try {
        const orientation = window.screen?.orientation as LockableScreenOrientation | undefined;
        orientation?.unlock?.();
      } catch {
        // Ignore when browser does not allow unlocking
      }
      return;
    }

    void tryLockMobilePortrait(false);

    const handleGestureLock = () => {
      void tryLockMobilePortrait(false);
    };

    window.addEventListener('pointerdown', handleGestureLock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGestureLock);
    };
  }, [classification.mode, classification.isLandscape]);

  return classification;
}
