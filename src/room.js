// 玩具房间：地板、墙、窗、书架、铁轨和一地的玩具
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mesh, canvasTexture } from './props.js';
import { toy, wood, paint, cloth, plush, puff, metal, glow, material, bake } from './materials.js';

const Y = -0.55, WALL_Z = -15, TRACK = 8, PI = Math.PI;
const RED = '#d8443a', GOLD = '#f2b632', BLUE = '#2f7fc4', TEAL = '#2a93a6', GREEN = '#4fa65a', PURPLE = '#8458bd', CREAM = '#fff2da', PINK = '#ef8fae', ORANGE = '#ec8038', OAK = '#c98d52', PINE = '#e3b478', WALNUT = '#8a5633';

let s0 = 7;
const rnd = (a = 0, b = 1) => { s0 = (s0 * 16807) % 2147483647; return a + (b - a) * (s0 / 2147483647); };
const V = (...a) => new THREE.Vector3(...a);
const round = (r) => (r > 0.8 ? 40 : r > 0.4 ? 28 : r > 0.18 ? 18 : r > 0.08 ? 12 : 8); // 小零件不用那么圆
const as = (m) => (typeof m === 'string' ? toy(m) : m);
const box = (w, h, d, m, pos, r = 0.06, opt) => mesh(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 1.6 && r > 0.05 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), as(m), pos, opt);
const cyl = (a, b, h, m, pos, opt = {}) => mesh(new THREE.CylinderGeometry(a, b, h, opt.seg ?? round(Math.max(a, b))), as(m), pos, opt);
const sph = (r, m, pos, scale, opt = {}) => { const n = opt.seg ?? round(r * Math.max(...(scale ?? [1]))); return mesh(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), as(m), pos, { scale, ...opt }); };
const ring = (r, t, m, pos, opt = {}) => mesh(new THREE.TorusGeometry(r, t, Math.min(opt.t ?? 10, t < 0.06 ? 6 : 18), opt.seg ?? Math.min(48, round(r) + 10), opt.arc ?? PI * 2), as(m), pos, opt);
const tube = (pts, r, m, opt = {}) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), opt.seg ?? 28, r, r < 0.05 ? 5 : 8), as(m), [0, 0, 0], opt);
const slab = (pts, d, m, pos, opt = {}) => mesh(new THREE.ExtrudeGeometry(pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: d, bevelThickness: opt.b ?? 0.03, bevelSize: opt.b ?? 0.03, bevelSegments: 2, curveSegments: 12 }), as(m), pos, opt);
const lathe = (pts, m, pos, seg = 40) => mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), as(m), pos);
const at = (o, x, y, z, ry = 0, k = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(k); return o; };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
const FLAT = { rot: [PI / 2, 0, 0] };

// 很多个同样的小零件，一次画完
function many(geo, mat, items, cast = false) {
  const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D();
  items.forEach(({ p, s = [1, 1, 1], c = '#ffffff', r = [0, 0, 0] }, i) => { o.position.set(...p); o.rotation.set(...r); o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(c)); });
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
const boxes = (items, kind = 'plastic', cast = false, r = 0.06) => many(new RoundedBoxGeometry(1, 1, 1, 1, r), material(kind, '#ffffff'), items, cast);

function starShape(r, k = 0.5, n = 5) { return new THREE.Shape(Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r * k : r, a = (i * PI) / n + PI / 2; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); })); }
function pathStar(c, x, y, r, k = 0.45) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * k : r, a = (i * PI) / 5 - PI / 2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

// ---------- 地面 ----------

function planks() {
  const N = 2048, rows = 10, H = N / rows, boards = [];
  for (let i = 0; i < rows; i++) { const off = rnd(0, 700); for (let k = -1; k < 3; k++) boards.push([off + k * 1024, i * H, 1024, rnd(), rnd(0, 1e4) | 0]); }
  const grain = (c, dark, light) => {
    for (const [x, y, w, , id] of boards) {
      c.save(); c.beginPath(); c.rect(x, y, w, H); c.clip(); s0 = id + 11;
      for (let l = 0; l < 46; l++) { // 顺着木板的木纹
        const yy = y + rnd(0, H), a = rnd(4, 20), b = rnd(0, 6);
        c.strokeStyle = l % 3 ? dark(rnd(0.05, 0.24)) : light(rnd(0.05, 0.2)); c.lineWidth = rnd(0.8, 3.4);
        c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + w * 0.3, yy + a * Math.sin(b), x + w * 0.65, yy - a * Math.cos(b), x + w, yy + rnd(-6, 6)); c.stroke();
      }
      if (id % 3 === 0) for (let k = 5; k > 0; k--) { c.strokeStyle = dark(0.14); c.lineWidth = 2.5; c.beginPath(); c.ellipse(x + 280 + (id % 400), y + H * 0.5, k * 11, k * 5.5, 0.05, 0, 7); c.stroke(); } // 木节
      c.restore();
    }
  };
  const tones = ['#c68f59', '#bd8450', '#d09a63', '#b97f4c', '#cb9560', '#c28a55'];
  const color = canvasTexture(N, N, (c) => {
    for (const [x, y, w, t] of boards) { c.fillStyle = tones[(t * 6) | 0]; c.fillRect(x, y, w, H); }
    grain(c, (a) => `rgba(104,56,22,${a})`, (a) => `rgba(255,222,172,${a})`);
    for (const [x, y, w] of boards) { c.fillStyle = 'rgba(62,30,14,.75)'; c.fillRect(x, y, w, 4); c.fillRect(x, y, 4, H); c.fillStyle = 'rgba(255,226,180,.3)'; c.fillRect(x + 4, y + 4, w, 3); }
  });
  const height = canvasTexture(1024, 1024, (c) => {
    c.scale(0.5, 0.5); c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, N, N);
    grain(c, (a) => `rgba(60,60,60,${a})`, (a) => `rgba(255,255,255,${a})`);
    for (const [x, y, w] of boards) { c.fillStyle = '#202020'; c.fillRect(x, y, w, 7); c.fillRect(x, y, 7, H); }
  });
  height.colorSpace = THREE.NoColorSpace;
  for (const t of [color, height]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.4, 4.4); }
  return new THREE.MeshPhysicalMaterial({ map: color, bumpMap: height, bumpScale: 1.6, roughness: 0.6, clearcoat: 0.08, clearcoatRoughness: 0.4 });
}

function floorAndRug() {
  const spin = (c, n, f) => { for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * PI * 2); f(i); c.restore(); } };
  // 花纹每 45 度重复一次，从哪个脚印看都一样，不会泄露照片的方向
  const rug = canvasTexture(2048, 2048, (c) => {
    c.translate(1024, 1024);
    const disc = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
    disc(1030, '#8a3a35'); disc(985, '#e9d0ac'); disc(962, '#9c4742');
    spin(c, 48, () => { c.fillStyle = '#e9d0ac'; c.beginPath(); c.arc(0, -962, 40, 0, PI); c.fill(); });
    spin(c, 24, () => { c.fillStyle = '#dda548'; pathStar(c, 0, -835, 34); });
    spin(c, 24, () => { c.rotate(PI / 24); c.fillStyle = '#e9d0ac'; c.beginPath(); c.arc(0, -835, 13, 0, 7); c.fill(); });
    disc(748, '#e9d0ac'); disc(732, '#8a3a35'); disc(716, '#ab665b');
    spin(c, 32, () => { c.fillStyle = 'rgba(233,208,172,.8)'; c.beginPath(); c.ellipse(0, -650, 13, 34, 0, 0, 7); c.fill(); });
    disc(585, '#964540');
    c.globalAlpha = 0.09; for (let r = 6; r < 1024; r += 9) { c.strokeStyle = r % 2 ? '#4b130d' : '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } // 一圈圈的编织纹
  });
  const down = { rot: [-PI / 2, 0, 0], cast: false };
  // 木纹有方向，会泄露照片是从哪边拍的，所以单独拿出来，拍照时换成纯色地面
  const oak = mesh(new THREE.PlaneGeometry(80, 80), planks(), [0, Y - 0.02, 0], down);
  const plain = group(
    mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#c98f59', roughness: 0.8 }), [0, Y - 0.045, 0], down),
    mesh(new THREE.CylinderGeometry(6.05, 6.05, 0.06, 96), cloth('#8c372f'), [0, Y - 0.022, 0], { cast: false }),
    mesh(new THREE.CircleGeometry(6, 96), cloth('#ffffff', { map: rug }), [0, Y + 0.011, 0], down));
  const rope = new THREE.SphereGeometry(1, 8, 6); // 编绳边
  plain.add(many(rope, cloth('#ffffff'), Array.from({ length: 192 }, (_, i) => { const a = (i / 192) * PI * 2; return { p: [Math.sin(a) * 6.06, Y + 0.03, Math.cos(a) * 6.06], s: [0.19, 0.07, 0.075], r: [0, a + 0.42, 0], c: i % 2 ? '#ecd6b2' : '#cf9f5c' }; })));
  return { oak, plain };
}

