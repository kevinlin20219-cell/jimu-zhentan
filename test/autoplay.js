// 本机调试：在页面里 import('/test/autoplay.js') 后可自动通关
const S = (ms) => new Promise((r) => setTimeout(r, ms));
const B = () => [...document.querySelectorAll('#acts button')];
const G = () => window.debugGame;
export const errs = [];
addEventListener('error', (e) => errs.push(e.message));
addEventListener('unhandledrejection', (e) => errs.push(String(e.reason?.stack || String(e.reason))));
export const has = (t) => B().some((b) => b.textContent.includes(t));
export const btn = (t) => B().find((b) => b.textContent.includes(t))?.click();
export async function until(f, ms = 25000) {
  const t = performance.now();
  while (!f()) { if (performance.now() - t > ms) throw Error('等太久：' + document.getElementById('say').textContent); await S(80); }
}
export function tapAt(v) {
  const s = G().stage, p = v.clone().project(s.camera), c = s.canvas.getBoundingClientRect();
  for (const t of ['pointerdown', 'pointerup']) s.canvas.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: ((p.x + 1) / 2) * c.width, clientY: ((1 - p.y) / 2) * c.height, bubbles: true }));
}
export function pick(k) {
  const g = G().stage.cubes.get(k), c = g.getWorldPosition(g.position.clone());
  for (let x = -0.45; x <= 0.46; x += 0.15) for (let y = -0.45; y <= 0.46; y += 0.15) for (const z of [0.45, 0.2, 0]) {
    const v = c.clone(); v.x += x; v.y += y; v.z += z; tapAt(v);
    if (g.userData.rim.visible) return btn('就是它');
  }
  throw Error('点不到 ' + k);
}
export async function photo() { await begin(); if (has('看好了')) btn('看好了'); await until(() => has('站在')); tapAt(G().stage.padWorld(G().case.spot)); await S(600); btn('站在'); await until(() => has('去找')); }
export async function lamp() { btn("去找"); await begin(); await until(() => has('看好了')); }
export async function gem() { if (has('看好了')) btn('看好了'); await until(() => has('就是它')); for (const g of G().case.gems) { await until(() => has('就是它')); pick(g); await S(1000); } await until(() => has('收好')); }
export async function tent() { btn("收好"); await begin(); await until(() => has('记住了')); }
export async function change() { if (has('记住了')) btn('记住了'); for (const a of G().case.change.answers) { await until(() => has('就是它')); pick(a); await S(900); } await until(() => has('继续')); }
export const start = async (id) => { document.getElementById('tier-' + id).click(); await S(300); cbtn('第'); await begin(); await until(() => has('看好了')); };
// 我来出题：搭一堆固定的积木、拍照、藏宝石、捣蛋
const cbtn = (t) => [...document.querySelectorAll('#cgo button')].find((b) => b.textContent.includes(t))?.click();
const say = () => document.getElementById('say').textContent;
export async function make(who, shots = async () => {}) {
  document.getElementById('acts').replaceChildren(); document.getElementById('make').click(); await S(500); cbtn(who);
  await until(() => has('搭好了')); await S(300); btn('搭好了');
  await until(() => has('就用这张')); await S(900);
  const pads = [...G().stage.pads].filter(([, p]) => p.visible).map(([i]) => i);
  tapAt(G().stage.padWorld(pads[pads.length - 1])); await S(700); await shots('photo'); btn('就用这张');
  await until(() => has('藏好了')); await S(500);
}
// 点一块积木，直到 stage.onTap 收到的正好是它
export function tapCube(k) {
  const s = G().stage, g = s.cubes.get(k), c = g.getWorldPosition(g.position.clone()), real = s.onTap;
  let at = null, got = null;
  s.onTap = (o) => { got = o.cube; };
  for (let x = -0.45; x <= 0.46 && !at; x += 0.15) for (let y = -0.45; y <= 0.46 && !at; y += 0.15) for (const z of [0.45, 0.2, 0]) {
    const v = c.clone(); v.x += x; v.y += y; v.z += z; got = null; tapAt(v);
    if (got === k) { at = v; break; }
  }
  s.onTap = real;
  if (at) tapAt(at);
  return !!at;
}
const card = () => !document.getElementById('card').hidden;
// 藏宝石并捣蛋，直到出题完成；返回途中见到的提示
export async function hideAndMess(color = false) {
  const s = G().stage, log = [], ks = () => [...s.cubes.keys()];
  btn('藏好了'); log.push(say());
  for (let i = 0; i < 40 && !has('捣蛋完成'); i++) {
    const a = ks()[i % ks().length], b = ks()[(i * 3 + 2) % ks().length];
    tapCube(a); if (b !== a) tapCube(b);
    btn('藏好了'); await S(200);
    if (has('藏好了')) { log.push(say()); tapCube(a); if (b !== a) tapCube(b); } else await until(() => has('捣蛋完成'));
  }
  btn('捣蛋完成'); log.push(say());
  for (let i = 0; i < 60 && !card(); i++) {
    if (color) { btn('换颜色'); await S(60); const d = [...document.querySelectorAll('#acts .dot')]; d[i % d.length].click(); tapCube(ks()[i % ks().length]); }
    else { tapCube(ks()[(ks().length - 1 + i) % ks().length]); const t = s.targets.children; if (t.length) tapAt(t[i % t.length].getWorldPosition(t[0].position.clone())); }
    await S(120); btn('捣蛋完成'); await S(400); if (!card()) log.push(say());
  }
  return [...new Set(log)];
}
export async function solve() { cbtn('我来破案'); await begin(); await until(() => has('看好了')); await photo(); await lamp(); await gem(); await tent(); await change(); btn('继续') ; await until(card); }
// 等开场卡出现，按“开始”；已经在看题了就直接过
export const opened = () => [...document.querySelectorAll('#cgo button')].some((b) => b.textContent === '开始') && !document.getElementById('card').hidden;
export async function begin() { await until(() => opened() || has('看好了') || has('记住了')); if (opened()) { cbtn('开始'); await S(100); } }
// 从看题一路答到结算，礼物也一起拆；返回拆礼物时的话
export async function finishLevel(shots = async () => {}) {
  const seen = [], over = () => document.body.dataset.screen === 'result';
  await photo(); await lamp(); await gem(); await tent(); await change(); btn('继续');
  while (true) {
    await until(() => over() || has('打开礼物'));
    if (over()) return seen;
    await shots('gift'); btn('打开礼物'); await until(() => has('收进')); seen.push(say()); await S(400); await shots('toy'); btn('收进'); await S(200);
  }
}
