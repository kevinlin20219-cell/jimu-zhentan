import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksAt, blockRange } from '../src/puzzle.js';
import { checkTier } from './fairness.js';
checkTier('king', 8);
test('怪兽王从 13 块起每关多一块，最多 20 块；神龙 10～12 块', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, i) => blocksAt('king', i)), [13, 14, 15, 16, 17, 18, 19, 20, 20, 20]);
  assert.equal(blocksAt('king', 0, -2), 13); assert.equal(blocksAt('king', 30, 3), 20);
  assert.deepEqual(blockRange('dragon'), [10, 12]); assert.equal(blocksAt('dragon', 2), 10); assert.equal(blocksAt('dragon', 3), 12);
});
