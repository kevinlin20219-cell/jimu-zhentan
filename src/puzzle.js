// 出题逻辑：不依赖画面，可以单独测试。
// 坐标：x、z ∈ {-1,0,1}，y ∈ {0,1,2}，每块积木 {x,y,z,c}，c 是颜色编号。
// 第五章用大底板：4×4 格、最高四层，x、z ∈ {-1.5,-0.5,0.5,1.5}，积木按 scale 缩小，占的地方和小底板差不多。

export const COLORS = [
  { name: '红色', hex: '#e2242c', icon: 'heart' },
  { name: '黄色', hex: '#ffd916', icon: 'star' },
  { name: '蓝色', hex: '#1f7ae0', icon: 'drop' },
  { name: '绿色', hex: '#2fae4e', icon: 'leaf' },
  { name: '紫色', hex: '#8a4fd3', icon: 'moon' },
  { name: '橙色', hex: '#ff6d10', icon: 'sun' },
  { name: '白色', hex: '#f6f3ea', icon: 'cloud' },
  { name: '粉色', hex: '#ff86b8', icon: 'flower' },
];

// 画面里的相机固定不动，转的是圆台。出题时用同一个相机位置判断“看不看得见”。
export const CAMERA = [0, 10.4, 13];
export const HOME_YAW = (-35 * Math.PI) / 180;

const SMALL = { size: 3, reach: 1, layers: 3, scale: 1 }, BIG = { size: 4, reach: 1.5, layers: 4, scale: 0.775 };
export const boardOf = (cubes) => (cubes.length && cubes[0].x % 1 ? BIG : SMALL); // 坐标带半格的就是大底板

const deg = (d) => (d * Math.PI) / 180;

// lampBoth：两盏灯同时亮；lampTurns：关灯后圆台再转多少度（空表示不转）
// lamp：两个案子各藏几颗宝石、要不要给光点配对、至少几个假目标
// look：每一关看题的秒数，时间到了题目就藏起来
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const ANY_TURN = [75, 105, 130, 160, 200, 230, 255, 285];
export const TIERS = {
  chick: {
    name: '小鸡', who: '孩子从这里开始', blocks: [5, 6], colors: 8, distinct: true,
    spots: [0, 2, 4, 6], photo: [[2, 4, 6], [4, 6]],
    lampBoth: true, lampTurns: [], lamp: [{ gems: 2, pairing: false, decoys: 0 }, { gems: 2, pairing: true, decoys: 0 }], turns: [90, -90], marker: true,
    changes: [['add'], ['move']], changesHard: [['move'], ['move']], seen: 0.25,
    look: { photo: 20, lamp: 20, change: 15 },
  },
  fox: {
    name: '狐狸', who: '熟练了来挑战', blocks: [7, 9], colors: 4, distinct: false,
    spots: ALL, photo: [[2, 3, 4, 6, 7], [3, 4, 5, 6]],
    lampBoth: false, lampTurns: [90, -90], lamp: [{ gems: 2, pairing: true, decoys: 0 }, { gems: 2, pairing: true, decoys: 1 }], turns: [90, -90, 180], marker: true,
    changes: [['move'], ['move', 'recolor']], changesHard: [['move', 'recolor'], ['move', 'move']], seen: 0.18,
    look: { photo: 15, lamp: 22, change: 12 },
  },
  owl: {
    name: '猫头鹰', who: '给爸爸妈妈', blocks: [9, 11], colors: 3, distinct: false,
    spots: ALL, photo: [[3, 4, 5, 6, 7], [3, 4, 5, 6]],
    lampBoth: false, lampTurns: [90, -90], lamp: [{ gems: 3, pairing: true, decoys: 0 }, { gems: 3, pairing: true, decoys: 1 }], turns: ANY_TURN, marker: false,
    changes: [['move', 'recolor'], ['move', 'move']], changesHard: [['move', 'move'], ['move', 'move', 'recolor']], seen: 0.14,
    look: { photo: 12, lamp: 25, change: 10 },
  },
  dragon: {
    name: '神龙', who: '最强大脑', blocks: [10, 12], colors: 2, distinct: false,
    spots: ALL, photo: [[3, 4, 5, 6, 7], [3, 4, 5, 6]],
    lampBoth: false, lampTurns: [90, -90, 180], lamp: [{ gems: 3, pairing: true, decoys: 1 }, { gems: 3, pairing: true, decoys: 1 }], turns: ANY_TURN, marker: false,
    changes: [['move', 'move'], ['move', 'move', 'recolor']], changesHard: [['move', 'move', 'recolor'], ['move', 'move', 'move']], seen: 0.1,
    look: { photo: 10, lamp: 22, change: 8 }, tight: true,
  },
  king: { // 第一关 13 块，每关多一块，到 20 块为止
    name: '怪兽王', who: '超级难', blocks: [13, 20], colors: 2, distinct: false, big: true, climb: true,
    spots: ALL, photo: [[3, 4, 5, 6, 7], [3, 4, 5, 6]],
    lampBoth: false, lampTurns: [90, -90, 180], lamp: [{ gems: 3, pairing: true, decoys: 1 }, { gems: 4, pairing: true, decoys: 1 }], turns: ANY_TURN, marker: false,
    changes: [['move', 'move', 'recolor'], ['move', 'move', 'move']], changesHard: [['move', 'move', 'move'], ['move', 'move', 'move', 'recolor']], seen: 0.1,
    look: { photo: 12, lamp: 28, change: 15 }, tight: true,
  },
};

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffle = (rng, list) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const key = (p) => `${p.x},${p.y},${p.z}`;
const toMap = (cubes) => new Map(cubes.map((q) => [key(q), q]));
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];