// 物件脚下的一圈软影子，让东西稳稳“坐”在地上
function contact(list) {
  const t = canvasTexture(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(48,18,10,.62)'); g.addColorStop(0.55, 'rgba(48,18,10,.3)'); g.addColorStop(1, 'rgba(48,18,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const m = many(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), list.map(([x, z, w, d = w, r = 0]) => ({ p: [x, Y + 0.012, z], s: [w * 2, 1, d * 2], r: [0, r, 0] })));
  m.receiveShadow = false;
  return m;
}

// ---------- 墙和窗 ----------

function walls() {
  const paper = canvasTexture(1024, 1024, (c) => {
    c.fillStyle = '#3f8f9e'; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,40,60,.05)'; c.fillRect(i * 64, 0, 64, 1024); }
    const moon = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0.6, PI * 2 - 0.6); c.arc(x + r * 0.55, y, r * 0.72, PI * 2 - 1.2, 1.2, true); c.fill(); };
    const cloud = (x, y, r) => { for (const [a, b, k] of [[-1.1, 0.2, 0.7], [0, -0.25, 1], [1.1, 0.2, 0.7]]) { c.beginPath(); c.arc(x + a * r, y + b * r, r * k, 0, 7); c.fill(); } };
    c.fillStyle = '#6fb3bd';
    pathStar(c, 256, 200, 46); pathStar(c, 768, 712, 46); moon(768, 200, 46); moon(256, 712, 46);
    c.fillStyle = '#5aa3b0'; cloud(512, 456, 34); cloud(0, 456, 34); cloud(1024, 456, 34); cloud(512, 968, 34); cloud(0, 968, 34); cloud(1024, 968, 34);
    c.fillStyle = '#e9c66c'; for (const [x, y] of [[128, 330], [640, 330], [384, 590], [896, 590], [128, 850], [640, 850], [384, 80], [896, 80]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
  });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping; paper.repeat.set(7, 3.5);
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92 });
  const one = (w, x, z, ry) => {
    const n = Math.floor(w / 2), t = group(
      box(w, 2.7, 0.2, paint('#f7e6cb'), [0, Y + 1.35, 0.1], 0.02, { cast: false }), box(w, 0.16, 0.46, paint(CREAM), [0, Y + 2.8, 0.22], 0.06), box(w, 0.12, 0.32, paint(CREAM), [0, Y + 2.62, 0.18], 0.05),
      box(w, 0.62, 0.34, paint(CREAM), [0, Y + 0.31, 0.2], 0.05), box(w, 0.12, 0.42, paint(CREAM), [0, Y + 0.68, 0.2], 0.05));
    const frames = [];
    for (let i = 0; i < n; i++) { // 护墙板：每格一圈线条加一块凸起的芯板
      const cx = -w / 2 + (i + 0.5) * (w / n), W = 1.62, H = 1.44, cy = Y + 1.68;
      frames.push({ p: [cx, cy + H / 2, 0.23], s: [W, 0.09, 0.1], c: CREAM }, { p: [cx, cy - H / 2, 0.23], s: [W, 0.09, 0.1], c: CREAM }, { p: [cx - W / 2, cy, 0.23], s: [0.09, H, 0.1], c: CREAM }, { p: [cx + W / 2, cy, 0.23], s: [0.09, H, 0.1], c: CREAM }, { p: [cx, cy, 0.21], s: [W - 0.32, H - 0.32, 0.1], c: '#ffeed2' });
    }
    return at(group(mesh(new THREE.PlaneGeometry(w, 22), mat, [0, 11 + Y, 0], { cast: false }), bake(t), boxes(frames, 'paint')), x, 0, z, ry);
  };
  g.add(one(44, 0, WALL_Z, 0), one(44, -20, 0, PI / 2), one(44, 20, 0, -PI / 2));
  return g;
}

// 有褶子的窗帘：腰上系一根带子
function curtain(side) {
  const geo = new THREE.PlaneGeometry(2.5, 6.4, 64, 14), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 2.5 + 0.5, y = p.getY(i), tie = Math.exp(-((y + 1.1) ** 2) / 1.6), w = 1 - 0.55 * tie;
    const out = side > 0 ? 1 - (1 - x) * w : x * w; // 往外侧收
    p.setXYZ(i, (out - 0.5) * 2.5, y, (Math.sin(x * 34) * 0.13 + Math.sin(x * 13 + y * 0.4) * 0.07) * (1 - 0.35 * tie));
  }
  geo.computeVertexNormals();
  const c = mesh(geo, cloth('#eeb140', { side: THREE.DoubleSide }), [side * 3.25, 0.05, 0.62]);
  const band = ring(0.62, 0.09, cloth(RED), [side * 3.98, -1.05, 0.62], { scale: [1, 1, 0.5], rot: [PI / 2, 0, side * 0.12] });
  return group(c, band, sph(0.13, metal(GOLD), [side * 4.5, -1.02, 0.68]));
}

function windowFrame() {
  const sky = canvasTexture(1024, 1024, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 1024); s.addColorStop(0, '#5db7ea'); s.addColorStop(0.65, '#c9ecfb'); s.addColorStop(1, '#fff3d6');
    c.fillStyle = s; c.fillRect(0, 0, 1024, 1024);
    const sun = c.createRadialGradient(800, 200, 40, 800, 200, 330); sun.addColorStop(0, '#fffbe6'); sun.addColorStop(0.28, 'rgba(255,240,170,.75)'); sun.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = sun; c.fillRect(0, 0, 1024, 1024); c.fillStyle = '#fffdf0'; c.beginPath(); c.arc(800, 200, 74, 0, 7); c.fill();
    for (const [x, y, k] of [[240, 280, 1], [620, 470, 0.7], [120, 560, 0.55]]) for (const [a, b, r] of [[-80, 10, 48], [-26, -22, 64], [40, -14, 58], [92, 14, 42], [0, 20, 60]]) {
      const g = c.createRadialGradient(x + a * k, y + b * k - 14, 4, x + a * k, y + b * k, r * k); g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, 'rgba(255,255,255,.92)'); g.addColorStop(1, 'rgba(238,246,252,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x + a * k, y + b * k, r * k, 0, 7); c.fill();
    }
    for (const [y, col, f, h] of [[770, '#a9d8a8', 0.006, 46], [850, '#7cc07a', 0.009, 38], [930, '#57a55c', 0.013, 28]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 1024); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, y + Math.sin(x * f + y) * h); c.lineTo(1024, 1024); c.fill(); }
    s0 = 99; for (let i = 0; i < 16; i++) { const x = rnd(0, 1024), y = rnd(840, 960), r = rnd(18, 36); c.fillStyle = '#7a5232'; c.fillRect(x - 4, y, 8, r); c.fillStyle = i % 2 ? '#3f8f4e' : '#4fa65a'; c.beginPath(); c.arc(x, y - r * 0.4, r, 0, 7); c.arc(x - r * 0.6, y, r * 0.7, 0, 7); c.arc(x + r * 0.6, y, r * 0.7, 0, 7); c.fill(); }
  });
  const view = new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.35, 1.32, 1.25) }), w = () => paint('#fffaf0');
  const g = group(
    box(6.3, 0.42, 0.5, w(), [0, 2.65, 0.2]), box(6.8, 0.2, 0.62, w(), [0, 2.92, 0.24]), box(6.3, 0.3, 0.5, w(), [0, -2.55, 0.2]), box(7, 0.2, 1.3, w(), [0, -2.72, 0.55]), box(6.5, 0.3, 0.3, w(), [0, -2.98, 0.18]),
    box(0.2, 5, 0.26, w(), [0, 0, 0.2]), box(5.6, 0.16, 0.26, w(), [0, 0.5, 0.2]), box(0.12, 5, 0.2, w(), [-1.4, 0, 0.18]), box(0.12, 5, 0.2, w(), [1.4, 0, 0.18]),
    cyl(0.1, 0.1, 9.4, wood(WALNUT), [0, 3.32, 0.66], { rot: [0, 0, PI / 2] }));
  for (const s of [-1, 1]) {
    g.add(box(0.42, 5.4, 0.5, w(), [s * 2.95, 0, 0.2]), sph(0.24, wood(WALNUT), [s * 4.75, 3.32, 0.66]), box(0.12, 0.5, 0.6, metal(GOLD), [s * 4.2, 3.32, 0.36]));
    for (let i = 0; i < 8; i++) g.add(ring(0.16, 0.03, metal(GOLD), [s * (2.15 + i * 0.32), 3.3, 0.66], { rot: [0, PI / 2, 0], seg: 20, t: 8 }));
  }
  // 窗台：两盆花、一只陶瓷猫
  const pot = (x, c, bloom) => {
    g.add(lathe([[0, 0], [0.24, 0], [0.34, 0.46], [0.4, 0.46], [0.4, 0.6], [0.33, 0.6], [0.3, 0.52], [0, 0.52]], toy(c), [x, -2.62, 0.72], 28));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; g.add(sph(0.17, toy(i % 2 ? '#4d9a50' : '#67b45f'), [x + Math.cos(a) * 0.24, -1.92 + (i % 3) * 0.12, 0.72 + Math.sin(a) * 0.2], [0.5, 1.7, 0.28], { rot: [Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.7], seg: 12 })); }
    for (const [dx, dy, dz] of [[0, 0.52, 0.06], [-0.24, 0.3, 0.14], [0.25, 0.36, 0.1]]) { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; g.add(sph(0.075, toy(bloom), [x + dx + Math.cos(a) * 0.1, -1.85 + dy + Math.sin(a) * 0.1, 0.8 + dz], [1, 1, 0.5], { seg: 10 })); } g.add(sph(0.065, toy(GOLD), [x + dx, -1.85 + dy, 0.85 + dz], undefined, { seg: 10 })); }
  };
  pot(-1.75, RED, PINK); pot(1.7, BLUE, '#fff6e8');
  const out = group(mesh(new THREE.PlaneGeometry(5.6, 5), view, [0, 0, 0.06], { cast: false, receive: false }), bake(g), curtain(-1), curtain(1));
  // 帘头：一排扇贝边
  const val = new THREE.Shape(); val.moveTo(-4.6, 0); for (let i = 0; i < 12; i++) val.absarc(-4.6 + (i + 0.5) * (9.2 / 12), 0, 9.2 / 24, PI, 0, false); val.lineTo(4.6, 0.55); val.lineTo(-4.6, 0.55);
  out.add(slab(val, 0.05, cloth(RED), [0, 2.95, 0.98]));
  return out;
}

