import test from 'node:test';
import assert from 'node:assert/strict';
import { getStarTier } from '../src/lib/stars.ts';

test('getStarTier only gold-fills stars at 1k+ and adds glow at 10k+', () => {
  assert.equal(getStarTier(null), 'default');
  assert.equal(getStarTier(0), 'default');
  assert.equal(getStarTier(999), 'default');
  assert.equal(getStarTier(1000), 'gold');
  assert.equal(getStarTier(9999), 'gold');
  assert.equal(getStarTier(10000), 'gold-glow');
  assert.equal(getStarTier(120000), 'gold-glow');
});
