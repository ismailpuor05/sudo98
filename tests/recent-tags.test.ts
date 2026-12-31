import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRecentTag,
  isRecordableRecentTag,
  parseRecentTags,
} from '../src/lib/recent-tags.ts';

test('addRecentTag records normal tags and skips the whole persian-support group', () => {
  const recorded = addRecentTag([], { groupId: 'platform', nodeId: 'linux' });
  assert.deepEqual(recorded, [{ groupId: 'platform', nodeId: 'linux' }]);

  for (const nodeId of ['full', 'partial', 'none', 'unknown']) {
    const tag = { groupId: 'persian-support', nodeId };
    assert.equal(isRecordableRecentTag(tag), false, nodeId);
    assert.deepEqual(addRecentTag(recorded, tag), recorded, nodeId);
  }

  assert.equal(isRecordableRecentTag({ groupId: 'topics', nodeId: 'persian' }), true);
  assert.equal(isRecordableRecentTag({ groupId: 'developer', nodeId: 'IamFILINT' }), true);
});

test('parseRecentTags drops legacy persian-support entries from storage', () => {
  const raw = JSON.stringify([
    { groupId: 'persian-support', nodeId: 'full' },
    { groupId: 'platform', nodeId: 'linux' },
    { groupId: 'persian-support', nodeId: 'none' },
    { groupId: 'platform', nodeId: 'web' },
  ]);

  assert.deepEqual(parseRecentTags(raw), [
    { groupId: 'platform', nodeId: 'linux' },
    { groupId: 'platform', nodeId: 'web' },
  ]);
});
