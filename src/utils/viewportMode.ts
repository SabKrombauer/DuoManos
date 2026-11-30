export type DeviceLayoutMode = 'mobile' | 'tablet' | 'desktop';

export interface ViewportMetrics {
  width: number;
  height: number;
  hoverNoneAndCoarsePointer: boolean;
  maxTouchPoints?: number;
  userAgent?: string;
  platform?: string;
}

export interface ViewportClassification {
  mode: DeviceLayoutMode;
  isLandscape: boolean;
  isTouchDevice: boolean;
  isMobileLandscapeLocked: boolean;
}

export function classifyViewport(metrics: ViewportMetrics): ViewportClassification {
  const width = Math.max(0, Number.isFinite(metrics.width) ? metrics.width : 0);
  const height = Math.max(0, Number.isFinite(metrics.height) ? metrics.height : 0);
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const isLandscape = width > height;

  const ua = metrics.userAgent ?? '';
  const platform = metrics.platform ?? '';
  const maxTouchPoints = metrics.maxTouchPoints ?? 0;

  const isMobileUA =
    /Android.*Mobile|iPhone|iPod|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTabletUA =
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
    (platform === 'MacIntel' && maxTouchPoints > 1);

  const isTouchDevice = metrics.hoverNoneAndCoarsePointer || isMobileUA || isTabletUA;

  // Mobile phones (portrait or rotated landscape):
  // - Touch phone with short side < 550px, OR
  // - Narrow portrait viewport (< 640px wide), OR
  // - Non-touch responsive preview shaped like a phone in landscape (shortSide < 550 && longSide <= 960)
  const isPhoneDimensions = shortSide < 550 && (isTouchDevice || longSide <= 960);

  if (isPhoneDimensions || (width < 640 && !isLandscape)) {
    return {
      mode: 'mobile',
      isLandscape,
      isTouchDevice,
      isMobileLandscapeLocked: isLandscape && shortSide < 550,
    };
  }

  // Desktop: non-touch primary pointer with full desktop width (>= 1280px)
  if (!isTouchDevice && width >= 1280) {
    return {
      mode: 'desktop',
      isLandscape,
      isTouchDevice,
      isMobileLandscapeLocked: false,
    };
  }

  // Tablet (both vertical and horizontal) & compact desktop panes:
  // Keeps identical tablet layout in portrait and landscape.
  return {
    mode: 'tablet',
    isLandscape,
    isTouchDevice,
    isMobileLandscapeLocked: false,
  };
}

export function readBrowserViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      hoverNoneAndCoarsePointer: false,
      maxTouchPoints: 0,
      userAgent: '',
      platform: '',
    };
  }

  const hoverNoneAndCoarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: none) and (pointer: coarse)').matches
      : false;

  return {
    width: window.innerWidth,
    height: window.innerHeight,
    hoverNoneAndCoarsePointer,
    maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    platform: typeof navigator !== 'undefined' ? navigator.platform : '',
  };
}

export function applyViewportClassesToRoot(classification: ViewportClassification): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('is-desktop', classification.mode === 'desktop');
  root.classList.toggle('is-tablet', classification.mode === 'tablet');
  root.classList.toggle('is-mobile', classification.mode === 'mobile');
  root.dataset.layout = classification.mode;
}