// 从高处斜照下来的几道阳光
function sunbeams() {
  const t = canvasTexture(256, 256, (c) => {
    const im = c.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 255, v = y / 255, a = Math.sin(u * PI) ** 1.6 * (0.6 + 0.4 * Math.sin(u * 31) * Math.sin(u * 13 + 1)) * Math.min(1, v * 5) * (1 - v) ** 1.1; im.data.set([255, 255, 255, a * 255], (y * 256 + x) * 4); }
    c.putImageData(im, 0, 0);
  });
  const g = new THREE.Group();
  for (const [x, z, w, o] of [[-7.2, -9.5, 3.6, 0.3], [-2.4, -10.5, 2.8, 0.2], [2.6, -9.8, 3.2, 0.22]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17), new THREE.MeshBasicMaterial({ map: t, color: '#ffdf9e', transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(x, 6.6, z); m.rotation.z = 0.52; m.renderOrder = 2; g.add(m);
  }
  return g;
}

function dust() {
  const n = 110, p = new Float32Array(n * 3); s0 = 321;
  for (let i = 0; i < n; i++) p.set([rnd(-11, 9), rnd(0, 9), rnd(-12, 1)], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const dot = canvasTexture(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  return new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: 0.09, color: '#ffe9bd', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
}

function buntingAndLights() {
  const g = new THREE.Group(), colors = [RED, GOLD, CREAM, PURPLE, GREEN, ORANGE], bulbs = [], tri = [[-0.52, 0], [0.52, 0], [0, -1.1]];
  for (const [n, [x0, x1]] of [[-19, -6.4], [-6.4, 6.4], [6.4, 19]].entries()) {
    const line = (y, sag, z) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [x0 + (x1 - x0) * t, y - Math.sin(t * PI) * sag, z]; });
    const a = line(12.4, 1.5, 0.5), b = line(12.9, 2.6, 0.75);
    g.add(tube(a, 0.045, cloth(CREAM), { cast: false }), tube(b, 0.028, toy('#4a3a2c'), { cast: false }));
    a.slice(1, -1).forEach(([x, y, z], i) => {
      g.add(slab(tri, 0.02, cloth(colors[(i + n * 2) % 6]), [x, y, z + 0.03], { b: 0.015, rot: [0.05, 0, (rnd() - 0.5) * 0.12] }));
      g.add(sph(0.09, cloth(CREAM), [x, y - 0.45, z + 0.08], [1, 1, 0.3], { cast: false, seg: 10 }));
    });
    b.slice(1, -1).forEach(([x, y, z], i) => bulbs.push({ p: [x, y - 0.18, z], s: [0.13, 0.17, 0.13], c: ['#ffd27a', '#ffb0a0', '#ffe9b0', '#a8e6ff'][i % 4] }));
  }
  bake(g);
  const lit = many(new THREE.SphereGeometry(1, 14, 10), glow('#ffffff', 2.6), bulbs); g.add(lit);
  return g;
}

function picture(color, draw) {
  const t = canvasTexture(256, 256, draw);
  return group(bake(group(box(2.5, 2.5, 0.16, wood(color), [0, 0, 0], 0.05), box(2.7, 0.24, 0.3, wood(color), [0, 1.24, 0.05], 0.08), box(2.7, 0.24, 0.3, wood(color), [0, -1.24, 0.05], 0.08), box(0.24, 2.7, 0.3, wood(color), [-1.24, 0, 0.05], 0.08), box(0.24, 2.7, 0.3, wood(color), [1.24, 0, 0.05], 0.08), box(2.2, 2.2, 0.08, paint(CREAM), [0, 0, 0.08], 0.02))),
    mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), [0, 0, 0.13], { cast: false }));
}
const crayon = (bg, f) => (c) => { // 小朋友的蜡笔画
  c.fillStyle = bg; c.fillRect(0, 0, 256, 256); c.lineCap = c.lineJoin = 'round'; s0 = 55;
  f((col, w, pts) => { for (let k = 0; k < 3; k++) { c.strokeStyle = col; c.globalAlpha = 0.6; c.lineWidth = w; c.beginPath(); for (const [x, y] of pts) c.lineTo(x + rnd(-2, 2), y + rnd(-2, 2)); c.stroke(); } c.globalAlpha = 1; }, c);
};
const arc = (x, y, r, a = 0, b = 6.4) => Array.from({ length: 22 }, (_, i) => { const t = a + ((b - a) * i) / 21; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
const PICTURES = [
  [WALNUT, crayon('#fff8e6', (l) => { l('#f2a51f', 10, arc(128, 118, 44)); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; l('#f2b632', 8, [[128 + Math.cos(a) * 62, 118 + Math.sin(a) * 62], [128 + Math.cos(a) * 88, 118 + Math.sin(a) * 88]]); } l('#d8443a', 6, arc(128, 122, 20, 0.3, 2.8)); l('#5b3a2a', 7, [[112, 104], [112, 110]]); l('#5b3a2a', 7, [[144, 104], [144, 110]]); })],
  [OAK, crayon('#eaf6fb', (l) => { l('#4fa65a', 14, [[10, 214], [80, 206], [160, 214], [246, 206]]); l('#d8443a', 9, [[60, 130], [128, 70], [196, 130]]); l('#8a5633', 9, [[74, 130], [74, 206], [182, 206], [182, 130], [74, 130]]); l('#2f7fc4', 8, [[112, 206], [112, 164], [144, 164], [144, 206]]); l('#f2b632', 9, arc(218, 44, 18)); })],
  [WALNUT, crayon('#fff1ee', (l) => { l('#8458bd', 9, arc(128, 140, 52)); l('#8458bd', 9, [[88, 104], [80, 58], [112, 92]]); l('#8458bd', 9, [[168, 104], [176, 58], [144, 92]]); l('#3a2a3a', 8, [[108, 132], [108, 138]]); l('#3a2a3a', 8, [[148, 132], [148, 138]]); l('#ef8fae', 7, arc(128, 152, 14, 0.2, 2.9)); for (const s of [-1, 1]) for (const d of [-8, 6]) l('#8a5633', 4, [[128 + s * 34, 154 + d * 0.4], [128 + s * 78, 150 + d]]); })],
];

// ---------- 家具和玩具 ----------

function robot() {
  const r = new THREE.Group(), steel = () => metal('#9fbccb'), dark = () => metal('#5d7f92');
  r.add(box(0.95, 0.92, 0.7, steel(), [0, 0.78, 0], 0.12), box(0.8, 0.62, 0.62, steel(), [0, 1.6, 0], 0.14), cyl(0.12, 0.12, 0.14, dark(), [0, 1.26, 0]), cyl(0.025, 0.025, 0.24, dark(), [0, 2.0, 0]), sph(0.09, RED, [0, 2.14, 0]), box(0.56, 0.4, 0.06, toy('#20414f'), [0, 0.86, 0.35], 0.04), ring(0.09, 0.03, GOLD, [0.14, 0.86, 0.39], { seg: 18 }), box(0.18, 0.05, 0.04, toy('#ff8a6b'), [-0.13, 0.92, 0.39], 0.02), box(0.18, 0.05, 0.04, toy('#7be0a0'), [-0.13, 0.81, 0.39], 0.02), box(0.42, 0.06, 0.05, toy('#20414f'), [0, 1.44, 0.31], 0.02));
  for (const s of [-1, 1]) r.add(cyl(0.13, 0.13, 0.08, dark(), [s * 0.18, 1.66, 0.31], FLAT), cyl(0.12, 0.12, 0.16, dark(), [s * 0.44, 1.6, 0], { rot: [0, 0, PI / 2] }), sph(0.15, dark(), [s * 0.56, 1.08, 0]), cyl(0.1, 0.1, 0.55, steel(), [s * 0.62, 0.76, 0.06], { rot: [-0.2, 0, s * 0.12] }), ring(0.11, 0.05, GOLD, [s * 0.66, 0.42, 0.14], { arc: 4.6, rot: [0, PI / 2, 1] }), box(0.3, 0.3, 0.46, dark(), [s * 0.24, 0.16, 0.04], 0.07));
  return r;
}
function globe() {
  const g = group(cyl(0.44, 0.5, 0.1, wood(WALNUT), [0, 0.05, 0]), cyl(0.07, 0.16, 0.2, metal(GOLD), [0, 0.18, 0]), sph(0.6, toy('#3f97c9'), [0, 0.95, 0]), ring(0.72, 0.04, metal(GOLD), [0, 0.95, 0], { arc: PI * 1.12, rot: [0, 0, -PI * 0.55] }), sph(0.06, metal(GOLD), [0.1, 1.66, 0]));
  for (const [a, b, sx, sy] of [[0.3, 0.35, 0.3, 0.2], [-0.5, 0.1, 0.2, 0.32], [0.75, -0.25, 0.22, 0.26], [-0.9, 0.55, 0.26, 0.14], [0.1, -0.6, 0.2, 0.12]]) g.add(sph(1, toy('#62ad63'), [Math.sin(a) * Math.cos(b) * 0.5, 0.95 + Math.sin(b) * 0.5, Math.cos(a) * Math.cos(b) * 0.5], [sx, sy, 0.14], { rot: [-b, a, 0, 'YXZ'], seg: 16 }));
  return g;
}

function shelf() {
  const g = new THREE.Group(), W = 6.4, H = 7.4;
  g.add(box(W, H, 0.14, wood('#b98350'), [0, H / 2, -0.62], 0.02), box(W + 0.7, 0.24, 1.7, wood(OAK), [0, H + 0.02, 0.02]), box(W + 0.3, 0.3, 1.5, wood(OAK), [0, 0.12, 0]));
  for (const s of [-1, 1]) g.add(box(0.26, H, 1.4, wood(OAK), [(s * W) / 2, H / 2, 0]), box(0.34, 0.5, 0.2, wood(OAK), [(s * W) / 2, H - 0.3, 0.66], 0.08));
  for (let i = 1; i < 3; i++) g.add(box(W, 0.2, 1.4, wood(OAK), [0, 0.15 + i * 2.4, 0]));
  const colors = ['#c8473c', '#e3a933', '#2f8a9c', '#4b9656', '#7650ad', '#d97c98', '#d9743a', '#35608f', '#efe0c2'], books = [], bands = [];
  const row = (y, from, to, k) => {
    let x = from, i = k;
    while (x < to) {
      const w = 0.25 + ((i * 37) % 5) * 0.055, h = 1.25 + ((i * 53) % 7) * 0.09, d = 0.92 + ((i * 29) % 4) * 0.05, z = 0.06 + ((i * 17) % 3) * 0.03, lean = (i * 7) % 11 === 0 ? 0.07 : 0;
      books.push({ p: [x + w / 2, y + h / 2, z], s: [w * 0.95, h, d], c: colors[(i * 5) % 9], r: [0, 0, lean] });
      for (const f of i % 2 ? [0.2, 0.8] : [0.5, 0.86]) bands.push({ p: [x + w / 2 - lean * h * (f - 0.5), y + h * f, z], s: [w * 0.98, 0.05, d * 1.015], c: '#f0cf7e', r: [0, 0, lean] });
      x += w + lean * 0.8; i++;
    }
  };
  row(0.28, -3, -0.35, 1); row(2.66, 0.2, 2.9, 7); row(5.06, -3, -0.9, 12);
  // 藤编篮、存钱罐、小台灯
  const basket = new THREE.Group();
  for (let i = 0; i < 7; i++) basket.add(ring(0.62 + i * 0.022, 0.075, wood(i % 2 ? '#c9985e' : '#b5834b'), [0, 0.08 + i * 0.13, 0], { ...FLAT, scale: [1.25, 1, 1], t: 8 }));
  for (const [x, z, c] of [[-0.35, 0, RED], [0.3, 0.1, GOLD], [0, -0.15, BLUE], [0.05, 0.25, GREEN]]) basket.add(sph(0.33, c, [x, 0.92, z]));
  const pig = group(sph(0.42, PINK, [0, 0.48, 0], [1.2, 1, 1]), cyl(0.15, 0.17, 0.14, toy('#e57d9d'), [0.5, 0.5, 0], { rot: [0, 0, PI / 2] }), box(0.2, 0.02, 0.05, toy('#6b2f45'), [0, 0.9, 0], 0.01));
  for (const s of [-1, 1]) pig.add(mesh(new THREE.ConeGeometry(0.1, 0.18, 12), toy('#e57d9d'), [0.28, 0.9, s * 0.2], { rot: [s * 0.4, 0, -0.3] }), sph(0.035, '#2b1730', [0.44, 0.62, s * 0.14]), cyl(0.09, 0.09, 0.2, toy('#e57d9d'), [0.24, 0.1, s * 0.2]), cyl(0.09, 0.09, 0.2, toy('#e57d9d'), [-0.24, 0.1, s * 0.2]));
  g.add(at(robot(), 1.55, 0.27, 0.08), at(globe(), -1.75, 2.66, 0.1), at(basket, 0.2, 0.27, 0.1, 0, 0.68), at(pig, 2.35, 5.06, 0.15, -1.1), at(teddy(), 0.8, 5.06, 0.05, 0.1, 0.58));
  bake(g);
  g.add(boxes(books, 'cloth', false, 0.05), boxes(bands, 'metal', false, 0.02));
  // 书架顶上的月亮灯
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.72, 0.55, PI * 2 - 0.55); moon.absarc(0.42, 0, 0.5, PI * 2 - 0.85, 0.85, true);
  g.add(mesh(new THREE.ExtrudeGeometry(moon, { depth: 0.14, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 4 }), glow('#ffd98a', 1.7), [-1.6, H + 0.95, 0.1], { cast: false, rot: [0, 0, 0.3] }));
  return g;
}

