// 每一档单独一个测试文件，node --test 会并行跑
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/puzzle.js';

export function checkTier(id, n = 15) {
  test(`${id}：每个案子都公平、答案唯一`, () => {
    const tier = P.TIERS[id];
    let worst = 0, fewer = 0, total = 0;
    const list = tier.climb // 怪兽王按关数测：第 1～10 关，加上点过“太难 / 太简单”的
      ? [-2, 0, 3].flatMap((offset) => Array.from({ length: 10 }, (_, level) => [offset, level < 3 ? 0 : 1, P.blocksAt(id, level, offset)]))
      : [-2, -1, 0, 1, 2, 3].flatMap((offset) => [[offset, 0, P.blocksAt(id, 0, offset)], [offset, 1, P.blocksAt(id, 5, offset)]]);
    for (const [offset, i, want] of list) for (let s = 0; s < n; s++) {
      const t = performance.now();
      const k = P.makeCase(id, i, { offset, blocks: want, seed: s * 7919 + i });
      worst = Math.max(worst, performance.now() - t); total++;
      if (k.cubes.length < want) fewer++;
      assert.ok(k.cubes.length <= want && k.cubes.length >= want - (tier.tight ? 0 : 2), `${offset} ${i} 要 ${want} 块，只有 ${k.cubes.length} 块`);
      for (const cubes of [k.cubes, k.change.cubes]) {
        assert.ok(P.isStable(cubes) && P.isConnected(cubes));
        assert.equal(new Set(cubes.map(P.key)).size, cubes.length);
      }
      for (const q of k.cubes) assert.ok(P.visibility(q, k.cubes, P.HOME_YAW) >= tier.seen);
      assert.ok(k.cubes.some((q) => q.y > 0));
      assert.ok(P.photosAreDistinct(k.cubes) && k.spots.includes(k.spot));

      const gems = k.cubes.filter((q) => k.gems.includes(P.key(q))), want2 = tier.lamp[offset > 0 ? 1 : i];
      assert.equal(gems.length, want2.gems);
      assert.equal(P.lampSolutions(k.cubes, gems), 1);
      assert.ok(P.lampSuspects(k.cubes, gems).length - gems.length >= want2.decoys);
      if (want2.pairing) assert.ok(P.needsPairing(gems));
      for (const q of gems) assert.ok(P.visibility(q, k.cubes, k.lampYaw) >= 0.18);
      for (const q of gems) assert.ok(P.spotVisibility(q, k.cubes) >= 0.7, '光点被挡住了');

      const { answers, cubes, yaw } = k.change;
      assert.equal(answers.length, (offset > 0 ? tier.changesHard : tier.changes)[i].length);
      assert.deepEqual([...answers].sort(), P.changedKeys(k.cubes, cubes).sort());
      for (const key of answers) assert.ok(P.visibility(cubes.find((q) => P.key(q) === key), cubes, yaw) >= 0.35);
      if (tier.distinct) assert.equal(new Set(k.cubes.map((q) => q.c)).size, Math.min(8, k.cubes.length));
    }
    console.log(`${id}：${total} 个案子，最慢 ${worst.toFixed(0)} 毫秒，减过块数 ${fewer} 个`);
  });
}
