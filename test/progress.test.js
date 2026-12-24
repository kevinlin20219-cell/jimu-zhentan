import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/progress.js';

test('每章六关、每关一件不重复的玩具，满星正好是最高等级', () => {
  const ids = G.CHAPTERS.flatMap((c) => { assert.equal(G.TOYS[c].length, G.LEVELS); return G.TOYS[c].map(([id]) => id); });
  assert.equal(new Set(ids).size, 30);
  assert.equal(G.RANKS.at(-1)[0], G.CHAPTERS.length * G.LEVELS * 3);
});
test('坏存档、旧存档都能读', () => {
  const empty = { chick: [], fox: [], owl: [], dragon: [], king: [] };
  for (const raw of [undefined, null, 'x', [], {}, { chick: 'abc' }, { chick: null }]) assert.deepEqual(G.tidy(raw), empty);
  assert.deepEqual(G.tidy({ chick: [3, 0, 9, 2], fox: [1, 2, 3, 1, 2, 3, 3], owl: [null, 3] }), { chick: [3, 0], fox: [1, 2, 3, 1, 2, 3], owl: [], dragon: [], king: [] });
});
test('五章都能直接开始，章内按顺序解锁，至少两颗星才过关', () => {
  const p = G.tidy();
  for (const c of G.CHAPTERS) { assert.ok(G.isOpen(p, c, 0)); assert.ok(!G.isOpen(p, c, 1)); }
  assert.throws(() => G.record(p, 'fox', 2, 3));
  for (const n of [0, 1]) {
    assert.deepEqual(G.record(p, 'fox', 0, n), { toy: false, gold: false, medal: false, rank: null });
    assert.deepEqual(p.fox, []); assert.ok(!G.isOpen(p, 'fox', 1)); assert.equal(G.allStars(p), 0);
  }
  assert.deepEqual(G.record(p, 'fox', 0, 2), { toy: true, gold: false, medal: false, rank: null });
  assert.ok(G.isOpen(p, 'fox', 1));
});
test('重玩不会变差；金底座、奖章、升级都只发一次', () => {
  const p = G.tidy();
  G.record(p, 'chick', 0, 2);
  assert.deepEqual(G.record(p, 'chick', 0, 1), { toy: false, gold: false, medal: false, rank: null });
  assert.deepEqual(p.chick, [2]);
  assert.equal(G.record(p, 'chick', 0, 3).gold, true);
  assert.equal(G.record(p, 'chick', 0, 3).gold, false);
  assert.equal(G.record(p, 'chick', 1, 3).rank, '小侦探');
  for (let i = 2; i < 5; i++) assert.equal(G.record(p, 'chick', i, 2).medal, false);
  assert.equal(G.record(p, 'chick', 5, 1).medal, false);
  assert.equal(G.record(p, 'chick', 5, 2).medal, true);
  assert.equal(G.record(p, 'chick', 5, 3).medal, false);
  assert.ok(!G.isOpen(p, 'chick', 6));
});
test('六关以后一直有下一关，只涨关数，不加星', () => {
  const p = G.tidy({ fox: [1, 1, 1, 1, 1] }), more = G.tidyMore();
  assert.equal(G.currentLevel(p, more, 'fox'), 5);
  assert.throws(() => G.recordMore(p, more, 'fox', 6)); // 第 6 关还没过
  G.record(p, 'fox', 5, 2);
  const stars = G.allStars(p);
  assert.throws(() => G.recordMore(p, more, 'fox', 7)); // 不能跳关
  for (let i = 6; i < 40; i++) { assert.equal(G.currentLevel(p, more, 'fox'), i); assert.equal(G.caseOf(i), 1); G.recordMore(p, more, 'fox', i); }
  G.recordMore(p, more, 'fox', 8); // 重玩前面的，不会倒退
  assert.equal(G.currentLevel(p, more, 'fox'), 40);
  assert.equal(G.allStars(p), stars);
  assert.deepEqual(G.tidyMore({ chick: -1, fox: 2.5, owl: 'x', dragon: 3 }), { chick: 0, fox: 0, owl: 0, dragon: 3, king: 0 });
});
test('等级进度', () => {
  assert.deepEqual(G.rankOf(0), { name: '见习侦探', from: 0, next: '小侦探', to: 6 });
  assert.equal(G.rankOf(17).name, '小侦探');
  assert.equal(G.rankOf(72).name, '最强大脑');
  assert.equal(G.rankOf(90).next, null);
});
