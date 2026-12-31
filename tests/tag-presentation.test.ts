import test from 'node:test';
import assert from 'node:assert/strict';
import { tagDisplayLabel, tagVisualKey } from '../src/lib/tag-presentation.ts';

test('shared tag presentation matches directory labels and icons', () => {
  assert.equal(tagDisplayLabel('platform', 'linux', 'لینوکس'), 'لینوکس');
  assert.equal(tagVisualKey('platform', 'linux'), 'badge:linux');

  assert.equal(tagDisplayLabel('tags', 'obsidian', 'Obsidian'), 'Obsidian');
  assert.equal(tagVisualKey('tags', 'obsidian'), 'badge:obsidian');

  assert.equal(tagDisplayLabel('tags', 'gui', 'رابط گرافیکی'), 'برنامه‌های گرافیکی');
  assert.equal(tagVisualKey('tags', 'gui'), 'lucide:app-window');
  assert.equal(tagVisualKey('tags', 'cli'), 'badge:terminal');

  assert.equal(tagVisualKey('category', 'dev-tools'), 'lucide:code');
  assert.equal(tagVisualKey('category', 'terminal'), 'badge:terminal');
  assert.equal(tagVisualKey('category', 'libraries'), 'badge:library');
  assert.equal(tagVisualKey('category', 'network-security'), 'lucide:shield-check');
  assert.equal(tagVisualKey('language', 'TypeScript'), 'lucide:code');
  assert.equal(tagVisualKey('developer', 'IamFILINT'), 'lucide:user');
  assert.equal(tagVisualKey('package-managers', 'npm'), 'lucide:package');
  assert.equal(tagVisualKey('license', 'MIT'), 'lucide:scale');
  assert.equal(tagVisualKey('unknown', 'anything'), 'lucide:tag');
});

test('old saved pin targets resolve to the same directory identity', () => {
  const pins = [
    { groupId: 'platform', nodeId: 'linux' },
    { groupId: 'tags', nodeId: 'obsidian' },
    { groupId: 'tags', nodeId: 'gui' },
  ];

  assert.deepEqual(
    pins.map((pin) => [
      tagDisplayLabel(pin.groupId, pin.nodeId, pin.nodeId),
      tagVisualKey(pin.groupId, pin.nodeId),
    ]),
    [
      ['linux', 'badge:linux'],
      ['Obsidian', 'badge:obsidian'],
      ['برنامه‌های گرافیکی', 'lucide:app-window'],
    ],
  );
});