function teddy() {
  const g = new THREE.Group(), b = () => plush('#b9783f'), l = () => plush('#ecc894'), ink = '#24140f';
  g.add(sph(0.85, b(), [0, 0.86, 0], [1, 1.08, 0.92], { seg: 40 }), sph(0.58, l(), [0, 0.82, 0.4], [1, 1.08, 0.72], { seg: 32 }), sph(0.74, b(), [0, 2.1, 0.05], [1.06, 0.98, 0.98], { seg: 40 }), sph(0.34, l(), [0, 1.93, 0.63], [1.16, 0.84, 0.82], { seg: 28 }), sph(0.11, toy(ink), [0, 2.07, 0.92], [1.35, 0.9, 0.8]));
  g.add(tube([[0, 2.0, 0.94], [0, 1.9, 0.945], [-0.12, 1.83, 0.9]], 0.018, toy(ink), { seg: 12, cast: false }), tube([[0, 1.9, 0.945], [0.12, 1.83, 0.9]], 0.018, toy(ink), { seg: 8, cast: false }));
  g.add(tube([[0, 1.36, 0.92], [0.02, 0.9, 1.0], [0, 0.42, 0.86]], 0.014, toy('#a5713e'), { seg: 16, cast: false })); // 肚子上的缝线
  for (let i = 0; i < 5; i++) g.add(box(0.14, 0.02, 0.02, toy('#a5713e'), [0.012, 0.56 + i * 0.16, 0.99 - Math.abs(i - 2) * 0.03], 0.008, { cast: false }));
  for (const s of [-1, 1]) {
    g.add(sph(0.29, b(), [s * 0.56, 2.68, 0], [1, 1, 0.7]), sph(0.18, l(), [s * 0.56, 2.67, 0.15], [1, 1, 0.5]), sph(0.085, toy(ink, { roughness: 0.08, clearcoat: 1 }), [s * 0.29, 2.24, 0.7]), sph(0.026, glow('#ffffff', 1), [s * 0.29 + 0.03, 2.28, 0.775], undefined, { cast: false, seg: 8 }));
    g.add(sph(0.3, b(), [s * 0.88, 1.12, 0.28], [0.85, 1.6, 0.85], { rot: [-0.6, 0, s * 0.65] }), sph(0.38, b(), [s * 0.56, 0.3, 0.75], [0.95, 0.95, 1.4]), sph(0.23, l(), [s * 0.58, 0.32, 1.22], [1, 1, 0.35]));
    for (const [x, y] of [[-0.12, 0.13], [0, 0.18], [0.12, 0.13]]) g.add(sph(0.05, l(), [s * 0.58 + x, 0.42 + y, 1.21], [1, 1, 0.4], { seg: 10 }));
    g.add(sph(0.25, cloth(RED), [s * 0.26, 1.46, 0.68], [1.1, 0.75, 0.42], { rot: [0, 0, s * 0.3] }), slab([[0, 0], [0.13, -0.02], [0.24, -0.42], [0.08, -0.36]].map(([x, y]) => [x * s, y]), 0.03, cloth(RED), [0, 1.42, 0.74], { b: 0.015 }));
  }
  g.add(sph(0.11, cloth('#b8322a'), [0, 1.46, 0.76]), ring(0.56, 0.08, cloth(RED), [0, 1.48, 0.05], { ...FLAT, scale: [1, 0.95, 0.9] }));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE].forEach((c, i) => {
    const R = 2.62 - i * 0.36, s = new THREE.Shape(); s.absarc(0, 0, R, 0, PI); s.absarc(0, 0, R - 0.31, PI, 0, true);
    g.add(slab(s, 0.62 - i * 0.03, paint(c), [0, 0.02, -0.3], { b: 0.05 }));
  });
  for (const s of [-1, 1]) for (const [x, y, z, r] of [[0, 0.36, 0.5, 0.42], [0.42, 0.28, 0.42, 0.3], [-0.42, 0.26, 0.46, 0.28], [0.1, 0.2, 0.72, 0.24]]) g.add(sph(r, puff('#fffaf0'), [s * 2.05 + x, y, z]));
  return bake(g);
}

