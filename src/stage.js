// 3D 舞台：场景、镜头、动画、点击
import * as THREE from 'three';
import { CAMERA, HOME_YAW, key, onWall, boardOf } from './puzzle.js';
import * as P from './props.js';
import { Look, makeEnvironment } from './look.js';
import { wood, paint, metal, glow, bake } from './materials.js';
import { makeRoom } from './room.js';
import { makeLetters } from './letters.js';
import { ANIMALS, makeAnimal } from './animals.js';
import { makeGift, makeStand } from './toys.js';

const FLOOR = -0.55, PAD_R = 4.5, FLASH = 1.3;
const DAY = new THREE.Color('#eeb98c'), DUSK = new THREE.Color('#33275a'), PLAIN = new THREE.Color('#efc696'); // PLAIN：拍照时的素色背景
const SKY = [new THREE.Color('#dcecff'), new THREE.Color('#8a86ff')], EARTH = [new THREE.Color('#d98a58'), new THREE.Color('#4b3580')], BEAM = [new THREE.Color('#ffe2b4'), new THREE.Color('#dcdcff')];
const SUN = new THREE.Vector3(-0.56, 0.76, 0.46).normalize(); // 阳光从左前方的高窗照进来
const LIGHT = { sun: 3.1, hemi: 0.55, rim: 0.9, env: 0.66 };
const FRAMES = { // 每种镜头要装下的范围（世界单位的一半）
  wide: { w: 5.0, h: 4.1, y: 0.45 },
  lamp: { w: 5.2, h: 4.0, y: 0.95 },
  close: { w: 3.5, h: 3.2, y: 1.1 },
  tent: { w: 3.6, h: 3.9, y: 1.7 },
  prize: { w: 2.7, h: 2.6, y: 1.55 },
};
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  line: (t) => t,
};

const STILL = matchMedia('(prefers-reduced-motion: reduce)');

