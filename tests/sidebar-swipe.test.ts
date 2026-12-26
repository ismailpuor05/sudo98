import { classifySidebarSwipe, SIDEBAR_SWIPE_MIN_DISTANCE, SIDEBAR_SWIPE_DIRECTION_RATIO } from '../src/lib/sidebar-swipe.ts';
import assert from 'node:assert/strict';
import test from 'node:test';

test('sidebar swipe requires at least 60px of horizontal travel', () => {
  assert.equal(classifySidebarSwipe(59, 0), null);
  assert.equal(classifySidebarSwipe(-59, 0), null);
  assert.equal(classifySidebarSwipe(SIDEBAR_SWIPE_MIN_DISTANCE, 0), 'open');
  assert.equal(classifySidebarSwipe(-SIDEBAR_SWIPE_MIN_DISTANCE, 0), 'close');
});

test('sidebar swipe ignores vertical and diagonal gestures', () => {
  assert.equal(classifySidebarSwipe(0, 120), null);
  assert.equal(classifySidebarSwipe(90, 90), null);
  assert.equal(
    classifySidebarSwipe(SIDEBAR_SWIPE_MIN_DISTANCE, SIDEBAR_SWIPE_MIN_DISTANCE / SIDEBAR_SWIPE_DIRECTION_RATIO),
    null,
  );
  assert.equal(classifySidebarSwipe(120, 20), 'open');
  assert.equal(classifySidebarSwipe(-120, -20), 'close');
});