function beachBall() {
  const t = canvasTexture(1024, 512, (c) => {
    const cs = ['#fff6e6', RED, '#fff6e6', TEAL, '#fff6e6', GOLD];
    cs.forEach((k, i) => { c.fillStyle = k; c.fillRect((i * 1024) / 6, 0, 1024 / 6 + 1, 512); c.fillStyle = 'rgba(60,30,20,.16)'; c.fillRect((i * 1024) / 6 - 2, 0, 4, 512); });
    c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 1024, 34); c.fillRect(0, 478, 1024, 34);
  });
  return group(mesh(new THREE.SphereGeometry(1.15, 48, 32), toy('#ffffff', { map: t, roughness: 0.2, clearcoat: 1 }), [0, 0, 0], { rot: [0.7, 0.5, 0.5] }));
}

function castle() {
  const g = new THREE.Group(), stone = '#e9cfa2', bricks = [], tiles = [];
  const roof = (x, y, z, r, h, c) => {
    g.add(mesh(new THREE.ConeGeometry(r * 0.95, h, 28), paint(c), [x, y + h / 2, z]));
    for (let k = 0; k < 5; k++) { const t = k / 5, rr = r * (1 - t) * 1.02, n = Math.max(6, Math.round(rr * 22)); for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * PI * 2; tiles.push({ p: [x + Math.sin(a) * rr, y + t * h + 0.07, z + Math.cos(a) * rr], s: [((rr * PI * 2) / n) * 0.95, 0.3, 0.06], r: [-Math.atan(r / h), a, 0, 'YXZ'], c: new THREE.Color(c).offsetHSL(0, 0, (i * 7 + k * 3) % 5 * 0.018 - 0.03) }); } }
    g.add(cyl(0.03, 0.03, 0.6, metal(GOLD), [x, y + h + 0.24, z]), sph(0.08, metal(GOLD), [x, y + h + 0.02, z]), slab([[0, 0], [0.46, -0.13], [0, -0.28]], 0.02, cloth(c === RED ? GOLD : RED), [x + 0.02, y + h + 0.54, z], { b: 0.01 }));
  };
  const tower = (x, z, r, h, c) => {
    g.add(cyl(r * 0.94, r * 0.98, h, paint(stone), [x, h / 2, z]), cyl(r * 1.14, r * 1.02, 0.2, paint('#f3dcb4'), [x, h, z]), cyl(r * 1.12, r * 1.16, 0.18, paint('#d9ba88'), [x, 0.09, z]));
    const rows = Math.round(h / 0.3);
    for (let k = 0; k < rows; k++) for (let i = 0; i < 12; i++) { if ((i * 5 + k * 3) % 7 === 0) continue; const a = ((i + (k % 2) / 2) / 12) * PI * 2; bricks.push({ p: [x + Math.sin(a) * r * 0.96, 0.18 + (k + 0.5) * ((h - 0.25) / rows), z + Math.cos(a) * r * 0.96], s: [((r * PI * 2) / 12) * 0.9, 0.25, 0.08], r: [0, a, 0], c: new THREE.Color(stone).offsetHSL(0, 0, ((i * 7 + k * 5) % 6) * 0.02 - 0.05) }); }
    roof(x, h + 0.08, z, r * 1.42, r * 2.1, c);
    for (const y of h > 3 ? [h - 0.7, h - 1.7] : [h - 0.7]) g.add(box(0.36, 0.56, 0.1, wood(WALNUT), [x, y, z + r * 0.98], 0.05), mesh(new THREE.PlaneGeometry(0.22, 0.4), glow('#ffcf70', 1.9), [x, y, z + r * 0.98 + 0.06], { cast: false }));
  };
  g.add(box(3, 1.7, 1.1, paint(stone), [0, 0.85, 0], 0.03), box(3.1, 0.14, 1.24, paint('#f3dcb4'), [0, 1.72, 0], 0.03));
  for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) { const x = -1.3 + i * 0.5 + (k % 2) * 0.12; if (Math.abs(x) < 0.6 && k < 5) continue; bricks.push({ p: [x, 0.16 + k * 0.27, 0.56], s: [0.45, 0.24, 0.07], c: new THREE.Color(stone).offsetHSL(0, 0, ((i * 5 + k * 7) % 6) * 0.02 - 0.05) }); }
  for (let i = 0; i < 5; i++) g.add(box(0.36, 0.34, 0.24, paint('#f3dcb4'), [-1.2 + i * 0.6, 1.94, 0.5], 0.04));
  const door = new THREE.Shape(); door.moveTo(-0.4, 0); door.lineTo(-0.4, 0.75); door.absarc(0, 0.75, 0.4, PI, 0, true); door.lineTo(0.4, 0);
  const arch = new THREE.Shape(); arch.moveTo(-0.56, 0); arch.lineTo(-0.56, 0.75); arch.absarc(0, 0.75, 0.56, PI, 0, true); arch.lineTo(0.56, 0);
  g.add(slab(arch, 0.08, paint('#d9ba88'), [0, 0, 0.56]), slab(door, 0.06, wood('#7a4a2a'), [0, 0, 0.64]), sph(0.05, metal(GOLD), [0.22, 0.55, 0.76]));
  for (let i = -1; i < 2; i++) g.add(box(0.03, 1.02 - Math.abs(i) * 0.1, 0.03, wood('#5a341c'), [i * 0.2, 0.52, 0.75], 0.01));
  for (const y of [0.25, 0.75]) g.add(box(0.76, 0.07, 0.04, metal('#6d6058'), [0, y, 0.75], 0.02));
  for (let i = 0; i < 3; i++) g.add(box(1.5 - i * 0.22, 0.12, 0.9 - i * 0.24, paint('#d9ba88'), [0, 0.05 + i * 0.09, 0.95 - i * 0.1], 0.03));
  tower(-1.6, 0, 0.62, 2.5, RED); tower(1.6, 0, 0.62, 2.5, PURPLE); tower(0, -0.55, 0.68, 3.5, TEAL);
  for (const [x, z, r] of [[-2.35, 0.7, 0.3], [-1.05, 1, 0.22], [2.4, 0.6, 0.32], [1.1, 1.05, 0.2]]) g.add(sph(r, puff('#5aa558'), [x, r * 0.7, z]), sph(r * 0.7, puff('#6fb865'), [x + r * 0.7, r * 0.5, z + 0.1]));
  bake(g);
  g.add(boxes(bricks, 'paint', false, 0.12), boxes(tiles, 'paint', false, 0.2));
  return g;
}