// ---------- 看得见多少 ----------

export function localCamera(yaw, scale = 1) { // 以积木的边长为单位
  const [X, Y, Z] = CAMERA.map((v) => v / scale);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [X * c - Z * s, Y, X * s + Z * c];
}

function blocked(p, cam, q) {
  let t0 = 0, t1 = 1;
  const lo = [q.x - 0.5, q.y, q.z - 0.5];
  for (let i = 0; i < 3; i++) {
    const d = cam[i] - p[i];
    if (Math.abs(d) < 1e-9) {
      if (p[i] <= lo[i] || p[i] >= lo[i] + 1) return false;
      continue;
    }
    let a = (lo[i] - p[i]) / d, b = (lo[i] + 1 - p[i]) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 >= t1) return false;
  }
  return true;
}

// 返回 0～1：这块积木朝向相机的面积里，没被别的积木挡住的比例。
export function visibility(cube, cubes, yaw) {
  const cam = localCamera(yaw, boardOf([cube]).scale);
  const others = cubes.filter((q) => q.x !== cube.x || q.y !== cube.y || q.z !== cube.z);
  const center = [cube.x, cube.y + 0.5, cube.z];
  const N = 5;
  let total = 0, seen = 0;
  for (const n of SIDES) {
    const fc = center.map((v, i) => v + n[i] * 0.5);
    const to = fc.map((v, i) => cam[i] - v);
    const w = (to[0] * n[0] + to[1] * n[1] + to[2] * n[2]) / Math.hypot(...to);
    if (w <= 0) continue;
    const axes = [0, 1, 2].filter((i) => n[i] === 0);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const p = fc.map((v, i) => v + n[i] * 1e-4);
      p[axes[0]] += (a + 0.5) / N - 0.5;
      p[axes[1]] += (b + 0.5) / N - 0.5;
      total += w;
      if (!others.some((q) => blocked(p, cam, q))) seen += w;
    }
  }
  return total ? seen / total : 0;
}

// ---------- 搭积木 ----------

