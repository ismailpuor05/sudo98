import {
  classifySidebarSwipe,
  isSidebarSwipeStart,
  shouldCommitSidebarSwipe,
  sidebarSwipeProgress,
  SIDEBAR_SWIPE_COMMIT_RATIO,
  SIDEBAR_SWIPE_DIRECTION_RATIO,
  SIDEBAR_SWIPE_FLICK_VELOCITY,
  SIDEBAR_SWIPE_START_DISTANCE,
} from '../src/lib/sidebar-swipe.ts';
import assert from 'node:assert/strict';
import test from 'node:test';

test('sidebar swipe starts after about 20px of clear horizontal travel', () => {
  assert.equal(isSidebarSwipeStart(SIDEBAR_SWIPE_START_DISTANCE - 1, 0), false);
  assert.equal(isSidebarSwipeStart(-(SIDEBAR_SWIPE_START_DISTANCE - 1), 0), false);
  assert.equal(isSidebarSwipeStart(SIDEBAR_SWIPE_START_DISTANCE, 0), true);
  assert.equal(classifySidebarSwipe(SIDEBAR_SWIPE_START_DISTANCE, 0), 'open');
  assert.equal(classifySidebarSwipe(-SIDEBAR_SWIPE_START_DISTANCE, 0), 'close');
});

test('sidebar swipe ignores vertical and diagonal gestures', () => {
  assert.equal(isSidebarSwipeStart(0, 120), false);
  assert.equal(isSidebarSwipeStart(90, 90), false);
  assert.equal(
    isSidebarSwipeStart(
      SIDEBAR_SWIPE_START_DISTANCE,
      SIDEBAR_SWIPE_START_DISTANCE / SIDEBAR_SWIPE_DIRECTION_RATIO,
    ),
    false,
  );
  assert.equal(classifySidebarSwipe(120, 20), 'open');
  assert.equal(classifySidebarSwipe(-120, -20), 'close');
});

test('sidebar drag progress follows finger travel within 0..1', () => {
  assert.equal(sidebarSwipeProgress(0, 400, false), 0);
  assert.equal(sidebarSwipeProgress(80, 400, false), 0.2);
  assert.equal(sidebarSwipeProgress(600, 400, false), 1);
  assert.equal(sidebarSwipeProgress(-20, 400, true), 0.95);
  assert.equal(sidebarSwipeProgress(-500, 400, true), 0);
  assert.equal(sidebarSwipeProgress(0, 0, true), 1);
});

test('sidebar commits past 35% width or on a quick flick', () => {
  assert.equal(shouldCommitSidebarSwipe(SIDEBAR_SWIPE_COMMIT_RATIO - 0.01, 0, true), false);
  assert.equal(shouldCommitSidebarSwipe(SIDEBAR_SWIPE_COMMIT_RATIO, 0, true), true);
  assert.equal(shouldCommitSidebarSwipe(1 - SIDEBAR_SWIPE_COMMIT_RATIO, 0, false), true);
  assert.equal(shouldCommitSidebarSwipe(1 - SIDEBAR_SWIPE_COMMIT_RATIO + 0.01, 0, false), false);
  assert.equal(shouldCommitSidebarSwipe(0.05, SIDEBAR_SWIPE_FLICK_VELOCITY, true), true);
  assert.equal(shouldCommitSidebarSwipe(0.95, -SIDEBAR_SWIPE_FLICK_VELOCITY, false), true);
  assert.equal(shouldCommitSidebarSwipe(0.9, -SIDEBAR_SWIPE_FLICK_VELOCITY, true), false);
  assert.equal(shouldCommitSidebarSwipe(0.1, SIDEBAR_SWIPE_FLICK_VELOCITY, false), false);
});