function rocket() {
  const g = new THREE.Group(), pts = new THREE.SplineCurve([[0.52, 0.7], [0.78, 1.5], [0.84, 2.3], [0.68, 3.4], [0.5, 3.9]].map((p) => new THREE.Vector2(...p))).getPoints(28);
  g.add(mesh(new THREE.LatheGeometry(pts, 44), paint('#fff3e0')), lathe([[0.5, 3.9], [0.42, 4.2], [0.24, 4.62], [0.001, 4.95]], paint(RED), [0, 0, 0]), ring(0.505, 0.05, metal(GOLD), [0, 3.9, 0], FLAT), ring(0.845, 0.045, paint(RED), [0, 2.0, 0], FLAT), ring(0.8, 0.045, paint(TEAL), [0, 1.55, 0], FLAT), sph(0.07, metal(GOLD), [0, 5.0, 0]));
  g.add(lathe([[0.36, 0.72], [0.44, 0.6], [0.56, 0.22], [0.5, 0.22], [0.36, 0.6]], metal('#7f93a3'), [0, 0, 0]));
  g.add(ring(0.36, 0.09, metal(GOLD), [0, 2.75, 0.76], { rot: [-0.12, 0, 0] }), sph(0.33, toy('#6cc4e8', { roughness: 0.05, clearcoat: 1 }), [0, 2.75, 0.7], [1, 1, 0.35]), ring(0.2, 0.05, metal(GOLD), [0, 1.78, 0.83], { t: 8 }), sph(0.18, toy('#6cc4e8', { roughness: 0.05, clearcoat: 1 }), [0, 1.78, 0.79], [1, 1, 0.35]));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.4; g.add(sph(0.045, metal(GOLD), [Math.sin(a) * 0.36, 2.75 + Math.cos(a) * 0.36, 0.84], undefined, { seg: 10 })); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; g.add(sph(0.035, metal('#c9d3da'), [Math.sin(a) * 0.72, 3.25, Math.cos(a) * 0.72], undefined, { seg: 8, cast: false })); }
  const fin = new THREE.Shape(); fin.moveTo(0, 1.5); fin.quadraticCurveTo(0.95, 1.0, 0.95, -0.38); fin.quadraticCurveTo(0.5, 0.1, 0, 0.15);
  for (let i = 0; i < 3; i++) { const f = slab(fin, 0.1, paint(TEAL), [0.62, 0.4, -0.05], { b: 0.05 }), e = sph(0.1, metal(GOLD), [1.57, 0.06, 0]); g.add(at(group(f, e), 0, 0, 0, (i * PI * 2) / 3 + 0.5)); }
  return bake(g);
}