function openSpots(cubes) {
  const has = toMap(cubes), out = new Map(), { reach, layers } = boardOf(cubes);
  for (const q of cubes) for (const [dx, dy, dz] of SIDES) {
    const p = { x: q.x + dx, y: q.y + dy, z: q.z + dz };
    if (Math.abs(p.x) > reach || Math.abs(p.z) > reach || p.y < 0 || p.y >= layers) continue;
    if (has.has(key(p))) continue;
    if (p.y > 0 && !has.has(key({ ...p, y: p.y - 1 }))) continue; // 不能悬空
    out.set(key(p), p);
  }
  return [...out.values()];
}

export function isStable(cubes) {
  const has = toMap(cubes);
  return cubes.every((q) => q.y === 0 || has.has(key({ ...q, y: q.y - 1 })));
}

export function isConnected(cubes) {
  const has = toMap(cubes), todo = [cubes[0]], done = new Set([key(cubes[0])]);
  while (todo.length) {
    const q = todo.pop();
    for (const [dx, dy, dz] of SIDES) {
      const k = key({ x: q.x + dx, y: q.y + dy, z: q.z + dz });
      if (has.has(k) && !done.has(k)) { done.add(k); todo.push(has.get(k)); }
    }
  }
  return done.size === cubes.length;
}

function build(rng, count, tier) {
  const mid = tier.big ? 0.5 : 0;
  let cubes = [{ x: -mid, y: 0, z: -mid }];
  while (cubes.length < count) {
    const open = shuffle(rng, openSpots(cubes).flatMap((p) => (p.y ? [p, p] : [p])));
    // 积木多的时候随手乱搭几乎总有被挡住的，所以边搭边看，会挡住别人的位置就不放
    const p = tier.tight ? open.find((o) => { const next = [...cubes, o]; return next.every((q) => visibility(q, next, HOME_YAW) >= tier.seen); }) : open[0];
    if (!p) return null;
    cubes.push(p);
  }
  const palette = COLORS.map((_, i) => i).sort(() => rng() - 0.5).slice(0, tier.colors);
  cubes = cubes.map((q, i) => ({ ...q, c: tier.distinct ? palette[i % palette.length] : pick(rng, palette) }));
  return { cubes, palette };
}

// ---------- 第一关：怪兽的照片 ----------

// 从 0(+z) 2(+x) 4(-z) 6(-x) 四面正看过去，每一格最前面的颜色。
export function sideView(cubes, spot) {
  const grid = {};
  for (const q of cubes) {
    const [u, depth] = spot === 0 ? [q.x, q.z] : spot === 4 ? [-q.x, -q.z] : spot === 2 ? [-q.z, q.x] : [q.z, -q.x];
    const k = `${u},${q.y}`;
    if (!grid[k] || depth > grid[k].depth) grid[k] = { depth, c: q.c };
  }
  return grid;
}

export function viewDifference(a, b) {
  let n = 0;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k]?.c !== b[k]?.c) n++;
  return n;
}

export function photosAreDistinct(cubes) {
  const v = [0, 2, 4, 6].map((s) => sideView(cubes, s));
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (viewDifference(v[i], v[j]) < 2) return false;
  return true;
}

// ---------- 第二关：透视灯 ----------

// back：灯沿 z 照，墙上看到 (x,y)；side：灯沿 x 照，墙上看到 (z,y)。
export const onWall = (q, wall) => (wall === 'back' ? `${q.x},${q.y}` : `${q.z},${q.y}`);
const lightsOf = (list, wall) => new Set(list.map((q) => onWall(q, wall)));

// 两面墙的光点都照得到的积木。里面可能有假目标：照得到，却没有宝石
export function lampSuspects(cubes, gems) {
  const back = lightsOf(gems, 'back'), side = lightsOf(gems, 'side');
  return cubes.filter((q) => back.has(onWall(q, 'back')) && side.has(onWall(q, 'side')));
}

function combos(list, n) {
  if (n === 0) return [[]];
  return list.flatMap((q, i) => combos(list.slice(i + 1), n - 1).map((rest) => [q, ...rest]));
}

// 已知有几颗宝石，能照出同样光点的藏法一共有几种
export function lampSolutions(cubes, gems) {
  const back = lightsOf(gems, 'back').size, side = lightsOf(gems, 'side').size;
  return combos(lampSuspects(cubes, gems), gems.length)
    .filter((c) => lightsOf(c, 'back').size === back && lightsOf(c, 'side').size === side).length;
}

