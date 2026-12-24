// 我来出题：搭积木 → 拍照 → 藏宝石 → 捣蛋。每一步都用自动出题的同一套公平检查
import { TIERS, COLORS, HOME_YAW, makeCase, key, heightAt, isTop, landings, buildProblem, placeGems, placeChange, moveNote, recolorNote } from './puzzle.js';

export const OPPONENTS = {
  child: { tierId: 'chick', gems: [1, 2], moves: 1 },
  adult: { tierId: 'owl', gems: [2, 3], moves: 2 },
};
const MAX = 12;

export async function makeOwnCase(ui, who) {
  const { stage, say, toast, acts, button, segment, ask, on, insets, sfx, markStep, photo } = ui;
  const rule = OPPONENTS[who], tier = TIERS[rule.tierId];
  const small = (text, act) => button(text, act, 'big alt small');
  const wrong = (text) => { sfx.no(); say(text); };
  const row = (...els) => { const d = document.createElement('div'); d.className = 'line'; d.append(...els); return d; };

  function palette(value, change, eraser) {
    const d = document.createElement('div');
    d.className = 'palette';
    const list = COLORS.map((c, i) => [i, c.name, c.hex]);
    if (eraser) list.push(['erase', '拿走', null]);
    for (const [v, name, hex] of list) {
      const b = button(hex ? '' : '拿走', () => { for (const x of d.children) x.setAttribute('aria-pressed', x === b); change(v); }, hex ? 'dot' : 'dot erase');
      if (hex) b.style.background = hex;
      b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', v === value);
      d.append(b);
    }
    return d;
  }

  // ---------- 1 搭积木 ----------
  markStep(-1);
  const fresh = () => makeCase(who === 'child' ? 'chick' : 'fox', 0).cubes.map(({ x, y, z, c }) => ({ x, y, z, c }));
  let cubes = fresh(), color = 0;
  const redraw = (popKey) => { stage.setCubes(cubes); stage.ghosts([]); if (popKey) stage.pop(popKey); };
  acts();
  say('先搭积木。选一个颜色，点格子或积木就能放上去，也可以用手指转着看。');
  await on(stage.setCubes(cubes, { drop: true }));
  stage.free = true;
  await ask((ok) => {
    const done = () => {
      const p = buildProblem(cubes);
      if (!p) return ok();
      stage.turnTo(HOME_YAW, 600); stage.lift = 0; stage.ghosts(p.blocks ?? []); wrong(p.text);
    };
    acts(palette(color, (v) => (color = v), true), row(
      small('换一堆', () => { cubes = fresh(); redraw(); }),
      small('清空', () => { cubes = []; redraw(); }),
      button('搭好了', done)));
    stage.frameTo('close', 600, insets());
    stage.onTap = ({ cube, normal, cell }) => {
      const hit = cube && cubes.find((q) => key(q) === cube);
      if (color === 'erase') {
        if (!hit) return;
        cubes = cubes.filter((q) => q !== hit).map((q) => (q.x === hit.x && q.z === hit.z && q.y > hit.y ? { ...q, y: q.y - 1 } : q)); // 上面的掉下来
        sfx.hop(); return redraw();
      }
      const at = hit ? { x: hit.x + normal[0], z: hit.z + normal[2] } : cell;
      if (!at) return;
      if (Math.abs(at.x) > 1 || Math.abs(at.z) > 1) return toast('这边放不下啦');
      const y = heightAt(cubes, at.x, at.z);
      if (y > 2) return toast('最多搭三层');
      if (cubes.length >= MAX) return toast(`最多放 ${MAX} 块`);
      const q = { x: at.x, y, z: at.z, c: color };
      cubes = [...cubes, q]; sfx.tap(); redraw(key(q)); say(`搭了 ${cubes.length} 块。搭满意了就按“搭好了”。`, false);
    };
  });
  stage.free = false; stage.ghosts([]); acts();
  await on(stage.turnTo(HOME_YAW, 500));

  // ---------- 2 拍照 ----------
  markStep(0);
  photo(stage.snap(tier.spots[0]), 'shut');
  say('你就是小怪兽！点一个脚印，站到那里拍张照片。');
  await on(Promise.all([stage.frameTo('wide', 800, insets()), stage.showPads(tier.spots)]));
  let spot = null;
  await ask((ok) => {
    const yes = button('就用这张', ok); yes.disabled = true; acts(yes);
    stage.onTap = ({ pad }) => {
      if (pad === undefined) return;
      spot = pad; yes.disabled = false;
      stage.markPad(pad); stage.monsterToPad(pad); sfx.hop(); photo(stage.snap(pad), '');
      say('照片拍好了。侦探要猜你站在哪里，越难猜越好！', false);
    };
  });
  acts(); photo(null); stage.markPad(null);
  await on(Promise.all([stage.showPads([]), stage.monsterHide()]));

  // ---------- 3 藏宝石 ----------
  markStep(1);
  const [least, most] = rule.gems;
  const info = { cubes, gems: [], grid: true };
  stage.light(null, info);
  say(`把 ${least} 到 ${most} 颗宝石藏进积木里。点一块就藏进去，再点一下拿出来。看看墙上的光怎么变！`);
  await on(Promise.all([stage.frameTo('lamp', 900, insets()), stage.dusk(true), stage.raise(true)]));
  let gems = [], lampYaw;
  const relight = () => { stage.light('both', { ...info, gems }); stage.ghosts(gems); };
  relight(); sfx.lamp();
  await ask((ok) => {
    const done = () => {
      if (gems.length < least) return wrong(`还不够，至少要藏 ${least} 颗。`);
      const r = placeGems(cubes, gems, tier);
      if (r.text) return wrong(r.text);
      lampYaw = r.yaw; ok();
    };
    acts(button('藏好了', done));
    stage.onTap = ({ cube }) => {
      if (!cube) return;
      const q = cubes.find((k) => key(k) === cube);
      if (gems.includes(q)) gems = gems.filter((g) => g !== q);
      else if (gems.length >= most) return toast(`最多藏 ${most} 颗，先拿出一颗`);
      else gems = [...gems, q];
      sfx.lamp(); stage.hop(cube); relight();
    };
  });
  acts(); stage.ghosts([]);
  await on(Promise.all([stage.raise(false), stage.dusk(false), stage.frameTo('close', 900, insets())]));

  // ---------- 4 捣蛋 ----------
  markStep(2);
  let after = cubes, notes = [], mode = 'move', held = null, change;
  const touched = () => notes.flatMap((n) => [key(n.from), key(n.to)]);
  const show = (popKey) => { held = null; stage.setCubes(after); stage.showTargets([]); stage.ghosts(notes.map((n) => n.to)); if (popKey) stage.pop(popKey); };
  const reset = () => { after = cubes; notes = []; show(); };
  say(rule.moves > 1 ? `轮到你捣蛋了！可以动 1 到 ${rule.moves} 块：挪个位置，或者换个颜色。` : '轮到你捣蛋了！动一块积木：挪个位置，或者换个颜色。');
  await ask((ok) => {
    const done = () => {
      if (!notes.length) return wrong('你还没有捣蛋呢，动一块积木吧。');
      const r = placeChange(cubes, after, notes, tier);
      if (r.text) { wrong(r.text); return reset(); }
      change = r; ok();
    };
    const draw = () => {
      const tools = [row(segment([['move', '挪位置'], ['color', '换颜色']], mode, (v) => { mode = v; show(); draw(); }), small('重来', reset))];
      if (mode === 'color') { if (color === 'erase') color = 0; tools.push(palette(color, (v) => (color = v))); }
      acts(...tools, button('捣蛋完成', done));
      stage.frameTo('close', 400, insets());
    };
    draw();
    stage.onTap = ({ cube, target }) => {
      if (target && held) {
        const [x, y, z] = target.split(',').map(Number), from = held, to = { x, y, z, c: from.c };
        after = [...after.filter((q) => q !== from), to]; notes = [...notes, moveNote(from, to)];
        sfx.hop(); return show(target);
      }
      if (!cube) return;
      const q = after.find((k) => key(k) === cube);
      if (touched().includes(cube)) return toast('这块已经动过了');
      if (notes.length >= rule.moves) return toast(rule.moves > 1 ? `最多动 ${rule.moves} 块` : '只能动一块，点“重来”可以改');
      if (mode === 'color') {
        if (q.c === color) return toast('它本来就是这个颜色');
        after = after.map((k) => (k === q ? { ...q, c: color } : k)); notes = [...notes, recolorNote(q, color)];
        sfx.tap(); return show(cube);
      }
      if (!isTop(after, q)) return toast('上面压着积木，搬不动');
      const free = landings(after, q).filter((p) => !touched().includes(key(p)));
      if (!free.length) return toast('这块一搬，积木就散了');
      held = q; stage.select(cube); stage.showTargets(free); sfx.tap();
      say('再点一个白色的位置，把它放过去。', false);
    };
  });
  acts(); stage.showTargets([]); stage.ghosts([]); stage.select(null);
  stage.setCubes(cubes);
  return { tierId: rule.tierId, cubes, spots: tier.spots, spot, gems: gems.map(key), lampYaw, change };
}
