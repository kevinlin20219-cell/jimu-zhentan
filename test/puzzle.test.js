import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/puzzle.js';

test('透视灯：假目标能排除，真有两种藏法时会被发现', () => {
  const at = (x, z) => ({ x, y: 0, z, c: 0 });
  const [a, b, c, d] = [at(0, 0), at(1, 1), at(0, 1), at(1, 0)];
  assert.equal(P.lampSolutions([a, b], [a, b]), 1);
  assert.equal(P.lampSuspects([a, b, c], [a, b]).length, 3); // c 是假目标
  assert.equal(P.lampSolutions([a, b, c], [a, b]), 1);
  assert.equal(P.lampSolutions([a, b, c, d], [a, b]), 2);    // 对角互换，分不出来
});

test('可见度：独立方块全可见，被压住的方块变少', () => {
  const a = { x: 0, y: 0, z: 0, c: 0 };
  assert.equal(P.visibility(a, [a], P.HOME_YAW), 1);
  assert.ok(P.visibility(a, [a, { x: 0, y: 1, z: 0, c: 1 }], P.HOME_YAW) < 1);
  // 相机在 +x +z 上方，前面挡两块高的，后面的应该看不全
  const wall = [0, 1, 2].flatMap((y) => [{ x: 1, y, z: 1, c: 1 }, { x: 0, y, z: 1, c: 1 }, { x: 1, y, z: 0, c: 1 }]);
  assert.ok(P.visibility(a, [a, ...wall], P.HOME_YAW) < 0.1);
});