// 同一层、左右和前后都错开的两颗：两面墙各有两个光点，必须自己配对
export const needsPairing = (gems) => gems.some((a, i) => gems.slice(i + 1).some((b) => a.y === b.y && a.x !== b.x && a.z !== b.z));

// allowed：可以藏宝石的积木（答题时看得见的那些）
function chooseGems(rng, cubes, allowed, { gems: n, pairing, decoys }) {
  const all = combos(allowed, n);
  for (let i = 0; i < 80 && all.length; i++) {
    const [g] = all.splice(Math.floor(rng() * all.length), 1);
    if (new Set(g.map((q) => `${q.x},${q.z}`)).size < n) continue; // 叠在同一列太好猜
    if (pairing && !needsPairing(g)) continue;
    if (lampSuspects(cubes, g).length - n < decoys) continue;
    if (lampSolutions(cubes, g) === 1) return g;
  }
  return null;
}

// ---------- 第三关：谁动了积木 ----------

const quarter = (q, r) => { let { x, z } = q; for (let i = 0; i < r; i++) [x, z] = [z, -x]; return { ...q, x, z }; };

// 两堆积木有几个格子不一样
export function difference(a, b) {
  const A = toMap(a), B = toMap(b);
  let n = 0;
  for (const k of new Set([...A.keys(), ...B.keys()])) if (A.get(k)?.c !== B.get(k)?.c) n++;
  return n;
}

// 答案：变化之后，位置是新的或颜色变了的积木
export function changedKeys(before, after) {
  const A = toMap(before);
  return after.filter((q) => A.get(key(q))?.c !== q.c).map(key);
}

export const recolorNote = (q, c) => ({ type: 'recolor', from: { ...q }, to: { ...q, c }, text: `${COLORS[q.c].name}积木变成了${COLORS[c].name}` });
export const moveNote = (q, to) => ({ type: 'move', from: { ...q }, to, text: `${COLORS[q.c].name}积木搬了家` });

function applyChange(rng, cubes, type, palette, used) {
  const free = cubes.filter((q) => !used.has(key(q)));
  if (type === 'recolorNew' || type === 'recolor') {
    const q = pick(rng, free);
    const inUse = new Set(cubes.map((k) => k.c));
    const options = type === 'recolorNew'
      ? COLORS.map((_, i) => i).filter((c) => !inUse.has(c))
      : palette.filter((c) => c !== q.c);
    if (!options.length) return null;
    const c = pick(rng, options);
    used.add(key(q));
    return {
      cubes: cubes.map((k) => (k === q ? { ...k, c } : k)),
      note: recolorNote(q, c),
    };
  }
  if (type === 'add') {
    const p = pick(rng, openSpots(cubes));
    const to = { ...p, c: pick(rng, cubes).c }; // 用已有的颜色，光认颜色找不出来
    used.add(key(to));
    return { cubes: [...cubes, to], note: { type, to, text: `多了一块${COLORS[to.c].name}积木` } };
  }
  const has = toMap(cubes);
  const tops = free.filter((q) => !has.has(key({ ...q, y: q.y + 1 })));
  if (!tops.length) return null;
  const q = pick(rng, tops);
  const rest = cubes.filter((k) => k !== q);
  const spots = openSpots(rest).filter((p) => key(p) !== key(q) && !used.has(key(p)));
  if (!spots.length) return null;
  const to = { ...pick(rng, spots), c: q.c };
  used.add(key(q)); used.add(key(to));
  return { cubes: [...rest, to], note: moveNote(q, to) };
}