// 看不见的高窗框，只负责投影：地上会有一格一格的阳光。正中间留得很宽，不让影子压到积木
function makeGobo() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const bar = (w, h, x, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), m); o.position.set(x, y, 0); o.castShadow = true; g.add(o); };
  bar(60, 14, 0, 16.5); bar(60, 14, 0, -16.5); bar(16, 40, -22, 0); bar(16, 40, 22, 0);
  for (const x of [-10.6, -7.4, 7.4, 10.6]) bar(0.34, 20, x, 0);
  for (const y of [-5, 5.2]) bar(30, 0.34, 0, y);
  g.position.copy(SUN).multiplyScalar(20); g.lookAt(0, 0, 0);
  return g;
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }));
    r.shadowMap.enabled = true;
    r.shadowMap.autoUpdate = false; // 没东西在动时不用每帧重画影子
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;

    const s = (this.scene = new THREE.Scene());
    s.background = DAY.clone();
    s.fog = new THREE.Fog(DAY.clone(), 24, 64);
    this.look = new Look(r);
    s.environment = makeEnvironment(r);
    s.environmentIntensity = LIGHT.env;

    this.hemi = new THREE.HemisphereLight('#dcecff', '#d98a58', LIGHT.hemi);
    this.sun = new THREE.DirectionalLight('#ffe2b4', LIGHT.sun);
    this.sun.position.copy(SUN).multiplyScalar(26);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.look.level > 2 ? 4096 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 60 });
    this.sun.shadow.radius = 2.6; this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.035;
    this.rim = new THREE.DirectionalLight('#bfe0ff', LIGHT.rim); // 后窗的天光，给轮廓勾一道亮边
    this.rim.position.set(3, 8, -14); s.add(this.rim);
    this.flash = new THREE.DirectionalLight('#ffffff', 0); // 小怪兽的闪光灯：背光面也看得清颜色
    s.add(this.hemi, this.sun, this.flash);

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
    this.view = { pos: new THREE.Vector3(...CAMERA), look: new THREE.Vector3(0, 1, 0), w: 5, h: 4 };
    this.insets = { t: 0, r: 0, b: 0, l: 0 };

    const room = makeRoom();
    this.train = room.userData.train; this.calm = false;
    this.dust = room.userData.dust;
    room.userData.toys.add(makeGobo());
    this.toys = room.userData.toys; // 拍照时要藏起来，不然看背景就能猜到位置
    s.add(room);
    this.table = new THREE.Group();
    this.table.rotation.y = HOME_YAW;
    this.blocks = new THREE.Group();
    this.targets = new THREE.Group();
    this.extras = new THREE.Group(); // 光柱、虚线框
    this.duck = P.makeDuck();
    const a = -HOME_YAW;
    this.duck.position.set(Math.sin(a) * 2.7, 0, Math.cos(a) * 2.7); this.duck.rotation.y = a + 0.5;
    this.board = new THREE.Group(); this.board.add(this.blocks, this.targets, this.extras); // 大底板时整个缩小
    this.tabletop = P.makeTable();
    this.table.add(this.tabletop, this.board, this.duck);
    s.add(this.table);

    this.rig = new THREE.Group(); // 不跟圆台转的东西
    this.rig.rotation.y = HOME_YAW;
    s.add(this.rig);
    this.pads = new Map();
    for (let i = 0; i < 8; i++) {
      const p = P.makePad(), az = (i * Math.PI) / 4;
      p.position.set(Math.sin(az) * PAD_R, FLOOR, Math.cos(az) * PAD_R);
      p.rotation.y = az; p.scale.setScalar(0.001); p.visible = false;
      this.pads.set(i, p); this.rig.add(p);
    }
    this.walls = { back: P.makeWall('back'), side: P.makeWall('side') };
    this.lamps = { back: P.makeLamp('back'), side: P.makeLamp('side') };
    for (const o of [...Object.values(this.walls), ...Object.values(this.lamps)]) { o.position.y = -6; o.visible = false; this.rig.add(o); }

    this.monster = P.makeMonster(); s.add(this.monster);
    this.tent = P.makeTent(); this.tent.visible = false; s.add(this.tent);
    this.gems = new THREE.Group(); this.table.add(this.gems);
    this.confetti = this.makeConfetti(); s.add(this.confetti);
    this.lobby = this.makeLobby(); s.add(this.lobby);

    this.cubes = new Map();
    this.tweens = new Set();
    this.dim = 0; this.spin = 0; this.free = false; this.lift = 0; this.time = 0;
    this.onTap = null; this.onBlockedDrag = null;
    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    this.last = performance.now();
    r.setAnimationLoop((now) => this.frame(now));
  }

  // ---------- 奖励 ----------
  clearPrize() {
    if (!this.prize) return;
    this.table.remove(this.prize); this.prize.traverse((o) => o.geometry?.dispose()); this.prize = null;
  }
  showPrize(toy, { gold = false, wrapped = false } = {}) { // 玩具按大小缩放，放在小圆台上
    this.clearPrize();
    const g = (this.prize = new THREE.Group()), item = new THREE.Group(), inner = new THREE.Group(), stand = makeStand(gold);
    inner.add(toy); inner.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(inner, true), z = b.getSize(new THREE.Vector3()), k = Math.min(2.5 / z.y, 2.7 / Math.max(z.x, z.z));
    toy.position.sub(new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2));
    inner.scale.setScalar(k); item.add(inner); item.position.y = 0.33;
    g.add(stand, item); g.rotation.y = -HOME_YAW; // 正面朝着玩家
    this.table.add(g); this.prizeItem = item;
    if (wrapped) { item.visible = false; this.gift = makeGift(); this.gift.base.position.y = 0.33; this.gift.lid.position.y = 1.98; g.add(this.gift.base, this.gift.lid); g.position.y = 9; }
  }
  warm() { // 礼物落下来时先在后台备好玩具的材质，打开那一下才不会卡
    const r = this.renderer;
    r.setRenderTarget(this.look.q.direct ? null : this.look.main);
    const ready = r.compileAsync(this.prize, this.camera, this.scene).catch(() => {});
    r.setRenderTarget(null);
    return Promise.race([ready, new Promise((ok) => setTimeout(ok, 3000))]);
  }
  dropGift() { return this.tween(700, (k) => { this.prize.position.y = 9 * (1 - k); }, { ease: ease.bounce }); }
  shakeGift() { return this.tween(700, (_, t) => { const a = Math.sin(t * Math.PI * 8) * 0.09 * (1 - t * 0.4); this.prize.rotation.z = a; this.prize.position.y = Math.abs(a) * 1.4; }).then(() => { this.prize.rotation.z = 0; this.prize.position.y = 0; }); }
  async openGift() { // 盖子飞走，盒子缩下去，玩具跳出来
    const { base, lid } = this.gift, item = this.prizeItem;
    item.visible = true; item.scale.setScalar(0.001);
    await Promise.all([
      this.tween(800, (k, t) => { lid.position.set(k * 1.6, 1.98 + Math.sin(t * Math.PI * 0.75) * 3.2, -k * 1.4); lid.rotation.set(-k * 2.4, 0, -k * 3); lid.scale.setScalar(Math.max(0.001, 1 - t ** 4)); }, { ease: ease.out }),
      this.tween(420, (k) => { base.scale.set(1 + k * 0.15, Math.max(0.001, 1 - k), 1 + k * 0.15); }, { delay: 180 }),
      this.tween(760, (k) => { item.scale.setScalar(Math.max(0.001, k)); }, { ease: ease.back, delay: 260 }),
      this.tween(900, (_, t) => { item.position.y = 0.33 + Math.sin(t * Math.PI) * 0.9; }, { delay: 260 }),
    ]);
    base.visible = lid.visible = false; item.position.y = 0.33; item.scale.setScalar(1);
  }

  // ---------- 循环和动画 ----------

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    const before = this.last;
    this.last = now; this.time += dt;
    for (const t of [...this.tweens]) {
      t.at += dt * 1000;
      const k = Math.max(0, Math.min(1, (t.at - t.delay) / t.ms));
      if (t.at >= t.delay) t.step(t.ease(k), k);
      if (k >= 1) { this.tweens.delete(t); t.done(); }
    }
    if (this.spin) this.table.rotation.y += this.spin * dt;
    const lift = Math.max(0, this.monster.position.y - this.monster.userData.ground);
    this.monster.userData.shadow.position.y = this.monster.userData.ground - this.monster.position.y + 0.02; this.monster.userData.shadow.scale.setScalar(1 / (1 + lift * 0.5)); this.monster.userData.shadow.material.opacity = 1 / (1 + lift * 1.4);
    const m = this.monster.userData, breath = Math.sin(this.time * 3) * 0.02;
    m.body.scale.set(1 - breath, 1 + breath, 1 - breath);
    m.eyes.scale.y = this.time % 3.4 < 0.12 ? 0.1 : 1;
    for (const g of this.gems.children) { g.userData.stone.rotation.y += dt * 1.6; g.userData.sparks.forEach((k, i) => { const v = STILL.matches ? 0.8 : Math.max(0, Math.sin(this.time * 3.1 + i * 1.7)); k.scale.setScalar(k.userData.k * (0.25 + v) + 0.001); k.material.rotation = this.time * 0.4 + i; }); }
    if (!STILL.matches && !this.calm && this.toys.visible) this.train.userData.run((this.trainAt = (this.trainAt ?? 2.4) + dt * 0.22));
    if (this.lobby.visible) this.moveLobby();
    if (!STILL.matches) this.dust.position.set(Math.sin(this.time * 0.11) * 0.7, Math.sin(this.time * 0.17) * 0.4, Math.cos(this.time * 0.09) * 0.6);
    this.moveConfetti(dt);
    if (this.look.watch(now - before)) this.resize();
    this.beat = (this.beat ?? 0) + 1;
    const moving = this.tweens.size || this.spin || this.free || this.lobby.visible;
    if (moving || this.beat % 4 === 0) this.renderer.shadowMap.needsUpdate = true;
    this.render();
    this.onFrame?.();
  }

  tween(ms, step, { ease: e = ease.inOut, delay = 0 } = {}) {
    return new Promise((done) => this.tweens.add({ at: 0, ms, delay, ease: e, step, done }));
  }
  wait(ms) { return this.tween(ms, () => {}); }

  // 天色和雾。拍照时换成素色无缝背景，哪个方向看都一样
  sky() {
    this.table.visible = !(this.lobby.visible && this.tall); // 竖屏首页没地方放圆台
    const bg = this.scene.background, fog = this.scene.fog, plain = !this.toys.visible;
    if (plain) bg.copy(PLAIN); else bg.lerpColors(DAY, DUSK, this.dim);
    fog.color.copy(bg); fog.near = plain ? 7.5 : this.tall ? 20 : 24; fog.far = plain ? 19 : this.tall ? 54 : 64; // 竖屏多在手机上，没有虚化，靠雾把背景推远
  }

  render() {
    this.sky();
    const c = this.camera, v = this.view;
    c.position.copy(v.pos);
    if (this.lift) { // 自由观察时可以抬高或放低视角
      const d = v.pos.clone().sub(v.look), sph = new THREE.Spherical().setFromVector3(d);
      sph.phi = THREE.MathUtils.clamp(sph.phi + this.lift, 0.15, 1.45);
      c.position.setFromSpherical(sph).add(v.look);
    }
    c.lookAt(v.look);
    this.look.render(this.scene, c, c.position.distanceTo(v.look), { halo: this.toys.visible ? 0 : 1 });
  }

  // ---------- 镜头 ----------

  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setPixelRatio(this.look.dpr);
    this.renderer.setSize(w, h, false);
    this.project();
  }

  // 让 view 里的范围刚好放进没有被按钮、照片挡住的区域。相机位置不变，出题时的遮挡判断才成立。
  project() {
    const W = this.canvas.clientWidth || 1, H = this.canvas.clientHeight || 1, v = this.view, i = this.insets;
    const aw = Math.max(80, W - i.l - i.r), ah = Math.max(80, H - i.t - i.b);
    const scale = Math.min(aw / (2 * v.w), ah / (2 * v.h));
    const c = this.camera;
    c.aspect = W / H;
    c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(H / scale / 2 / v.pos.distanceTo(v.look)));
    c.setViewOffset(W, H, W / 2 - (i.l + aw / 2), H / 2 - (i.t + ah / 2), W, H);
  }

  goView(to, ms = 900, insets = this.insets) {
    const v = this.view, from = { pos: v.pos.clone(), look: v.look.clone(), w: v.w, h: v.h }, fi = { ...this.insets };
    const lift = this.lift;
    return this.tween(ms, (k) => {
      v.pos.lerpVectors(from.pos, to.pos, k); v.look.lerpVectors(from.look, to.look, k);
      v.w = from.w + (to.w - from.w) * k; v.h = from.h + (to.h - from.h) * k;
      for (const s of 'trbl') this.insets[s] = fi[s] + (insets[s] - fi[s]) * k;
      this.lift = lift * (1 - k);
      this.project();
    });
  }

  frameTo(name, ms, insets) {
    const f = FRAMES[name], flash = this.flash.intensity;
    if (flash) this.tween(ms, (k) => { this.flash.intensity = flash * (1 - k); });
    return this.goView({ pos: new THREE.Vector3(...CAMERA), look: new THREE.Vector3(0, f.y, 0), w: f.w, h: f.h }, ms, insets);
  }

  // ---------- 首页：展台上的动物和立体标题 ----------

  makeLobby() {
    const g = new THREE.Group();
    this.heroes = Object.entries(ANIMALS).map(([id, [, color]], i) => {
      const h = new THREE.Group(), animal = makeAnimal(id), name = makeLetters({ chick: '小鸡', fox: '狐狸', owl: '猫头鹰', dragon: '神龙', king: '怪兽王' }[id], { size: 0.74, back: '#40204a', edge: 0.085, depth: 0.1, shine: 0.5 });
      if (id === 'owl' || id === 'king') name.scale.setScalar(0.74);
      const flat = { rot: [Math.PI / 2, 0, 0] }, stand = new THREE.Group();
      stand.add(P.mesh(new THREE.CylinderGeometry(1.04, 1.1, 0.14, 64), wood('#8a5633'), [0, 0.07, 0]), P.mesh(new THREE.CylinderGeometry(0.93, 0.99, 0.52, 64), paint(color), [0, 0.38, 0]), P.mesh(new THREE.CylinderGeometry(0.97, 0.97, 0.09, 64), paint('#fff0d6'), [0, 0.66, 0]), P.mesh(new THREE.TorusGeometry(0.97, 0.045, 12, 64), paint('#fff6e6'), [0, 0.68, 0], flat), P.mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.02, 64), paint(color), [0, 0.71, 0]), P.mesh(new THREE.TorusGeometry(1.0, 0.028, 10, 64), metal('#efc05a'), [0, 0.16, 0], flat), P.mesh(new THREE.TorusGeometry(0.955, 0.022, 10, 64), metal('#efc05a'), [0, 0.6, 0], flat));
      bake(stand); h.add(stand);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; if (Math.cos(a) < 0.75) h.add(P.mesh(new THREE.SphereGeometry(0.05, 12, 8), glow('#ffd27a', 2.2), [Math.sin(a) * 0.985, 0.4, Math.cos(a) * 0.985], { cast: false })); }
      const under = P.softShadow(0.78); under.position.y = 0.728; h.add(under);
      animal.position.y = 0.72; name.position.set(0, 0.3, 1.16); name.rotation.x = -0.42; // 朝镜头仰起来，才看得清
      h.add(animal, name); h.userData = { id, animal, name, hop: 0, phase: i * 0.9 };
      g.add(h);
      return h;
    });
    this.titleLetters = makeLetters('积木小侦探', { size: 1.75, edge: 0.08, depth: 0.22, trim: '#f0bd4e', shine: 0.22 });
    g.add(this.titleLetters);
    this.pile = new THREE.Group(); // 竖屏首页没有圆台，放一小堆积木
    for (const q of [{ x: -0.5, y: 0, z: 0, c: 0 }, { x: 0.5, y: 0, z: 0.05, c: 1 }, { x: 0, y: 0, z: 1, c: 2 }, { x: 0, y: 1, z: 0.1, c: 3 }]) this.pile.add(P.makeCube(q));
    this.pile.position.set(0, FLOOR + 0.02, 0.9); this.pile.rotation.y = -0.5; this.pile.scale.setScalar(0.82);
    g.add(this.pile);
    g.visible = false;
    return g;
  }
  get tall() { return this.canvas.clientWidth < this.canvas.clientHeight * 0.8; }
  get small() { return this.tall || this.canvas.clientHeight < 520; } // 小屏上立体名字看不清，改用标签显示
  layoutLobby() {
    const tall = this.tall;
    this.pile.visible = tall;
    // 竖屏排成前后两排，动物能大一些
    this.heroes.forEach((h, i) => {
      const x = tall ? (i < 2 ? (i - 0.5) * 4.1 : (i - 3) * 2.32) : (i - 2) * (this.small ? 3.25 : 2.4);
      h.position.set(x, FLOOR, tall ? (i < 2 ? -2.6 : 5.2) : 4.9 - Math.abs(x) * 0.12); h.rotation.y = -x * 0.05; h.userData.name.visible = !this.small; h.scale.setScalar(tall ? (i < 2 ? 1.42 : 0.92) : this.small ? 1.12 : 0.96);
    });
    this.titleLetters.position.set(0, tall ? 6.7 : 6.1, tall ? -1.5 : 0.5);
    this.titleLetters.scale.setScalar(tall ? 1.5 : 2);
  }
  moveLobby() {
    const t = STILL.matches ? 0 : this.time;
    this.titleLetters.children.forEach((c, i) => { c.position.y = Math.sin(t * 1.8 + i * 0.8) * 0.06; c.rotation.set(-0.12, Math.sin(t * 1.1 + i * 0.7) * 0.16, Math.sin(t * 1.4 + i) * 0.04); });
    for (const h of this.heroes) {
      const u = h.userData, s = Math.sin(t * 2.6 + u.phase) * 0.022;
      u.animal.scale.set(1 - s, 1 + s, 1 - s);
      u.animal.rotation.y = Math.sin(t * 0.9 + u.phase) * 0.28;
      u.animal.position.y = 0.72 + Math.abs(Math.sin(u.hop * Math.PI * 2)) * 0.5;
    }
  }
  heroHop(id) {
    const u = this.heroes.find((h) => h.userData.id === id).userData;
    if (!u.hop) this.tween(620, (_, t) => { u.hop = t >= 1 ? 0 : t; });
  }
  // 动物在屏幕上的位置，给看不见的按钮定位
  heroBox(id) {
    const h = this.heroes.find((x) => x.userData.id === id), b = this.canvas.getBoundingClientRect();
    const px = (x, y, z) => { const v = h.localToWorld(new THREE.Vector3(x, y, z)).project(this.camera); return [((v.x + 1) / 2) * b.width, ((1 - v.y) / 2) * b.height]; };
    const [cx, top] = px(0, 2.45, 0), [, bottom] = px(0, 0, 1.1), [rx] = px(1.1, 0.5, 0);
    return { x: cx, top, bottom, half: rx - cx };
  }
  lobbyView(ms, insets) {
    const tall = this.tall, short = !tall && this.small;
    return this.goView({ pos: new THREE.Vector3(0, tall ? 11.5 : 6.6, 19), look: new THREE.Vector3(0, tall ? 1.5 : 2.2, 0), w: tall ? 4.5 : 7.2, h: tall ? 6 : short ? 5 : 5.6 }, ms, insets);
  }

  // 把一个模型单独拍成透明底的小图，用作界面图标和标题
  thumb(obj, { w = 128, h = 128, turn = -0.45, tilt = 0.3 } = {}) {
    const s = new THREE.Scene(), key = new THREE.DirectionalLight('#fff4e0', 2.6), holder = new THREE.Group();
    s.environment = this.scene.environment; s.environmentIntensity = 0.75;
    key.position.set(-3, 5, 6); s.add(key, new THREE.HemisphereLight('#ffffff', '#ffc9a0', 0.8), holder);
    holder.add(obj); holder.rotation.set(tilt, turn, 0); holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder, true), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
    const half = Math.max(z.y / 2, (z.x / 2) * (h / w)) * 1.04, cam = new THREE.OrthographicCamera((-half * w) / h, (half * w) / h, half, -half, 0.1, 60);
    cam.position.set(c.x, c.y, c.z + 20); cam.lookAt(c);
    const r = this.renderer, shadows = r.shadowMap.enabled;
    r.shadowMap.enabled = false; r.setRenderTarget(null); r.setPixelRatio(1); r.setSize(w * 2, h * 2, false); r.setClearColor(0, 0); r.render(s, cam);
    const cv = document.createElement('canvas');
    cv.width = w * 2; cv.height = h * 2; cv.getContext('2d').drawImage(this.canvas, 0, 0);
    obj.traverse((o) => o.geometry?.dispose());
    r.shadowMap.enabled = shadows; this.resize(); this.render();
    return cv.toDataURL();
  }

  spotView(spot) {
    const a = (spot * Math.PI) / 4 + HOME_YAW;
    const top = (Math.max(...[...this.cubes.keys()].map((k) => +k.split(',')[1])) + 1) * this.board.scale.y, h = 0.95 + top * 0.45;
    return { pos: new THREE.Vector3(Math.sin(a) * 6.4, 1.9, Math.cos(a) * 6.4), look: new THREE.Vector3(0, top * 0.45, 0), w: h * 1.27, h };
  }
  flyToSpot(spot, insets) {
    const v = this.spotView(spot), from = this.flash.intensity;
    this.flash.position.copy(v.pos);
    this.tween(1300, (k) => { this.flash.intensity = from + (FLASH - from) * k; });
    return this.goView(v, 1300, insets);
  }

  // 从某个脚印拍一张照片，返回 canvas
  snap(spot) {
    const hide = [this.toys, this.duck, this.monster, this.rig, this.lobby, this.gems, this.confetti, this.extras].filter((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const v = this.spotView(spot), W = 560, H = 440;
    const cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(v.h / v.pos.distanceTo(v.look))), W / H, 0.1, 100);
    cam.position.copy(v.pos); cam.lookAt(v.look);
    this.sky();
    const flash = this.flash.intensity;
    this.flash.position.copy(v.pos); this.flash.intensity = FLASH;
    this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false);
    this.renderer.shadowMap.needsUpdate = true;
    this.look.render(this.scene, cam, 6.4, { dof: false, halo: 1 });
    this.flash.intensity = flash;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    cv.getContext('2d').drawImage(this.canvas, 0, 0);
    hide.forEach((o) => (o.visible = true));
    this.renderer.shadowMap.needsUpdate = true;
    this.resize(); this.render();
    return cv;
  }

  // ---------- 积木 ----------

  setCubes(list, { drop = false } = {}) {
    for (const g of this.cubes.values()) { this.blocks.remove(g); g.userData.body.material.dispose(); }
    this.cubes.clear();
    const board = boardOf(list); this.board.scale.setScalar(board.scale); this.tabletop.userData.board(board);
    const jobs = [...list].sort((a, b) => a.y - b.y).map((q, i) => {
      const g = P.makeCube(q);
      this.cubes.set(key(q), g); this.blocks.add(g);
      if (!drop) return null;
      const y = g.position.y;
      g.position.y = y + 9;
      return this.tween(520, (k) => { g.position.y = y + 9 * (1 - k); }, { ease: ease.bounce, delay: i * 90 });
    });
    return Promise.all(jobs);
  }

  select(k) { for (const [id, g] of this.cubes) g.userData.rim.visible = id === k; }
  spotlight(keys) { // 只亮候选，其余变暗；null 恢复
    for (const [id, g] of this.cubes) g.userData.body.material.color.set(!keys || keys.includes(id) ? '#ffffff' : '#6d6470');
  }
  shake(k) {
    const g = this.cubes.get(k), x = g.userData.home.x;
    return this.tween(420, (_, t) => { g.position.x = x + Math.sin(t * 26) * 0.09 * (1 - t); });
  }
  hop(k) {
    const g = this.cubes.get(k), y = g.userData.home.y;
    return this.tween(620, (_, t) => { g.position.y = y + Math.abs(Math.sin(t * Math.PI * 2)) * 0.35 * (1 - t * 0.5); });
  }
  ghosts(list) {
    this.extras.clear();
    for (const q of list) { const g = P.makeGhost(); g.position.set(q.x, q.y + 0.5, q.z); this.extras.add(g); }
  }
  // 可以放下去的位置，能点
  showTargets(list) {
    this.targets.clear();
    for (const q of list) { const t = P.makeTarget(); t.position.set(q.x, q.y + 0.5, q.z); t.userData.key = key(q); this.targets.add(t); }
  }
  pop(k) {
    const g = this.cubes.get(k);
    return g ? this.tween(300, (e) => g.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * e)), { ease: ease.back }) : null;
  }
  rays(list) {
    this.extras.clear();
    for (const kind of ['back', 'side']) for (const q of new Map(list.map((g) => [onWall(g, kind), g])).values()) this.extras.add(P.makeRay(q, kind));
  }

  turnTo(yaw, ms = 1300) {
    const r = this.table.rotation, from = r.y;
    let d = (yaw - from) % (Math.PI * 2);
    if (d > Math.PI + 1e-6) d -= Math.PI * 2;
    if (d < -Math.PI - 1e-6) d += Math.PI * 2;
    return this.tween(ms, (k) => { r.y = from + d * k; });
  }

  async openGems(keys) {
    const v = this.view, h = v.h, y = v.look.y;
    this.tween(900, (e) => { v.h = h + (Math.max(h, 3.9) - h) * e; v.look.y = y + (1.45 - y) * e; this.project(); });
    await Promise.all(keys.map((k, i) => {
      const g = this.cubes.get(k), p = g.userData.home, gem = P.makeGem(), side = (i - (keys.length - 1) / 2) * (keys.length > 2 ? 1.5 : 2.1), yaw = this.table.rotation.y;
      const goal = new THREE.Vector3(side, 3.75, 0.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw); // 在镜头前左右排开
      const from = p.clone().multiplyScalar(this.board.scale.x);
      gem.position.copy(from); gem.scale.setScalar(0.2); this.gems.add(gem);
      return this.tween(900, (e, t) => {
        g.scale.setScalar(Math.max(0.001, 1 - t * 1.6));
        gem.position.lerpVectors(from, goal, e); gem.scale.setScalar(0.2 + e * 1.15);
      }, { ease: ease.out, delay: i * 260 });
    }));
    this.burst();
  }
  async closeGems(keys) {
    this.gems.clear();
    await Promise.all(keys.map((k) => this.tween(350, (e) => this.cubes.get(k).scale.setScalar(Math.max(0.001, e)), { ease: ease.back })));
  }

  // ---------- 脚印和怪兽 ----------

  showPads(list) {
    return Promise.all([...this.pads].map(([i, p]) => {
      const on = list.includes(i), from = p.scale.x;
      if (on) p.visible = true;
      p.userData.mark(false);
      return this.tween(380, (k) => p.scale.setScalar(Math.max(0.001, from + ((on ? 1 : 0) - from) * k)), { ease: on ? ease.back : ease.out, delay: on ? i * 40 : 0 })
        .then(() => { if (!on) p.visible = false; });
    }));
  }
  markPad(i) { for (const [k, p] of this.pads) p.userData.mark(k === i); }

  padWorld(i) {
    const a = (i * Math.PI) / 4 + HOME_YAW;
    return new THREE.Vector3(Math.sin(a) * PAD_R, FLOOR + 0.16, Math.cos(a) * PAD_R);
  }
  // 怪兽跳到某处；face 是它看的点
  monsterTo(pos, { ms = 520, height = 1.6, face = null } = {}) {
    const m = this.monster, from = m.position.clone();
    if (!m.visible) { from.copy(pos).setY(pos.y - 1.6); m.visible = true; }
    m.userData.ground = pos.y;
    const f = face ?? new THREE.Vector3(0, 0, 0), yaw = Math.atan2(f.x - pos.x, f.z - pos.z), y0 = m.rotation.y;
    let d = (yaw - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    return this.tween(ms, (k, t) => {
      m.position.lerpVectors(from, pos, k); m.position.y += Math.sin(t * Math.PI) * height; m.rotation.y = y0 + d * k;
    }, { ease: ease.line });
  }
  monsterToPad(i) { return this.monsterTo(this.padWorld(i)); }
  monsterRest() { // 站在前面的角落看着玩家
    const tall = this.canvas.clientWidth < this.canvas.clientHeight;
    const p = tall ? new THREE.Vector3(1.95, FLOOR, 3.9) : new THREE.Vector3(4.5, FLOOR, 1.6);
    return this.monsterTo(p, { face: new THREE.Vector3(...CAMERA) });
  }
  async monsterHide() {
    if (!this.monster.visible) return;
    const y = this.monster.position.y;
    await this.tween(260, (k) => { this.monster.position.y = y - 2.6 * k; });
    this.monster.visible = false;
  }

  // ---------- 透视灯 ----------

  dusk(on, ms = 700) {
    const from = this.dim, to = on ? 1 : 0;
    return this.tween(ms, (k) => {
      const d = (this.dim = from + (to - from) * k);
      this.hemi.color.lerpColors(...SKY, d); this.hemi.groundColor.lerpColors(...EARTH, d); this.sun.color.lerpColors(...BEAM, d);
      this.sun.intensity = LIGHT.sun * (1 - d * 0.76); this.hemi.intensity = LIGHT.hemi * (1 + d * 0.5); this.rim.intensity = LIGHT.rim * (1 - d * 0.3); this.scene.environmentIntensity = LIGHT.env * (1 - d * 0.6);
    });
  }
  raise(on) {
    const list = [...Object.values(this.walls), ...Object.values(this.lamps)], flash = this.flash.intensity;
    if (!on && flash) this.tween(500, (k) => { this.flash.intensity = flash * (1 - k); });
    return Promise.all(list.map((o, i) => {
      const from = o.position.y; o.visible = true;
      return this.tween(700, (k) => { o.position.y = from + ((on ? 0 : -6) - from) * k; }, { ease: on ? ease.back : ease.inOut, delay: i * 70 }).then(() => { o.visible = on; });
    }));
  }
  light(which, { cubes, gems, grid }) {
    for (const w of ['back', 'side']) {
      const lit = which === 'both' || which === w;
      this.walls[w].userData.paint({ cubes, gems, lit, grid });
      this.lamps[w].userData.light(lit);
    }
    // 灯照到积木上是近白色的光，不改变积木的颜色
    const a = HOME_YAW + (which === 'side' ? Math.PI / 2 : which === 'both' ? Math.PI / 4 : 0);
    this.flash.position.set(Math.sin(a) * 10, 4, Math.cos(a) * 10); this.flash.intensity = which ? 0.85 : 0;
  }

  // ---------- 帐篷 ----------

  tentDown() {
    this.tent.visible = true;
    return this.tween(850, (k) => { this.tent.position.y = 13 * (1 - k); }, { ease: ease.bounce });
  }
  tentUp() {
    return this.tween(800, (k) => { this.tent.position.y = 13 * k; }).then(() => { this.tent.visible = false; });
  }
  tentShake(ms = 1100) {
    return this.tween(ms, (_, t) => {
      const s = Math.sin(t * Math.PI);
      this.tent.rotation.z = Math.sin(t * 34) * 0.045 * s; this.tent.scale.set(1 + Math.sin(t * 40) * 0.03 * s, 1 - Math.sin(t * 40) * 0.03 * s, 1);
    });
  }

  // ---------- 彩纸 ----------

  makeConfetti() {
    const n = 150, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
    const colors = ['#ef3e36', '#ffc21a', '#1f7ae0', '#2fae4e', '#ff86b8', '#ffffff'];
    for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(colors[i % 6]));
    m.frustumCulled = false; m.visible = false;
    this.bits = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0 }));
    return m;
  }
  burst() { // 从画面左右两边往上喷，铺满整个画面
    const v = this.view, ahead = v.look.clone().sub(v.pos).normalize(), right = ahead.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), rnd = (a, b) => a + Math.random() * (b - a);
    this.confetti.visible = true; this.bitLife = 2.6;
    this.bits.forEach((b, i) => {
      const s = i % 12 < 6 ? 1 : -1;
      b.p.copy(v.look).addScaledVector(right, s * v.w * 0.95).addScaledVector(ahead, rnd(-1.6, 0.6)); b.p.y -= v.h * 0.5;
      b.v.copy(right).multiplyScalar(-s * rnd(0.2, 1.9) * v.w).addScaledVector(ahead, rnd(-1, 1)); b.v.y = v.h * rnd(2.4, 4);
      b.r.set(Math.random() * 6, Math.random() * 6, 0); b.s = rnd(4, 12);
    });
  }
  moveConfetti(dt) {
    if (!this.confetti.visible) return;
    if ((this.bitLife -= dt) <= 0) { this.confetti.visible = false; return; }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3().setScalar(Math.min(1, this.bitLife * 2));
    this.bits.forEach((b, i) => {
      b.v.y -= 12 * dt; b.v.multiplyScalar(1 - 1.2 * dt); b.p.addScaledVector(b.v, dt); b.r.x += b.s * dt; b.r.y += b.s * 0.7 * dt;
      this.confetti.setMatrixAt(i, m.compose(b.p, q.setFromEuler(b.r), s));
    });
    this.confetti.instanceMatrix.needsUpdate = true;
  }

  // ---------- 点击和拖动 ----------

  bindPointer() {
    const el = this.canvas, ray = new THREE.Raycaster();
    let start = null, moved = false;
    el.addEventListener('pointerdown', (e) => {
      if (start) return;
      start = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; moved = false;
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (start?.id !== e.pointerId) return;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 12) return;
      if (!moved && !this.free) this.onBlockedDrag?.();
      moved = true;
      if (this.free) {
        this.table.rotation.y += (e.clientX - start.lx) * 0.01;
        this.lift = THREE.MathUtils.clamp(this.lift - (e.clientY - start.ly) * 0.005, -0.75, 0.5);
      }
      start.lx = e.clientX; start.ly = e.clientY;
    });
    el.addEventListener('pointercancel', () => (start = null));
    el.addEventListener('pointerup', (e) => {
      if (start?.id !== e.pointerId) return;
      start = null;
      if (moved || !this.onTap) return;
      const b = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.camera);
      const near = (entries, get) => {
        let best = null;
        for (const [id, o] of entries) { const h = ray.intersectObject(get(o), false)[0]; if (h && (!best || h.distance < best.d)) best = { id, d: h.distance, h }; }
        return best;
      };
      const pad = near([...this.pads].filter(([, p]) => p.visible), (p) => p.userData.hit);
      const cube = near(this.cubes, (g) => g.userData.body);
      const target = near(this.targets.children.map((t) => [t.userData.key, t]), (t) => t);
      // 点在哪一面、圆台上哪一格：自己搭积木时用
      let normal = null, cell = null;
      if (cube) { const n = cube.h.face.normal.toArray(), i = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))); normal = [0, 0, 0]; normal[i] = Math.sign(n[i]); }
      this.table.updateMatrixWorld();
      const local = ray.ray.clone().applyMatrix4(this.table.matrixWorld.clone().invert());
      const p = local.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
      if (p && Math.abs(p.x) < 1.5 && Math.abs(p.z) < 1.5) cell = { x: Math.round(p.x) || 0, z: Math.round(p.z) || 0 };
      const onTarget = target && (!cube || target.d < cube.d + 0.02);
      this.onTap({ pad: pad?.id, cube: onTarget ? undefined : cube?.id, target: onTarget ? target.id : undefined, normal, cell });
    });
  }
}