function abcBlocks() {
  const faces = (list) => list.map(([t, c]) => {
    const draw = (bump) => (g) => {
      g.fillStyle = bump ? '#fff' : '#e8bf86'; g.fillRect(0, 0, 256, 256);
      if (!bump) { s0 = t.charCodeAt(0); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(140,84,36,${rnd(0.06, 0.2)})`; g.lineWidth = rnd(1, 4); const y = rnd(0, 256); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + rnd(-8, 8), 170, y + rnd(-8, 8), 256, y); g.stroke(); } }
      g.strokeStyle = bump ? '#444' : c; g.lineWidth = 13; g.beginPath(); g.roundRect(24, 24, 208, 208, 22); g.stroke();
      g.fillStyle = bump ? '#444' : c; g.font = '900 158px "Arial Rounded MT Bold", "PingFang SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 138);
    };
    const b = canvasTexture(256, 256, draw(true)); b.colorSpace = THREE.NoColorSpace;
    return paint('#ffffff', { map: canvasTexture(256, 256, draw(false)), bumpMap: b, bumpScale: 3, roughness: 0.6 });
  });
  const geo = new THREE.BoxGeometry(1.15, 1.15, 1.15, 1, 1, 1), soft = new RoundedBoxGeometry(1.15, 1.15, 1.15, 4, 0.09); geo.dispose();
  const [A, B, C, D] = faces([['A', RED], ['B', BLUE], ['C', '#3f8f4e'], ['1', PURPLE]]);
  return group(at(mesh(soft, [B, C, D, A, A, D]), -0.68, 0.58, 0, 0.2), at(mesh(soft, [A, D, C, B, B, C]), 0.7, 0.58, 0.1, -0.25), at(mesh(soft, [D, A, B, C, C, A]), 0, 1.73, 0, 0.5));
}

function xylophone() {
  const g = new THREE.Group(), c = [RED, ORANGE, GOLD, GREEN, TEAL, BLUE, PURPLE];
  for (const s of [-1, 1]) g.add(box(3.2, 0.2, 0.2, wood(OAK), [0, 0.14, s * 0.45], 0.07, { rot: [0, s * 0.05, 0] }));
  c.forEach((k, i) => { const x = -1.26 + i * 0.42, d = 1.95 - i * 0.14; g.add(box(0.35, 0.09, d, paint(k), [x, 0.31, 0], 0.04)); for (const s of [-1, 1]) g.add(sph(0.045, metal('#dfe5e8'), [x, 0.36, s * 0.45], [1, 0.6, 1], { seg: 10 })); });
  g.add(at(group(cyl(0.045, 0.045, 1.5, wood(PINE), [0, 0, 0], { rot: [0, 0, PI / 2] }), sph(0.15, RED, [0.75, 0, 0])), 0.2, 0.5, 0.35, 0.6), at(group(cyl(0.045, 0.045, 1.5, wood(PINE), [0, 0, 0], { rot: [0, 0, PI / 2] }), sph(0.15, BLUE, [0.75, 0, 0])), 0.4, 0.12, 1.35, 0.15));
  return bake(g);
}

function balloons() {
  const g = new THREE.Group(), list = [];
  g.add(box(0.95, 0.7, 0.95, paint(PINK), [0, 0.35, 0], 0.06), box(1.03, 0.2, 1.03, paint('#e57d9d'), [0, 0.7, 0], 0.05), box(1.05, 0.72, 0.18, cloth(CREAM), [0, 0.37, 0], 0.04), box(0.18, 0.72, 1.05, cloth(CREAM), [0, 0.37, 0], 0.04));
  for (const s of [-1, 1]) g.add(ring(0.19, 0.05, cloth(CREAM), [s * 0.2, 0.92, 0], { rot: [0, 0, s * 0.5], scale: [1, 0.7, 1] }));
  for (const [x, y, z, c] of [[-0.95, 5.2, 0, '#e14a41'], [0.85, 5.7, 0.2, '#f5bd38'], [0, 6.8, -0.3, '#3b86cf'], [0.1, 4.5, 0.7, '#56b062'], [-0.75, 6.9, 0.4, '#9a6fd2']]) {
    const b = lathe([[0.001, -1], [0.09, -0.93], [0.34, -0.66], [0.66, -0.12], [0.75, 0.3], [0.62, 0.68], [0.34, 0.92], [0.001, 0.99]], toy(c, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), [x, y, z], 36);
    b.geometry.computeVertexNormals(); list.push(b);
    g.add(ring(0.07, 0.035, c, [x, y - 1, z], { ...FLAT, seg: 14, t: 8 }), tube([[x, y - 1, z], [x * 0.85, y * 0.5, z + 0.1], [x * 0.25, 1.6, z * 0.4], [0, 0.95, 0]], 0.014, cloth(CREAM), { cast: false }));
  }
  bake(g); g.add(...list);
  return g;
}

function ringStacker() {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [1, 0], [1.06, 0.08], [1, 0.18], [0, 0.18]], wood(PINE), [0, 0, 0]), cyl(0.13, 0.16, 2.1, wood(PINE), [0, 1.1, 0]), sph(0.24, paint(RED), [0, 2.24, 0]));
  [[0.86, PURPLE], [0.73, BLUE], [0.61, GREEN], [0.5, GOLD], [0.4, ORANGE]].forEach(([r, c], i) => g.add(ring(r, 0.235 - i * 0.01, paint(c), [i % 2 ? 0.03 : -0.02, 0.41 + i * 0.4, 0], { ...FLAT, t: 18 })));
  return bake(g);
}

function plant() {
  const g = group(lathe([[0, 0], [0.62, 0], [0.86, 1.1], [0.95, 1.1], [0.95, 1.35], [0.82, 1.35], [0.78, 1.15], [0, 1.15]], paint('#f0e3cf'), [0, 0, 0]), ring(0.76, 0.05, metal(GOLD), [0, 0.6, 0], FLAT), cyl(0.78, 0.78, 0.06, plush('#5b3a26'), [0, 1.16, 0]));
  s0 = 77;
  for (let i = 0; i < 15; i++) { // 每片叶子一条弯茎、一片拱起的叶面
    const a = i * 2.4, R = 0.7 + rnd(0, 0.95), h = 2.1 + rnd(0, 2.3) - R * 0.4, x = Math.sin(a) * R, z = Math.cos(a) * R, L = rnd(0.75, 1.15);
    g.add(tube([[x * 0.08, 1.15, z * 0.08], [x * 0.35, h * 0.75 + 0.2, z * 0.35], [x, h, z]], 0.035, toy('#5c9850'), { seg: 14 }));
    const geo = new THREE.PlaneGeometry(1, 1, 10, 14), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = p.getY(k) + 0.5, side = p.getX(k) * 2, w = Math.sin(Math.min(1, v * 1.04) ** 0.62 * PI) * 0.46 * (1 - 0.13 * Math.abs(Math.sin(v * 17)) * (Math.abs(side) > 0.7 ? 1 : 0)); p.setXYZ(k, side * w * L, v * L * 1.35, -Math.abs(side) * w * 0.34 * L - v * v * 0.42 * L); }
    geo.computeVertexNormals();
    const leaf = mesh(geo, toy(['#3f8a4b', '#4c9b53', '#62ad5b'][i % 3], { side: THREE.DoubleSide, roughness: 0.42 }), [x, h, z]);
    leaf.rotation.set(0.95 + rnd(-0.2, 0.3), a, 0, 'YXZ'); g.add(leaf);
  }
  return bake(g);
}

function toyChest() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) g.add(box(3, 0.42, 1.7, wood(i % 2 ? '#bb7c45' : '#c98d52'), [0, 0.28 + i * 0.41, 0], 0.05));
  for (const s of [-1, 1]) g.add(box(0.2, 1.74, 1.8, metal('#cda24a'), [s * 1.32, 0.9, 0], 0.05), ring(0.2, 0.045, metal(GOLD), [s * 1.55, 1.05, 0], { rot: [0, PI / 2, 0] }));
  const lid = new THREE.Shape(); lid.absarc(0, 0, 0.85, 0, PI);
  const top = group(slab(lid, 2.9, wood('#c98d52'), [-1.45, 0, 0], { rot: [0, PI / 2, 0], b: 0.05 })); // 箱盖向后掀开
  for (const s of [-1, 1]) top.add(ring(0.88, 0.07, metal('#cda24a'), [s * 1.32, 0, 0], { rot: [0, PI / 2, 0], arc: PI }));
  top.position.set(0, 2.3, -1.05); top.rotation.x = -1.25;
  g.add(top, box(0.5, 0.42, 0.1, metal(GOLD), [0, 1.36, 0.88], 0.05));
  for (const [x, z, r, c] of [[-0.8, 0.2, 0.42, BLUE], [0.1, -0.1, 0.46, GOLD], [0.85, 0.25, 0.38, GREEN], [-0.3, 0.45, 0.3, PINK]]) g.add(sph(r, c, [x, 1.78 + r * 0.3, z]));
  g.add(slab(starShape(0.4), 0.12, paint(RED), [0.5, 2.05, 0.35], { rot: [-0.3, 0.3, 0.3] }));
  return bake(g);
}

function beanbag() {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1.6, 56, 36), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.025 * Math.sin(a * 6) - 0.12 * Math.max(0, y / 1.6 - 0.3); p.setXYZ(i, x * k * 1.08, Math.max(-0.7, y * 0.72) - (z > -0.2 && y > 0.2 ? 0.38 * Math.exp(-((x * x) + (z - 0.35) ** 2) * 0.9) : 0), z * k * 1.08); }
  geo.computeVertexNormals();
  g.add(mesh(geo, cloth('#5f9fb0'), [0, 0.72, 0]), sph(0.62, cloth(GOLD), [0.3, 1.62, -0.55], [1, 0.95, 0.4], { rot: [-0.6, 0.2, 0.2] }));
  return bake(g);
}

function crayons() {
  const g = new THREE.Group(); // 笔筒和几支蜡笔
  g.add(lathe([[0, 0], [0.55, 0], [0.62, 1.05], [0.56, 1.05], [0.5, 0.1], [0, 0.1]], paint(TEAL), [0, 0, 0]), ring(0.605, 0.05, paint(CREAM), [0, 0.9, 0], FLAT));
  [RED, GOLD, GREEN, PURPLE, ORANGE, BLUE].forEach((c, i) => { const a = i * 1.05, p = pencil(c, 1.7 + (i % 3) * 0.2); p.position.set(Math.sin(a) * 0.26, 0.2, Math.cos(a) * 0.26); p.rotation.set(Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16); g.add(p); });
  return bake(g);
}
function pencil(c, L = 1.9) {
  return group(cyl(0.13, 0.13, L * 0.8, paint(c), [0, L * 0.4, 0], { seg: 6 }), mesh(new THREE.ConeGeometry(0.13, 0.32, 6), wood('#f0cf9c'), [0, L * 0.8 + 0.16, 0]), mesh(new THREE.ConeGeometry(0.05, 0.12, 6), toy(c), [0, L * 0.8 + 0.27, 0]), cyl(0.135, 0.135, 0.12, metal('#d5dade'), [0, -0.03, 0]), cyl(0.12, 0.12, 0.16, toy(PINK), [0, -0.15, 0]));
}

function book() {
  const page = (s) => { const geo = new THREE.PlaneGeometry(1.25, 1.7, 16, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / 1.25 + 0.5) * (s > 0 ? 1 : -1) + (s > 0 ? 0 : 1); p.setZ(i, Math.sin(Math.min(1, u * 1.5) * PI * 0.62) * 0.16 * (1 - u * 0.55)); } geo.computeVertexNormals(); return geo; };
  const art = (f) => canvasTexture(256, 340, f), g = new THREE.Group();
  g.add(box(2.7, 0.06, 1.84, cloth(RED), [0, 0.03, 0], 0.03), box(2.5, 0.08, 1.72, paint(CREAM), [0, 0.08, 0], 0.03));
  bake(g);
  const L = art((c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 340); c.fillStyle = '#bfe3ef'; c.fillRect(20, 20, 216, 180); c.fillStyle = '#6fb865'; c.beginPath(); c.ellipse(128, 206, 130, 40, 0, PI, 0); c.fill(); c.fillStyle = '#f2b632'; c.beginPath(); c.arc(190, 62, 22, 0, 7); c.fill(); c.fillStyle = '#d8443a'; c.fillRect(80, 118, 54, 54); c.beginPath(); c.moveTo(70, 118); c.lineTo(107, 82); c.lineTo(144, 118); c.fill(); c.fillStyle = '#b9a78e'; for (let i = 0; i < 5; i++) c.fillRect(24, 222 + i * 21, i === 4 ? 120 : 208, 7); });
  const R = art((c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 340); c.fillStyle = '#b9a78e'; for (let i = 0; i < 6; i++) c.fillRect(24, 34 + i * 21, i === 5 ? 90 : 208, 7); c.fillStyle = '#8458bd'; pathStar(c, 128, 246, 62); });
  for (const [s, t] of [[-1, L], [1, R]]) g.add(mesh(page(s), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }), [s * 0.625, 0.13, 0], { rot: [-PI / 2, 0, 0], cast: false }));
  return g;
}

function hangings() { // 吊着的云朵和星星，还有一架纸飞机
  const g = new THREE.Group();
  const cloud = (x, y, z, k) => { for (const [a, b, r] of [[-0.8, 0, 0.5], [0, 0.22, 0.72], [0.8, 0, 0.52], [0.3, -0.12, 0.5], [-0.35, -0.1, 0.5]]) g.add(sph(r * k, puff('#ffffff'), [x + a * k, y + b * k, z], [1, 0.9, 0.75])); g.add(tube([[x, y + 0.8 * k, z], [x, y + 8, z]], 0.014, cloth(CREAM), { seg: 2, cast: false })); };
  cloud(-6.6, 11, -11, 1); cloud(6.4, 11.6, -11.5, 0.85); cloud(11, 10, -9, 1.05);
  for (const [x, y, z] of [[-4.2, 10.6, -11.4], [9, 10.9, -11], [-9.4, 10.4, -10]]) g.add(slab(starShape(0.42), 0.12, paint(GOLD), [x, y, z], { rot: [0, rnd(-0.5, 0.5), 0.2] }), tube([[x, y + 0.4, z], [x, y + 8, z]], 0.014, cloth(CREAM), { seg: 2, cast: false }));
  return bake(g);
}

// ---------- 小火车 ----------

function train() {
  const g = new THREE.Group(), cars = [], navy = '#27405e';
  const wheel = (r) => group(cyl(r, r, 0.09, toy(navy), [0, 0, 0], { ...FLAT, seg: 24 }), ring(r * 0.86, 0.025, metal('#d5dade'), [0, 0, 0.05], { seg: 24, t: 6 }), cyl(r * 0.42, r * 0.42, 0.11, paint(RED), [0, 0, 0.02], { ...FLAT, seg: 16 }), sph(r * 0.18, metal(GOLD), [0, 0, 0.09], undefined, { seg: 10 }));
  const wheels = (w, xs, r = 0.2) => { for (const x of xs) for (const s of [-1, 1]) w.add(at(wheel(r), x, r + 0.02, s * 0.35, s > 0 ? 0 : PI)); };
  const e = group(box(1.42, 0.16, 0.66, toy(navy), [0, 0.38, 0], 0.05), cyl(0.31, 0.31, 0.86, paint(RED), [0.25, 0.77, 0], { rot: [0, 0, PI / 2] }), cyl(0.33, 0.33, 0.08, metal(GOLD), [0.68, 0.77, 0], { rot: [0, 0, PI / 2] }), cyl(0.25, 0.25, 0.04, toy(navy), [0.73, 0.77, 0], { rot: [0, 0, PI / 2] }), sph(0.07, metal(GOLD), [0.77, 0.77, 0]),
    box(0.54, 0.86, 0.68, paint(GOLD), [-0.42, 0.88, 0], 0.05), box(0.7, 0.1, 0.86, paint(RED), [-0.42, 1.36, 0], 0.05), box(0.56, 0.06, 0.7, paint('#b8322a'), [-0.42, 1.43, 0], 0.03),
    lathe([[0.001, 0], [0.09, 0], [0.09, 0.26], [0.18, 0.44], [0.2, 0.5], [0.15, 0.5], [0.12, 0.42], [0.001, 0.4]], toy(navy), [0.46, 1.04, 0], 24), ring(0.185, 0.025, metal(GOLD), [0.46, 1.53, 0], { ...FLAT, seg: 20, t: 8 }), sph(0.13, metal(GOLD), [0.12, 1.1, 0], [1, 1.1, 1]), sph(0.08, metal(GOLD), [-0.08, 1.1, 0]),
    slab([[0, 0], [0.24, 0], [0, 0.26]], 0.56, paint(RED), [0.7, 0.14, -0.28], { b: 0.02 }));
  for (const x of [0, 0.4]) e.add(ring(0.315, 0.022, metal(GOLD), [x, 0.77, 0], { rot: [0, PI / 2, 0], seg: 28, t: 8 }));
  for (const s of [-1, 1]) e.add(box(0.28, 0.28, 0.02, toy('#a8dcef', { roughness: 0.05 }), [-0.42, 1.04, s * 0.345], 0.04), box(0.36, 0.05, 0.04, paint(CREAM), [-0.42, 0.87, s * 0.35], 0.02), box(0.62, 0.05, 0.03, metal('#d5dade'), [0.2, 0.22, s * 0.44], 0.02));
  wheels(e, [-0.42], 0.25); wheels(e, [0.06, 0.45], 0.19);
  bake(e); e.add(sph(0.1, glow('#fff0b8', 3), [0.72, 1.1, 0], undefined, { cast: false, seg: 14 }));
  cars.push(e);
  const load = [
    (w) => { w.add(box(0.42, 0.42, 0.42, paint(PINK), [-0.24, 0.98, 0], 0.05, { rot: [0, 0.3, 0] }), box(0.36, 0.36, 0.36, paint(GOLD), [0.24, 0.94, 0.04], 0.05, { rot: [0, -0.2, 0] }), sph(0.16, paint(GREEN), [0.02, 1.2, 0])); },
    (w) => { for (const [x, y, z, c] of [[-0.3, 0.9, 0.12, RED], [0.05, 0.9, -0.12, GOLD], [0.34, 0.9, 0.1, BLUE], [-0.12, 1.06, 0.02, PURPLE], [0.2, 1.08, 0, ORANGE]]) w.add(sph(0.18, c, [x, y, z])); },
    (w) => { for (const [y, z] of [[0.88, -0.17], [0.88, 0.17], [1.1, 0]]) w.add(cyl(0.16, 0.16, 1, wood('#a86f3d'), [0, y, z], { rot: [0, 0, PI / 2] }), cyl(0.12, 0.12, 1.02, wood('#e3b478'), [0, y, z], { rot: [0, 0, PI / 2] })); },
  ];
  [BLUE, GREEN, PURPLE].forEach((c, i) => {
    const w = group(box(1.2, 0.12, 0.66, toy(navy), [0, 0.38, 0], 0.04), box(1.16, 0.4, 0.08, paint(c), [0, 0.63, 0.32], 0.03), box(1.16, 0.4, 0.08, paint(c), [0, 0.63, -0.32], 0.03), box(0.08, 0.4, 0.66, paint(c), [0.55, 0.63, 0], 0.03), box(0.08, 0.4, 0.66, paint(c), [-0.55, 0.63, 0], 0.03), box(1.22, 0.06, 0.1, paint(CREAM), [0, 0.84, 0.32], 0.02), box(1.22, 0.06, 0.1, paint(CREAM), [0, 0.84, -0.32], 0.02), box(1.02, 0.1, 0.6, paint(c), [0, 0.5, 0], 0.02), box(0.24, 0.05, 0.06, metal(GOLD), [0.7, 0.36, 0], 0.02));
    load[i](w); wheels(w, [-0.34, 0.34]); cars.push(bake(w));
  });
  const puffs = [0, 1, 2, 3].map(() => mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, roughness: 1, depthWrite: false }), [0, 0, 0], { cast: false, receive: false }));
  g.add(...cars, ...puffs);
  let clock = 0;
  g.userData.run = (angle) => {
    cars.forEach((car, i) => { const a = angle - i * 0.178; car.position.set(Math.sin(a) * TRACK, Y + 0.1, Math.cos(a) * TRACK); car.rotation.y = a; });
    clock += 0.006;
    puffs.forEach((p, i) => { const t = (clock + i / 4) % 1, a = angle + 0.055 - t * 0.2; p.position.set(Math.sin(a) * TRACK, Y + 1.72 + t * 1.5, Math.cos(a) * TRACK); p.scale.setScalar(0.4 + t * 1.5); p.material.opacity = 0.6 * (1 - t) * Math.min(1, t * 8); });
  };
  g.userData.cars = cars;
  g.userData.run(2.4);
  return g;
}

function track() {
  const n = 76, g = group(boxes(Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return { p: [Math.sin(a) * TRACK, Y + 0.05, Math.cos(a) * TRACK], s: [0.25, 0.1, 1.2], c: ['#96633a', '#a06c40', '#8b5a34'][i % 3], r: [0, a + PI / 2 + PI / 2, 0] }; }), 'wood', false, 0.1));
  for (const s of [-1, 1]) g.add(ring(TRACK + s * 0.36, 0.045, metal('#c3ccd2'), [0, Y + 0.14, 0], { ...FLAT, seg: 160, t: 8, cast: false }));
  g.add(many(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 6), metal('#d8dde0'), Array.from({ length: n * 2 }, (_, i) => { const a = ((i >> 1) / n) * PI * 2, R = TRACK + (i % 2 ? 0.5 : -0.5); return { p: [Math.sin(a) * R, Y + 0.11, Math.cos(a) * R] }; })));
  return g;
}

export function makeRoom() {
  const g = new THREE.Group(), toys = new THREE.Group();
  const { oak, plain } = floorAndRug();
  g.add(plain); toys.add(oak);
  const specks = dust(), t = train(), bear = bake(teddy());
  toys.add(walls(), at(windowFrame(), 0, 7.2, WALL_Z + 0.1), at(shelf(), -12.2, Y, WALL_Z + 0.95), at(buntingAndLights(), 0, 0, WALL_Z), track(), t, sunbeams(), specks, hangings(),
    at(picture(...PICTURES[0]), 8, 8.6, WALL_Z + 0.15), at(picture(...PICTURES[1]), 11.4, 7.4, WALL_Z + 0.15), at(picture(...PICTURES[2]), 14.8, 8.8, WALL_Z + 0.15),
    at(rainbow(), -6.7, Y, -9.5, 0.4), at(castle(), 2.2, Y, -11.6, -0.1), at(beachBall(), 7.6, Y + 1.15, -7.4), at(rocket(), 11.4, Y, -10, -0.4), at(bear, -11.4, Y, -5.6, 0.9, 1.15),
    at(ringStacker(), -10.3, Y, 0.4), at(abcBlocks(), 10.8, Y, -2.2, -0.5), at(xylophone(), 10.8, Y, 3, -0.9), at(balloons(), 15.4, Y, -5.2), at(book(), -10.4, Y, 5.4, 0.6),
    at(plant(), -6.9, Y, -13), at(plant(), 16.6, Y, -12.4, 1, 1.15), at(toyChest(), 7.3, Y, -13.1, -0.12), at(beanbag(), -15.6, Y, -8.4, 0.9), at(crayons(), -12.9, Y, 3.4));
  for (const [x, z, r, c] of [[10.2, 6.2, 0.5, GREEN], [9.5, 7.7, -0.7, RED], [-2.2, -10.2, 1.1, PURPLE], [-9.4, 8.6, 0.9, BLUE]]) { const p = pencil(c, 2.3); p.rotation.set(PI / 2, 0, r); p.position.set(x, Y + 0.13, z); toys.add(bake(group(p))); }
  toys.add(contact([[-6.7, -9.4, 3.3, 1.2, 0.4], [2.2, -11.4, 3, 1.7, -0.1], [7.6, -7.4, 1.25], [11.4, -10, 1.6], [-11.2, -5.4, 1.9], [-10.3, 0.4, 1.4], [10.8, -2.1, 1.8, 1.1, -0.5], [10.8, 3, 2, 1.3, -0.9], [15.4, -5.2, 0.9], [-10.4, 5.4, 1.7, 1.2, 0.6], [-6.9, -13, 1.2], [16.6, -12.4, 1.4], [7.3, -13, 2, 1.3], [-15.6, -8.4, 2.3], [-12.9, 3.4, 0.9], [-12.2, -13.8, 4, 1.4]]));
  g.add(toys);
  g.userData = { toys, train: t, dust: specks };
  return g;
}

// 做奖励玩具时也用这些零件和模型
export { box, cyl, sph, ring, tube, slab, lathe, at, group, starShape, FLAT, robot, globe, teddy, rainbow, beachBall, castle, rocket, abcBlocks, xylophone, balloons, ringStacker, plant, toyChest, crayons, book, train };