// 这样捣蛋公不公平？公平返回 null，不公平返回原因。自动出题和“我来出题”共用
export function changeProblem(before, cubes, notes, yaw) {
  if (!isStable(cubes) || !isConnected(cubes)) return '这样积木会散开，要让它们都挨在一起。';
  const answers = changedKeys(before, cubes);
  if (answers.length !== notes.length) return '这样看起来和原来一样，换个动法吧。';

  // 圆台转过以后，不能有另一种“转法”让变化显得同样少或更少
  const cost = difference(before, cubes);
  for (let r = 1; r < 4; r++) if (difference(before.map((q) => quarter(q, r)), cubes) <= cost) return '这样会有两种答案，换个动法吧。';

  const after = toMap(cubes), prev = toMap(before);
  for (const k of answers) {
    const q = after.get(k);
    if (visibility(q, cubes, yaw) < 0.35) return '动过的积木会被挡住，侦探看不见，换个地方吧。';
    if (!prev.has(k) && visibility(q, [...before, q], HOME_YAW) < 0.35) return '那个位置本来就被挡着，侦探没法知道，换个地方吧。';
  }
  if (notes.some((n) => n.from && visibility(n.from, before, HOME_YAW) < 0.3)) return '这块积木本来就被挡着，换一块动吧。';
  return null;
}

function makeChange(rng, before, palette, types, tier, yaw) {
  let cubes = before;
  const notes = [], used = new Set();
  for (const type of types) {
    const r = applyChange(rng, cubes, type, palette, used);
    if (!r) return null;
    cubes = r.cubes; notes.push(r.note);
  }
  if (changeProblem(before, cubes, notes, yaw)) return null;
  return { cubes, notes, answers: changedKeys(before, cubes), yaw };
}

// ---------- 我来出题：检查孩子自己出的题 ----------

export const heightAt = (cubes, x, z) => cubes.filter((q) => q.x === x && q.z === z).length;
export const isTop = (cubes, q) => q.y === heightAt(cubes, q.x, q.z) - 1;
export const landings = (cubes, q) => {
  const rest = cubes.filter((k) => key(k) !== key(q));
  return openSpots(rest).filter((p) => key(p) !== key(q) && isConnected([...rest, p]));
};

// 返回 null 表示可以；否则 { text, blocks }，blocks 是有问题的积木
export function buildProblem(cubes) {
  if (cubes.length < 4) return { text: '再多搭几块，至少要 4 块。' };
  if (!isConnected(cubes)) return { text: '有积木落单了，要让它们都挨在一起。' };
  if (!cubes.some((q) => q.y > 0)) return { text: '再搭高一点，至少要两层。' };
  const hidden = cubes.filter((q) => visibility(q, cubes, HOME_YAW) < 0.12);
  if (hidden.length) return { text: '从正面看，有积木被完全挡住了。看看白框里的那块。', blocks: hidden };
  if (!photosAreDistinct(cubes)) return { text: '有两面看起来太像，侦探会分不清。换个颜色或挪一块试试。' };
  return null;
}

// 可以时返回 { yaw }，不可以时返回 { text }
// 藏在 q 里的宝石会在两面墙上各亮一个光点。光点不能被积木挡住，不然怎么看都看不全
const SPOT_WALL = 3.7, SPOT_R = 0.26, spotOk = 0.7;
export function spotVisibility(q, cubes) {
  const { scale } = boardOf([q]), cam = localCamera(HOME_YAW, scale), wall = SPOT_WALL / scale, N = 5;
  return Math.min(...['back', 'side'].map((kind) => {
    let seen = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const u = ((a + 0.5) / N - 0.5) * 2 * SPOT_R, y = q.y + 0.5 + ((b + 0.5) / N - 0.5) * 2 * SPOT_R;
      const p = kind === 'back' ? [q.x + u, y, -wall] : [-wall, y, q.z + u];
      if (!cubes.some((o) => blocked(p, cam, o))) seen++;
    }
    return seen / (N * N);
  }));
}

