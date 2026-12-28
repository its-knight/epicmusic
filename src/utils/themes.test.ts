import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_THEME_IDS, getThemeMeta, isValidThemeId, THEME_GROUPS } from './themes.ts';

test('THEME_GROUPS defines all 9 themes across the 3 required groups', () => {
  assert.deepEqual(
    THEME_GROUPS.map((g) => g.id),
    ['glass', 'neon', 'chill']
  );
  assert.equal(ALL_THEME_IDS.length, 9);
  const expected = [
    'liquid-glass',
    'midnight-aurora',
    'frost-white',
    'matrix',
    'cyberpunk',
    'synthwave',
    'crimson-viper',
    'gold-obsidian',
    'lofi-matcha',
  ];
  for (const id of expected) {
    assert.ok(isValidThemeId(id), `Expected theme "${id}" to be valid`);
  }
  assert.equal(isValidThemeId('unknown-theme'), false);
  assert.equal(isValidThemeId(null), false);
});

test('getThemeMeta flags Frost White Glass as light and others as dark', () => {
  assert.equal(getThemeMeta('frost-white').isLight, true);
  assert.equal(getThemeMeta('liquid-glass').isLight, undefined);
  assert.equal(getThemeMeta('crimson-viper').group, 'neon');
  assert.equal(getThemeMeta('lofi-matcha').group, 'chill');
  assert.ok(getThemeMeta('synthwave').swatch.includes('gradient'));
});
