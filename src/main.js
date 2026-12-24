import { Stage } from './stage.js';
import { TIERS, HOME_YAW, makeCase, blockRange, blocksAt, lampSuspects, visibility, key } from './puzzle.js';
import { makeOwnCase, OPPONENTS } from './maker.js';
import { ICONS } from './animals.js';
import { makeLetters, canWrite } from './letters.js';
import { makeTent } from './props.js';
import { makeToy, makeMedal } from './toys.js';
import * as G from './progress.js';
import { makeLine } from './intro.js';
import { sfx, speak, hush, setSound, unlock } from './audio.js';

const $ = (id) => document.getElementById(id);
const STEPS = [
  { id: 'photo', name: '怪兽的照片', skill: '空间想象' },
  { id: 'lamp', name: '透视灯', skill: '立体感知' },
  { id: 'change', name: '谁动了积木', skill: '观察和记忆' },
];

// ---------- 存档（只记在这台设备上） ----------
const SAVE = 'brainview.v1';
const PACES = [['slow', '宽松', 1.6], ['normal', '标准', 1], ['fast', '紧张', 0.6], ['off', '不限时', 0]];
const save = { tune: {}, pace: 'normal', muted: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch {}
save.levels = G.tidy(save.levels); save.more = G.tidyMore(save.more);
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch {} };

const stage = new Stage($('view'));
const portrait = () => innerWidth < innerHeight;

// ---------- 中途退出 ----------
const STOP = Symbol('stop');
let run = 0, rejectWait = null, current = null;
const on = async (promise, id = run) => { const r = await promise; if (id !== run) throw STOP; return r; };
function stop() { run++; rejectWait?.(STOP); rejectWait = null; hush(); }