export function placeGems(cubes, gems, tier) {
  const ways = lampSolutions(cubes, gems);
  if (ways > 1) return { text: `这样藏有 ${ways} 种答案，侦探会冤枉你！换一块试试。` };
  if (gems.some((q) => spotVisibility(q, cubes) < spotOk)) return { text: '墙上有个光点被积木挡住了，侦探看不见。换一块试试。' };
  if (!tier.lampTurns.length) return { yaw: HOME_YAW };
  for (const t of shuffle(Math.random, tier.lampTurns)) {
    const yaw = HOME_YAW + deg(t);
    if (gems.every((q) => visibility(q, cubes, yaw) >= 0.3)) return { yaw };
  }
  return { text: '圆台一转，有颗宝石就被挡住了。换一块试试。' };
}

export function placeChange(before, after, notes, tier) {
  let text = '';
  for (const t of shuffle(Math.random, tier.turns)) {
    const yaw = HOME_YAW + deg(t);
    text = changeProblem(before, after, notes, yaw);
    if (!text) return { cubes: after, notes, answers: changedKeys(before, after), yaw };
  }
  return { text };
}

// ---------- 一整个案子 ----------

// 小底板放到 12 块，再多就一定有积木被完全挡住；大底板放 13～20 块
export function blockRange(tierId, offset = 0) {
  const { blocks: [lo, hi], climb } = TIERS[tierId];
  const clamp = (n) => (climb ? Math.max(lo, Math.min(hi, n)) : Math.max(4, Math.min(12, n)));
  return [clamp(lo + offset), clamp(hi + offset)];
}
// 第 level 关（从 0 数起）用几块积木：前几章前三关用少的、后面用多的，怪兽王每关多一块
export function blocksAt(tierId, level, offset = 0) {
  const [lo, hi] = blockRange(tierId, offset), [least, most] = TIERS[tierId].blocks;
  return TIERS[tierId].climb ? Math.max(least, Math.min(most, least + level + offset)) : level < 3 ? lo : hi;
}

export function makeCase(tierId, caseIndex, { offset = 0, blocks = null, seed = Math.floor(Math.random() * 2 ** 32) } = {}) {
  const tier = TIERS[tierId], rng = makeRng(seed);
  const [lo, hi] = blockRange(tierId, offset);
  let count = blocks ?? (caseIndex === 0 ? lo : hi);
  const types = (offset > 0 ? tier.changesHard : tier.changes)[caseIndex % 2];
  for (let i = 1; i < 8000; i++) {
    if (i % 1000 === 0 && count > 4) count--; // 这么多块凑不出公平的题，就少放一块
    const pile = build(rng, count, tier);
    if (!pile) continue;
    const { cubes, palette } = pile;
    if (!cubes.some((q) => q.y > 0)) continue; // 至少搭两层，全铺在地上就不立体了
    if (!photosAreDistinct(cubes)) continue;
    if (cubes.some((q) => visibility(q, cubes, HOME_YAW) < tier.seen)) continue;

    // 高档位的透视灯要转台后再答，有宝石的积木转过去也得看得见
    const bright = cubes.filter((q) => spotVisibility(q, cubes) >= spotOk); // 两个光点都看得见的，才能藏宝石
    if (bright.length < tier.lamp[offset > 0 ? 1 : caseIndex % 2].gems) continue;
    let gems = null, lampYaw = HOME_YAW;
    for (const turn of tier.lampTurns.length ? shuffle(rng, tier.lampTurns) : [0]) {
      lampYaw = HOME_YAW + deg(turn);
      const seen = turn ? bright.filter((q) => visibility(q, cubes, lampYaw) >= 0.3) : bright;
      gems = chooseGems(rng, cubes, seen, tier.lamp[offset > 0 ? 1 : caseIndex % 2]);
      if (gems) break;
    }
    if (!gems) continue;

    for (let j = 0; j < 40; j++) {
      const change = makeChange(rng, cubes, palette, types, tier, HOME_YAW + deg(pick(rng, tier.turns)));
      if (change) {
        return { tierId, seed, cubes, spots: tier.spots, spot: pick(rng, tier.photo[caseIndex % 2]), gems: gems.map(key), lampYaw, change };
      }
    }
  }
  throw new Error(`出题失败：${tierId} ${count} 块`);
}
