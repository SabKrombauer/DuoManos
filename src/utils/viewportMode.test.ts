import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyViewport } from './viewportMode';

test('classifyViewport detects mobile portrait and locks mobile landscape', () => {
  const portrait = classifyViewport({
    width: 390,
    height: 844,
    hoverNoneAndCoarsePointer: true,
    maxTouchPoints: 5,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
  });
  assert.equal(portrait.mode, 'mobile');
  assert.equal(portrait.isMobileLandscapeLocked, false);

  const landscape = classifyViewport({
    width: 844,
    height: 390,
    hoverNoneAndCoarsePointer: true,
    maxTouchPoints: 5,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
  });
  assert.equal(landscape.mode, 'mobile');
  assert.equal(landscape.isMobileLandscapeLocked, true);
});

test('classifyViewport keeps tablet identical in portrait and landscape', () => {
  const ipadPortrait = classifyViewport({
    width: 820,
    height: 1180,
    hoverNoneAndCoarsePointer: true,
    maxTouchPoints: 5,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)',
  });
  const ipadLandscape = classifyViewport({
    width: 1180,
    height: 820,
    hoverNoneAndCoarsePointer: true,
    maxTouchPoints: 5,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)',
  });
  const ipadProLandscape = classifyViewport({
    width: 1366,
    height: 1024,
    hoverNoneAndCoarsePointer: true,
    maxTouchPoints: 5,
    platform: 'MacIntel',
  });

  assert.equal(ipadPortrait.mode, 'tablet');
  assert.equal(ipadLandscape.mode, 'tablet');
  assert.equal(ipadProLandscape.mode, 'tablet');
  assert.equal(ipadPortrait.isMobileLandscapeLocked, false);
  assert.equal(ipadLandscape.isMobileLandscapeLocked, false);
  assert.equal(ipadProLandscape.isMobileLandscapeLocked, false);
});

test('classifyViewport keeps non-touch 1024-1279 responsive tablet landscape in tablet mode and >=1280 non-touch in desktop mode', () => {
  const responsiveTabletLandscape = classifyViewport({
    width: 1024,
    height: 768,
    hoverNoneAndCoarsePointer: false,
    maxTouchPoints: 0,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  });
  assert.equal(responsiveTabletLandscape.mode, 'tablet');
  assert.equal(responsiveTabletLandscape.isMobileLandscapeLocked, false);

  const desktopScreen = classifyViewport({
    width: 1440,
    height: 900,
    hoverNoneAndCoarsePointer: false,
    maxTouchPoints: 0,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  });
  assert.equal(desktopScreen.mode, 'desktop');
  assert.equal(desktopScreen.isMobileLandscapeLocked, false);

  const touchscreenLaptop = classifyViewport({
    width: 1366,
    height: 768,
    hoverNoneAndCoarsePointer: false,
    maxTouchPoints: 10,
    platform: 'Win32',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  });
  assert.equal(touchscreenLaptop.mode, 'desktop');
});