// ---------- 界面小工具 ----------
let toastTimer;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 1900); }
function say(text, voice = true) { $('say').textContent = text; if (voice) speak(text); }
function button(text, act, cls = 'big') { const b = document.createElement('button'); b.textContent = text; b.className = cls; b.onclick = () => { unlock(); sfx.tap(); act(b); }; return b; }
const acts = (...els) => $('acts').replaceChildren(...els);
function segment(options, value, change) {
  const s = document.createElement('div'); s.className = 'seg';
  const set = (v) => { for (const b of s.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
  for (const [v, text] of options) { const b = button(text, () => { set(v); change(v); }, ''); b.dataset.v = v; s.append(b); }
  s.set = set; set(value);
  return s;
}
function screen(name) { $('toast').classList.remove('on'); document.body.dataset.screen = name; $('result').hidden = name !== 'result'; $('card').hidden = name !== 'card' && name !== 'map'; $('card').classList.remove('wide'); }
function markStep(i) { [...$('steps').children].forEach((li, n) => { li.className = n === i ? 'now' : n < i ? 'done' : ''; }); }

// 没被界面挡住的画面区域
function insets() {
  const tall = portrait(), below = (el) => { const b = el.getBoundingClientRect(); return b.height ? innerHeight - b.top : 130; }; // 卡片盖着时量不到，就用大概的高度
  if (stage.lobby.visible) return { t: tall ? 70 : 12, r: 8, b: below($('timebar')) + 34, l: 8 };
  const o = { t: 72, r: 10, b: below($('panel')) + 8, l: 10 };
  if (!$('photo').hidden) {
    const p = $('photo');
    if (tall) o.t = p.offsetTop + p.offsetHeight - 30; else o.l = p.offsetLeft + p.offsetWidth;
  }
  return o;
}

// 等玩家：build(resolve) 里放按钮，调用 resolve 继续
const ask = (build) => on(new Promise((res, rej) => { rejectWait = rej; build(res); }).finally(() => { rejectWait = null; stage.onTap = null; }));
const next = (text) => ask((ok) => acts(button(text, ok)));

// 看题倒计时：时间到或玩家自己按按钮，题目就藏起来
async function look(seconds, text, extra = []) {
  const pace = PACES.find(([id]) => id === save.pace) ?? PACES[1], total = Math.round(seconds * pace[2]);
  let timer;
  try {
    await ask((ok) => {
      const go = button(text, ok);
      if (!total) return acts(...extra, go);
      const ring = document.createElement('div');
      ring.className = 'ring'; ring.setAttribute('role', 'timer');
      let left = total, last = performance.now(), shown = null;
      const draw = () => {
        const n = Math.ceil(left);
        ring.style.setProperty('--p', left / total);
        if (n === shown) return;
        shown = n; ring.dataset.n = n; ring.classList.toggle('hot', n <= 3);
        if (n <= 3 && n > 0) sfx.tick();
      };
      timer = setInterval(() => {
        const now = performance.now(), dt = (now - last) / 1000; last = now;
        if (document.hidden) return; // 切到别的页面时不计时
        left = Math.max(0, left - Math.min(dt, 1)); draw();
        if (!left) { clearInterval(timer); toast('时间到！'); ok(); }
      }, 100);
      draw(); acts(...extra, ring, go);
    });
  } finally { clearInterval(timer); }
}

// 点一块积木，再按确认
const chooseCube = () => ask((ok) => {
  let chosen = null;
  const yes = button('就是它！', () => ok(chosen));
  yes.disabled = true;
  acts(yes);
  stage.onTap = ({ cube }) => { if (!cube) return; chosen = cube; stage.select(cube); yes.disabled = false; sfx.tap(); };
});

// ---------- 每一步的老师开场 ----------
async function opening(i, level = null) {
  const line = makeLine(i), icon = img(pics[['camera', 'bulb', 'tent'][i]]);
  icon.className = 'badge';
  const no = document.createElement('p'); no.className = 'no'; no.textContent = `${level === null ? '' : `第 ${level + 1} 关　`}第${'一二三'[i]}步`;
  stage.blocks.visible = false; // 还没开始计时，先不让看积木
  try {
    await ask((ok) => {
      card(STEPS[i].name, [icon, no, line.el], button('开始', ok), button('再听一遍', () => line.play(), 'big alt'));
      line.play();
    });
  } finally { line.stop(); stage.blocks.visible = true; }
  acts(); screen('game');
}

// ---------- 第一步：怪兽的照片 ----------
async function photoStep(k, tier) {
  stage.duck.visible = false;
  $('shot').replaceChildren(stage.snap(k.spot)); $('photo').hidden = false; $('photo').className = '';
  acts();
  say('小怪兽偷偷拍了这张照片。时间到了照片会盖住，先仔细看！');
  await on(stage.frameTo('wide', 900, insets()));
  await look(tier.look.photo, '我看好了');
  acts(); $('photo').className = 'shut'; sfx.whoosh();
  say('它拍照的时候，站在哪个脚印上？');
  await on(Promise.all([stage.frameTo('wide', 500, insets()), stage.showPads(k.spots)]));
  let spots = [...k.spots], chosen = null;
  for (let tries = 1; ; tries++) {
    chosen = null;
    await ask((ok) => {
      const yes = button('站在这里', () => ok());
      yes.disabled = true; acts(yes);
      stage.onTap = ({ pad }) => {
        if (pad === undefined || !spots.includes(pad)) return;
        chosen = pad; stage.markPad(pad); stage.monsterToPad(pad); sfx.hop(); yes.disabled = false;
      };
    });
    acts();
    const right = chosen === k.spot;
    $('photo').className = ''; // 翻开照片来对比，第二次作答时也不再盖住
    const fly = async (spot, text) => {
      sfx.whoosh(); stage.monster.visible = stage.rig.visible = stage.toys.visible = false; say(text);
      await on(stage.flyToSpot(spot, insets()));
    };
    await fly(chosen, '钻进小怪兽的眼睛里看一看……');
    if (right) { sfx.yes(); stage.burst(); say('一模一样，就是在这里拍的！'); }
    else if (tries === 1) { sfx.no(); say('从这里看不一样。跟照片比一比，差在哪里？'); }
    else { sfx.no(); say('这里也不对。带你去小怪兽站的地方。'); await on(stage.wait(1500)); await fly(k.spot, '它站在这里。看，和照片一样。'); }
    await next(right || tries > 1 ? '去找宝石' : '再找一次');
    stage.rig.visible = stage.toys.visible = true;
    if (right || tries > 1) {
      stage.markPad(null); $('photo').hidden = true;
      await on(stage.showPads([]));
      return right ? tries : 3;
    }
    spots = spots.filter((s) => s !== chosen);
    say('再找找看，它站在哪个脚印上？');
    await on(Promise.all([stage.frameTo('wide', 1000, insets()), stage.showPads(spots)]));
  }
}

// ---------- 第二步：透视灯 ----------
async function lampStep(k, tier) {
  const gems = k.cubes.filter((q) => k.gems.includes(key(q))), n = gems.length;
  const info = { cubes: k.cubes, gems, grid: k.tierId === 'chick' || k.tierId === 'fox' };
  const spin = tier.lampTurns.length > 0;
  acts();
  stage.light(null, info);
  say(`小怪兽把 ${n} 颗宝石藏进了 ${n} 块积木。透视灯会把宝石的光照到墙上，时间到就关灯！`);
  await on(Promise.all([stage.frameTo('lamp', 900, insets()), stage.dusk(true), stage.raise(true)]));
  await on(stage.wait(1600));
  sfx.lamp();
  if (tier.lampBoth) {
    stage.light('both', info);
    say(`一颗宝石会在两面墙上各照出一个光点。${n} 颗宝石在哪几块里？`);
    await look(tier.look.lamp, '我看好了');
  } else {
    stage.light('back', info);
    say('左右两盏灯都要看，给光点配好对。关灯以后，圆台还会转！');
    await look(tier.look.lamp, '我看好了', [segment([['back', '左边的灯'], ['side', '右边的灯']], 'back', (v) => { sfx.lamp(); stage.light(v, info); })]);
  }
  acts(); sfx.lamp(); stage.light(null, info);
  say(`灯关了，把藏着宝石的 ${n} 块积木都找出来！`);
  if (spin) {
    await on(stage.raise(false)); sfx.whoosh();
    await on(Promise.all([stage.turnTo(k.lampYaw, 1700), stage.frameTo('close', 1200, insets()), stage.dusk(false)]));
  }

  const found = [];
  let left = [...k.gems], tries = 1, right = true, hint = false;
  while (left.length) {
    const got = await chooseCube();
    stage.select(null);
    if (found.some((q) => key(q) === got)) { say('这块已经找到了，再找别的。'); continue; }
    if (left.includes(got)) {
      left = left.filter((x) => x !== got); found.push(gems.find((q) => key(q) === got));
      sfx.yes(); if (!hint) stage.ghosts(found);
      await on(stage.hop(got));
      if (left.length) say(`对，这里有一颗！还有 ${left.length} 颗。`);
      continue;
    }
    sfx.no(); await on(stage.shake(got));
    if (tries++ > 1) { right = false; break; }
    const fake = lampSuspects(k.cubes, gems).some((q) => key(q) === got);
    const why = fake ? '这块是假目标，两面墙都照得到，里面却没有宝石。' : '这里没有宝石。';
    if (spin) { // 只留下几块候选
      const decoys = k.cubes.filter((q) => key(q) !== got && !k.gems.includes(key(q)) && visibility(q, k.cubes, k.lampYaw) > 0.25).slice(0, 2);
      stage.spotlight([...k.gems, ...decoys.map(key)]);
      say(`${why}宝石就在亮着的这几块里。`);
    } else {
      hint = true;
      stage.light('both', info); stage.rays([gems.find((q) => key(q) === left[0])]);
      say(`${why}再开一次灯。顺着两道蓝光找，它们在哪里碰头？`);
    }
  }

  acts(); stage.spotlight(null); stage.ghosts([]);
  if (!right && spin) { // 转回来，把光线画出来讲明白
    say('没关系，我们再开灯看一遍。');
    await on(Promise.all([stage.turnTo(HOME_YAW, 1000), stage.frameTo('lamp', 900, insets()), stage.dusk(true), stage.raise(true)]));
  }
  if (!right || !spin) { stage.light('both', info); stage.rays(gems); }
  say(right ? `太棒了，${n} 颗宝石都找到了！` : '宝石在这里！同一颗宝石的两道光，会在它那里碰头。');
  if (right) sfx.yes();
  await on(stage.openGems(k.gems));
  await next('收好宝石');
  stage.rays([]);
  await on(Promise.all([stage.closeGems(k.gems), stage.raise(false), stage.dusk(false), stage.turnTo(HOME_YAW, 800)]));
  return right ? tries : 3;
}

// ---------- 第三步：谁动了积木 ----------
async function changeStep(k, tier) {
  const { change } = k, many = change.answers.length > 1;
  stage.duck.visible = tier.marker;
  acts();
  await on(Promise.all([stage.frameTo('close', 800, insets()), stage.monsterRest()]));
  say('糟糕，小怪兽要来捣蛋了！快记住每块积木的位置。');
  await look(tier.look.change, '我记住了');
  acts();
  say(tier.marker ? '帐篷落下来了。看好小鸭子转到哪里去。' : '帐篷落下来了，圆台在里面转……');
  await on(stage.frameTo('tent', 600, insets()));
  sfx.whoosh(); await on(stage.tentDown());
  sfx.shake(); stage.monsterHide(); await on(stage.tentShake());
  stage.setCubes(change.cubes);
  sfx.whoosh(); await on(stage.turnTo(change.yaw, 1700));
  await on(stage.monsterRest());
  await on(stage.tentUp());
  await on(stage.frameTo('close', 500, insets()));
  say(many ? `小怪兽动了 ${change.answers.length} 块积木，把它们都找出来！` : '小怪兽动了一块积木，是哪一块？');

  const found = [];
  let left = [...change.answers], tries = 1, right = true;
  while (left.length) {
    const got = await chooseCube();
    if (left.includes(got)) {
      left = left.filter((a) => a !== got);
      stage.select(null); sfx.yes(); await on(stage.hop(got));
      found.push(change.cubes.find((q) => key(q) === got)); stage.ghosts(found);
      if (left.length) say(`找到一块！还有 ${left.length} 块。`);
      continue;
    }
    if (change.answers.includes(got)) { say('这块已经找到了，再找别的。'); stage.select(null); continue; }
    sfx.no(); await on(stage.shake(got)); stage.select(null);
    if (tries++ > 1) { right = false; break; }
    const decoys = change.cubes.filter((q) => key(q) !== got && !change.answers.includes(key(q)) && visibility(q, change.cubes, change.yaw) > 0.25).slice(0, 2);
    stage.spotlight([...left, ...decoys.map(key)]);
    say('不是这块。答案在亮着的积木里，再想想。');
  }

  // 揭晓：转回原来的角度，来回对比，并放开旋转
  acts(); stage.select(null); stage.spotlight(null);
  if (right) stage.burst();
  const text = change.notes.map((n) => n.text).join('，');
  say(`${right ? '找对了！' : '是这样的：'}${text}。`);
  stage.duck.visible = true;
  const spots = change.cubes.filter((q) => change.answers.includes(key(q)));
  const show = (v) => { stage.setCubes(v === 'before' ? k.cubes : change.cubes); stage.ghosts(v === 'before' ? change.notes.map((n) => n.from ?? n.to) : spots); };
  show('after');
  await on(stage.turnTo(HOME_YAW, 1300));
  const seg = segment([['before', '变之前'], ['after', '变之后']], 'after', (v) => { touched = true; show(v); });
  let touched = false;
  stage.free = true;
  const done = ask((ok) => acts(seg, button('继续', ok)));
  toast('现在可以用手指转着看啦');
  const mine = run;
  (async () => { // 自动来回切换几次，玩家一动手就停
    for (const v of ['before', 'after', 'before', 'after']) {
      await stage.wait(1200);
      if (touched || mine !== run || !stage.free) return;
      seg.set(v); show(v);
    }
  })();
  try { await done; } finally { if (mine === run) { stage.free = false; stage.ghosts([]); } }
  await stage.monsterHide();
  return right ? tries : 3;
}

// ---------- 一关：一个案子，分三步破 ----------
async function play(tierId, level) {
  stop(); const id = run;
  const tier = TIERS[tierId], log = [];
  try {
    screen('game'); markStep(0); clean();
    const k = (current = makeCase(tierId, G.caseOf(level), { offset: save.tune[tierId] ?? 0, blocks: blocksAt(tierId, level, save.tune[tierId] ?? 0) }));
    say(`${tier.name}第 ${level + 1} 关，开始！`); acts();
    stage.turnTo(HOME_YAW, 400);
    stage.frameTo('close', 700, insets());
    await on(stage.monsterHide());
    sfx.drop(k.cubes.length);
    await on(stage.setCubes(k.cubes, { drop: true })); await on(stage.wait(500));
    for (const [i, step] of [photoStep, lampStep, changeStep].entries()) {
      markStep(i);
      await opening(i, level);
      const t = performance.now(), tries = await step(k, tier);
      log.push({ tries, sec: (performance.now() - t) / 1000 });
    }
    if (level >= G.LEVELS) { // 六关以后接着玩：只记关数
      if (G.starsOf(log.map((r) => r.tries)) >= G.PASS) { G.recordMore(save.levels, save.more, tierId, level); store(); }
      return finish(tierId, level, log);
    }
    const got = G.record(save.levels, tierId, level, G.starsOf(log.map((r) => r.tries)));
    store(); // 先存好再演出，中途退出也不会丢
    await rewards(tierId, level, got);
    finish(tierId, level, log, got);
  } catch (e) { if (e !== STOP) { console.error(e); if (id === run) toHome(); } }
}

// ---------- 奖励：礼物盒落下来，打开是玩具或奖章 ----------
async function rewards(tierId, level, got) {
  const name = G.TOYS[tierId][level][1], list = [];
  if (got.toy) list.push([makeToy(G.TOYS[tierId][level][0]), got.gold, got.gold ? `三颗星！得到「${name}」，还有金底座！` : `过关啦！得到「${name}」！`]);
  else if (got.gold) list.push([makeToy(G.TOYS[tierId][level][0]), true, `三颗星！「${name}」换上了金底座！`]);
  if (got.medal) list.push([makeMedal(tierId), true, `六关全过！得到${TIERS[tierId].name}奖章！`]);
  for (const [i, [toy, gold, text]] of list.entries()) {
    screen('toy'); clean(); acts(); stage.setCubes([]); stage.turnTo(HOME_YAW, 300);
    say(i ? '咦，还有一份礼物！' : '小怪兽认输了，留下一份礼物……');
    stage.showPrize(toy, { gold, wrapped: true });
    await on(Promise.all([stage.monsterHide(), stage.frameTo('prize', 600, insets())]));
    sfx.drop(2); await on(Promise.all([stage.dropGift(), stage.warm()]));
    await ask((ok) => { acts(button('打开礼物', ok)); stage.onTap = () => ok(); });
    acts(); sfx.shake(); await on(stage.shakeGift());
    sfx.win(); stage.burst(); say(text); await on(stage.openGift());
    stage.free = true; stage.spin = 0.5;
    try { await next('收进玩具柜'); } finally { stage.free = false; stage.spin = 0; }
  }
}

function clean() { // 不管停在哪一步，都把舞台收拾干净
  stage.tweens.clear();
  stage.onTap = null; stage.free = false; stage.spin = 0; stage.lift = 0;
  stage.clearPrize(); stage.rays([]); stage.showTargets([]); stage.gems.clear(); stage.tent.visible = false; stage.rig.visible = stage.toys.visible = true; stage.duck.visible = false;
  for (const o of [...Object.values(stage.walls), ...Object.values(stage.lamps)]) { o.visible = false; o.position.y = -6; }
  for (const p of stage.pads.values()) { p.visible = false; p.scale.setScalar(0.001); }
  stage.lobby.visible = false; stage.calm = true; stage.dusk(false, 1); stage.flash.intensity = 0; $('photo').hidden = true;
}

const star = (yes) => `<img src="${pics.star}" alt="" class="${yes ? '' : 'none'}">`;

// ---------- 3D 模型拍成的图标和立体标题 ----------
const pics = {};
const img = (src, alt = '') => { const i = new Image(); i.src = src; i.alt = alt; return i; };
function drawPics() {
  for (const id of Object.keys(ICONS)) pics[id] = stage.thumb(ICONS[id](), id === 'star' ? { turn: -0.25, tilt: 0.1 } : {});
  pics.tent = stage.thumb(makeTent(), { turn: 0, tilt: 0.25 });
  [...$('steps').children].forEach((li, i) => li.prepend(img(pics[['camera', 'bulb', 'tent'][i]])));
  $('home').replaceChildren(img(pics.house)); $('sound').replaceChildren(img(pics.bell)); $('bag').prepend(img('./pics/chest.webp'));
}
const toyImg = (id) => { const i = img(`./pics/${id}.webp`); i.className = 'toy'; return i; }; // 提前拍好的照片，见 tools/toy-photos.mjs
function headline(el, text) { // 有字形就用立体字，没有就用普通字
  if (!canWrite(text)) return void (el.textContent = text);
  el.replaceChildren(img(stage.thumb(makeLetters(text, { front: '#ffc21a', back: '#5a2a6b', edge: 0.075, depth: 0.16 }), { w: 60 * [...text].length, h: 76, turn: -0.12, tilt: 0.12 }), text));
}

const node = (tag, cls, ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };
const starRow = (n) => { const e = node('span', 'stars'); e.innerHTML = [0, 1, 2].map((i) => star(i < n)).join(''); return e; };

function drawRank(el, up = null) { // 侦探等级和离下一级还差几颗星
  const stars = G.allStars(save.levels), k = G.rankOf(stars), bar = node('div', 'bar', node('i', ''));
  bar.firstChild.style.width = `${k.next ? ((stars - k.from) / (k.to - k.from)) * 100 : 100}%`;
  el.replaceChildren(node('p', up ? 'up' : '', up ? `升级了！你现在是「${k.name}」` : `侦探等级：${k.name}`), bar, node('small', '', k.next ? `一共 ${stars} 颗星，再得 ${k.to - stars} 颗升到「${k.next}」` : `${stars} 颗星全部集齐！`));
}

function finish(tierId, level, log, got = null) {
  clean(); stage.setCubes(current.cubes); stage.frameTo('close', 500, insets());
  screen('result'); stage.calm = false; stage.monsterRest();
  const stars = G.starsOf(log.map((r) => r.tries)), pass = stars >= G.PASS;
  const open = level < G.currentLevel(save.levels, save.more, tierId), next = open ? level + 1 : level; // 这次没过、以前也没过，就留在这一关
  if (pass) { sfx.win(); stage.burst(); }
  const title = stars === 3 ? '超级大侦探！' : pass ? '破案成功！' : '还差一点！';
  headline($('rtitle'), title); speak(title);
  $('rows').innerHTML = STEPS.map((s, i) => `<div class="step">${star(log[i].tries === 1)}<b>${s.name}</b><small>${log[i].tries === 1 ? '第一次就答对' : log[i].tries === 2 ? '看提示后答对' : '看了答案'}</small><small>${s.skill}</small><small>${Math.round(log[i].sec)} 秒</small></div>`).join('');
  if (!pass) $('rank').replaceChildren(node('p', 'up', open ? `这次 ${stars} 颗星，以前的成绩不变` : `这次 ${stars} 颗星，要 ${G.PASS} 颗星才能过关`));
  else if (got) drawRank($('rank'), got.rank);
  else $('rank').replaceChildren(node('p', 'up', `${TIERS[tierId].name}第 ${level + 1} 关，过关！`));
  const old = save.tune[tierId] ?? 0, who = TIERS[tierId].name;
  const amount = (o) => `${TIERS[tierId].climb ? blocksAt(tierId, next, o) : rangeText(tierId, o)} 块`; // 接下来用几块
  const then = open ? '下一关' : '再试时';
  $('rnote').textContent = TIERS[tierId].climb ? `这一关用了 ${current.cubes.length} 块积木${open ? `，下一关 ${amount(old)}` : ''}` : `${who}现在用 ${rangeText(tierId, old)} 块积木`;
  $('tune').replaceChildren(...[[-1, '太难了'], [0, '刚刚好'], [1, '太简单']].map(([d, text]) => {
    const b = button(text, () => {
      const o = Math.max(-2, Math.min(3, old + d));
      save.tune[tierId] = o; store();
      for (const x of $('tune').children) x.setAttribute('aria-pressed', x === b);
      $('rnote').textContent = d ? `记下了，${who}${then}用 ${amount(o)}积木` : `记下了，${then}保持这个难度`;
    }, '');
    return b;
  }));
  $('rgo').replaceChildren(...(open ? [button(`去第 ${level + 2} 关`, () => play(tierId, level + 1)), button('再玩一次', () => play(tierId, level), 'plain')] : [button('再试一次', () => play(tierId, level))]), button('选关', () => openMap(tierId), 'plain'));
}

// ---------- 关卡地图 ----------
function backdrop() { if (stage.lobby.visible) stop(); else toHome(); } // 地图和玩具柜后面都是首页的房间
function openMap(tierId) {
  backdrop();
  const levels = save.levels, done = levels[tierId], go = G.currentLevel(levels, save.more, tierId), who = TIERS[tierId].name;
  const list = node('div', 'levels', ...G.TOYS[tierId].map(([id, name], i) => {
    const open = G.isOpen(levels, tierId, i), won = i < done.length;
    const b = button('', () => play(tierId, i), `level${won ? ' won' : ''}${done[i] === 3 ? ' gold' : ''}${open && !won ? ' now' : ''}`);
    b.disabled = !open;
    b.setAttribute('aria-label', `第 ${i + 1} 关，${won ? `${done[i]} 颗星，玩具是${name}` : open ? '还没玩过' : '还没解锁'}`);
    b.append(node('i', '', String(i + 1)), toyImg(id), won ? starRow(done[i]) : node('small', '', TIERS[tierId].climb ? `${blocksAt(tierId, i, save.tune[tierId] ?? 0)} 块` : open ? '来挑战' : '未解锁'));
    return b;
  }));
  const medal = node('div', `medal${G.hasMedal(levels, tierId) ? '' : ' none'}`, toyImg(tierId), node('p', '', G.hasMedal(levels, tierId) ? `${who}奖章到手！${G.chapterStars(levels, tierId)} / 18 颗星。后面还有关卡，想玩多少关都行` : `每关拿到 ${G.PASS} 颗星就过关，六关都过得${who}奖章。现在 ${G.chapterStars(levels, tierId)} / 18 颗星`));
  card(`${who}闯关`, [list, medal], button(`${go < G.LEVELS ? '开始' : '继续'}第 ${go + 1} 关`, () => play(tierId, go)), button('回首页', () => toHome(), 'plain'));
  document.body.dataset.screen = 'map'; $('card').classList.add('wide');
}

// ---------- 玩具柜 ----------
function openCabinet() {
  backdrop();
  const levels = save.levels, rank = node('div', ''); rank.id = 'crank'; drawRank(rank);
  const item = (cls, id, name, has, gold, where) => {
    const b = button('', () => (has ? showToy(id, name, gold) : toast(where)), `${cls}${has ? '' : ' none'}${gold ? ' gold' : ''}`);
    b.setAttribute('aria-label', has ? name : `还没得到：${where}`); b.append(toyImg(id));
    return b;
  };
  const shelves = G.CHAPTERS.map((c) => node('div', 'shelf', item('prize medalist', c, `${TIERS[c].name}奖章`, G.hasMedal(levels, c), false, `${TIERS[c].name}六关都过就能得到`),
    ...G.TOYS[c].map(([id, name], i) => item('prize', id, name, i < levels[c].length, levels[c][i] === 3, `${TIERS[c].name}第 ${i + 1} 关的礼物`))));
  const n = G.CHAPTERS.reduce((s, c) => s + levels[c].length, 0);
  card('我的玩具柜', [rank, node('div', 'cabinet', ...shelves), node('p', 'tip', n ? `有 ${n} 件玩具，点一件拿出来玩` : '还没有玩具，过一关就能得到一件')], button('回首页', () => toHome()));
  document.body.dataset.screen = 'map'; $('card').classList.add('wide');
}
async function showToy(id, name, gold) { // 从柜子里拿出来，转着看
  stop();
  try {
    screen('toy'); clean(); acts(); stage.setCubes([]); stage.monsterHide(); stage.turnTo(HOME_YAW, 300);
    stage.showPrize(TIERS[id] ? makeMedal(id) : makeToy(id), { gold: gold || !!TIERS[id] });
    say(`${name}，用手指转着看！`);
    await on(stage.frameTo('prize', 600, insets()));
    stage.free = true; stage.spin = 0.5;
    await next('放回玩具柜');
    openCabinet();
  } catch (e) { if (e !== STOP) { console.error(e); toHome(); } }
}

// ---------- 我来出题 ----------
function card(title, body, ...buttons) {
  screen('card');
  headline($('ctitle'), title); $('cbody').replaceChildren(...body); $('cgo').replaceChildren(...buttons);
}
const para = (text) => { const p = document.createElement('p'); p.textContent = text; return p; };
function photo(shot, cls = '') { $('photo').hidden = !shot; if (shot) $('shot').replaceChildren(shot); $('photo').className = cls; }

async function duel() {
  stop(); const id = run;
  try {
    clean(); stage.turnTo(HOME_YAW, 400); stage.monsterRest();
    speak('你来当小怪兽，给侦探出题。你要考谁？');
    const who = await ask((ok) => card('我来当小怪兽', [para('自己搭积木、拍照、藏宝石、捣蛋，再让家人来破案。你要考谁？')],
      button('考小朋友', () => ok('child')), button('考大人', () => ok('adult'), 'big alt')));
    screen('game'); clean(); await on(stage.monsterHide());
    const k = (current = await on(makeOwnCase({ stage, say, toast, acts, button, segment, ask, on, insets, sfx, markStep, photo }, who)));

    clean(); stage.turnTo(HOME_YAW, 400); stage.monsterRest(); sfx.win();
    speak('题目出好了！把屏幕递给侦探。');
    await ask((ok) => card('题目出好了！', [para('把屏幕递给来破案的人。小怪兽可以在旁边看，但是不许提示哦！')], button('我来破案', ok)));

    screen('game'); clean(); acts(); say('小怪兽出的案子，开始！');
    await on(Promise.all([stage.monsterHide(), stage.frameTo('close', 600, insets())]));
    const log = [];
    for (const [i, step] of [photoStep, lampStep, changeStep].entries()) { markStep(i); await opening(i); log.push(await step(k, TIERS[OPPONENTS[who].tierId])); }

    const wins = log.filter((t) => t === 1).length, detective = wins >= 2;
    stage.burst(); stage.monsterRest(); sfx.win();
    const title = detective ? '侦探赢了！' : '小怪兽赢了！';
    speak(title);
    const rows = STEPS.map((s, i) => {
      const d = document.createElement('div'); d.className = 'row duel';
      d.innerHTML = `<div><b>${s.name}</b><small>${log[i] === 1 ? '第一次就答对' : log[i] === 2 ? '看了提示才答对' : '没有答对'}</small></div><strong class="${log[i] === 1 ? '' : 'mon'}">${log[i] === 1 ? '侦探得分' : '小怪兽得分'}</strong>`;
      return d;
    });
    card(title, [...rows, para(`侦探 ${wins} 比 ${3 - wins} 小怪兽`)], button('换人出题', () => duel()), button('回首页', () => toHome(), 'plain'));
  } catch (e) { if (e !== STOP) { console.error(e); if (id === run) toHome(); } }
}

// ---------- 首页 ----------
const rangeText = (id, o) => [...new Set(blockRange(id, o))].join('～');
function drawTiers() {
  $('bag').lastElementChild.innerHTML = `${star(true)}${G.allStars(save.levels)}`;
  $('pace').replaceChildren(segment(PACES.map(([id, text]) => [id, text]), save.pace, (v) => { save.pace = v; store(); }));
  $('tiers').replaceChildren(...Object.entries(TIERS).map(([id, t]) => {
    const b = button('', () => { stage.heroHop(id); openMap(id); }, 'tier');
    b.id = `tier-${id}`; b.setAttribute('aria-label', `${t.name}，${t.who}，过了 ${G.currentLevel(save.levels, save.more, id)} 关`);
    const at = G.currentLevel(save.levels, save.more, id);
    b.innerHTML = `<span><b>${t.name}</b>${at < G.LEVELS ? `${at} / ${G.LEVELS} 关` : `第 ${at + 1} 关`}</span>`;
    b.onpointerenter = b.onfocus = () => stage.heroHop(id);
    return b;
  }));
}

// 透明按钮跟着 3D 动物走，点动物就是点按钮
stage.onFrame = () => {
  if (document.body.dataset.screen !== 'home') return;
  document.body.classList.toggle('small', stage.small);
  for (const b of $('tiers').children) {
    const p = stage.heroBox(b.id.slice(5));
    b.style.cssText = `left:${p.x - p.half}px;top:${p.top}px;width:${p.half * 2}px;height:${p.bottom - p.top + (stage.small ? 6 : 26 + p.half * 0.22)}px`;
  }
};

function toHome(ms = 700) {
  stop(); clean(); stage.lobby.visible = true; drawTiers(); screen('home');
  stage.setCubes(makeCase('fox', 1).cubes, { drop: true });
  stage.duck.visible = true; stage.free = true; stage.spin = 0.25;
  stage.monster.visible = false;
  stage.lobby.visible = true; stage.calm = false; stage.layoutLobby();
  stage.lobbyView(ms, insets());
}

$('home').onclick = () => { sfx.tap(); toHome(); };
$('make').onclick = () => { unlock(); sfx.tap(); duel(); };
$('bag').onclick = () => { unlock(); sfx.tap(); openCabinet(); };
const drawSound = () => { $('sound').setAttribute('aria-pressed', !save.muted); setSound(!save.muted); };
$('sound').onclick = () => { save.muted = !save.muted; store(); drawSound(); unlock(); sfx.tap(); };
stage.onBlockedDrag = () => { if (document.body.dataset.screen === 'game') toast('现在不能转，用脑袋转转看！'); };
addEventListener('resize', () => { if (stage.lobby.visible) { stage.layoutLobby(); stage.lobbyView(1, insets()); } else { stage.insets = insets(); stage.project(); } });

drawPics(); drawSound();
$('load').hidden = true; $('tiers').hidden = $('timebar').hidden = false;
toHome(1);
if (location.hostname === 'localhost') window.debugGame = { stage, get case() { return current; } }; // 本机调试用
