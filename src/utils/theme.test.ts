import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextToggledTheme,
  resolveTheme,
  sanitizeThemeMode,
} from './theme';

test('sanitizeThemeMode accepts valid modes and falls back to light', () => {
  assert.equal(sanitizeThemeMode('dark'), 'dark');
  assert.equal(sanitizeThemeMode('light'), 'light');
  assert.equal(sanitizeThemeMode('system'), 'system');
  assert.equal(sanitizeThemeMode('auto'), 'light');
  assert.equal(sanitizeThemeMode(null), 'light');
});

test('resolveTheme resolves explicit and system theme preferences', () => {
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});

test('getNextToggledTheme flips active theme cleanly', () => {
  assert.equal(getNextToggledTheme('light'), 'dark');
  assert.equal(getNextToggledTheme('dark'), 'light');
});
