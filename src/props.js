// 玩具造型：积木贴图、小怪兽、帐篷、小鸭子、灯、投影墙、宝石、地上的玩具
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLORS, onWall, boardOf } from './puzzle.js';
import { toy, wood, paint, cloth, plush, metal, glow, bake } from './materials.js';
export { toy };

export function mesh(geo, mat, pos = [0, 0, 0], opt = {}) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? toy(mat) : mat);
  m.position.set(...pos);
  if (opt.rot) m.rotation.set(...opt.rot);
  if (opt.scale) m.scale.set(...opt.scale);
  m.castShadow = opt.cast ?? true;
  m.receiveShadow = opt.receive ?? true;
  return m;
}

export function canvasTexture(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- 积木 ----------

const ICONS = {
  heart(g) { g.moveTo(0, 46); g.bezierCurveTo(-70, 0, -50, -52, -22, -46); g.bezierCurveTo(-8, -44, 0, -32, 0, -22); g.bezierCurveTo(0, -32, 8, -44, 22, -46); g.bezierCurveTo(50, -52, 70, 0, 0, 46); },
  star(g) { for (let i = 0; i < 10; i++) { const r = i % 2 ? 23 : 52, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); },
  drop(g) { g.moveTo(0, -54); g.bezierCurveTo(16, -22, 38, -4, 38, 16); g.arc(0, 16, 38, 0, Math.PI); g.bezierCurveTo(-38, -4, -16, -22, 0, -54); },
  leaf(g) { g.moveTo(-42, 42); g.bezierCurveTo(-52, -30, 0, -52, 46, -46); g.bezierCurveTo(52, 6, 26, 52, -42, 42); },
  moon(g) { g.arc(0, 0, 48, 0.9, Math.PI * 2 - 0.9); g.arc(30, 0, 37, Math.PI * 2 - 1.62, 1.62, true); g.closePath(); },
  sun(g) { for (let i = 0; i < 24; i++) { const r = i % 2 ? 34 : 52, a = (i * Math.PI) / 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); },
  cloud(g) { g.arc(-26, 12, 22, 0, 7); g.closePath(); g.moveTo(24, -10); g.arc(0, -10, 28, 0, 7); g.moveTo(50, 12); g.arc(28, 12, 22, 0, 7); g.rect(-26, 8, 54, 26); },
  flower(g) { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2, x = Math.cos(a) * 28, y = Math.sin(a) * 28; g.moveTo(x + 21, y); g.arc(x, y, 21, 0, 7); } },
};

const faceTextures = COLORS.map((c) => canvasTexture(256, 256, (g) => {
  g.fillStyle = c.hex; g.fillRect(0, 0, 256, 256);
  const shade = g.createLinearGradient(0, 0, 256, 256); shade.addColorStop(0, 'rgba(255,255,255,.1)'); shade.addColorStop(1, 'rgba(40,0,30,.1)');
  g.fillStyle = shade; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = c.name === '白色' ? 'rgba(120,140,160,.4)' : 'rgba(255,255,255,.34)'; g.lineWidth = 5; g.beginPath(); g.roundRect(25, 25, 206, 206, 26); g.stroke(); // 一圈描边
  g.translate(128, 128);
  g.fillStyle = c.name === '白色' ? '#7f98ad' : c.name === '黄色' ? 'rgba(140,70,0,.72)' : 'rgba(255,255,255,.95)';
  g.scale(1.28, 1.28); g.beginPath(); ICONS[c.icon](g); g.fill();
}));

// 图案和描边微微凹下去，像刻出来的
const faceBumps = COLORS.map((c) => {
  const t = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(1.5px)';
    g.strokeStyle = '#555'; g.lineWidth = 6; g.beginPath(); g.roundRect(25, 25, 206, 206, 26); g.stroke();
    g.translate(128, 128); g.fillStyle = '#333'; g.scale(1.28, 1.28); g.beginPath(); ICONS[c.icon](g); g.fill();
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
});

const cubeGeo = new RoundedBoxGeometry(0.97, 0.97, 0.97, 5, 0.085);
const rimGeo = new RoundedBoxGeometry(1.1, 1.1, 1.1, 4, 0.14);
const rimMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide });

export function makeCube(q) {
  const g = new THREE.Group();
  const body = mesh(cubeGeo, toy('#ffffff', { map: faceTextures[q.c], bumpMap: faceBumps[q.c], bumpScale: 2.2, roughness: 0.32, clearcoat: 0.75, clearcoatRoughness: 0.16 }));
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.visible = false;
  g.add(body, rim);
  g.position.set(q.x, q.y + 0.5, q.z);
  g.userData = { body, rim, home: g.position.clone() };
  return g;
}

export function makeGhost() {
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)),
    new THREE.LineBasicMaterial({ color: '#ffffff', depthTest: false }));
  e.renderOrder = 5;
  return e;
}

const targetGeo = new RoundedBoxGeometry(0.92, 0.92, 0.92, 3, 0.1);
export function makeTarget() {
  const m = new THREE.Mesh(targetGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, depthWrite: false }));
  m.renderOrder = 3;
  return m;
}

// 脚下的软影子，让东西稳稳站在地上
let blob;
export function softShadow(w, d = w) {
  blob ??= canvasTexture(128, 128, (c) => { const s = c.createRadialGradient(64, 64, 4, 64, 64, 64); s.addColorStop(0, 'rgba(40,14,22,.7)'); s.addColorStop(0.5, 'rgba(40,14,22,.36)'); s.addColorStop(1, 'rgba(40,14,22,0)'); c.fillStyle = s; c.fillRect(0, 0, 128, 128); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, d * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = -1;
  return m;
}

// ---------- 圆台 ----------

export function makeTable() {
  const g = new THREE.Group();
  // 木头底座、奶油漆边、金线和一圈铜钉。每 45 度一样，转动后看不出转了多少
  g.add(mesh(new THREE.CylinderGeometry(3.3, 3.42, 0.2, 96), wood('#9a6238'), [0, -0.44, 0]), mesh(new THREE.CylinderGeometry(3.2, 3.24, 0.32, 96), paint('#fff0d6'), [0, -0.19, 0]));
  g.add(mesh(new THREE.TorusGeometry(3.2, 0.055, 14, 120), paint('#fff6e6'), [0, -0.03, 0], { rot: [Math.PI / 2, 0, 0] }), mesh(new THREE.TorusGeometry(3.235, 0.03, 10, 120), metal('#e6b04a'), [0, -0.3, 0], { rot: [Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.TorusGeometry(3.06, 0.022, 8, 120), metal('#e6b04a'), [0, 0.004, 0], { rot: [Math.PI / 2, 0, 0], cast: false }));
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.052, 12, 8), metal('#f0c566'), [Math.sin(a) * 3.225, -0.17, Math.cos(a) * 3.225], { cast: false })); }
  bake(g);
  const grid = (size, scale) => canvasTexture(1024, 1024, (c) => {
    c.fillStyle = '#1b5a6d'; c.fillRect(0, 0, 1024, 1024);
    const lit = c.createRadialGradient(512, 512, 60, 512, 512, 512); lit.addColorStop(0, 'rgba(90,190,205,.3)'); lit.addColorStop(1, 'rgba(0,20,40,.28)'); c.fillStyle = lit; c.fillRect(0, 0, 1024, 1024);
    const u = (1024 / 6.1) * scale, mid = (size - 1) / 2;
    c.translate(512, 512);
    for (let x = -mid; x <= mid; x++) for (let z = -mid; z <= mid; z++) {
      c.fillStyle = Math.abs(x + z) % 2 ? '#338297' : '#3c8fa5';
      c.beginPath(); c.roundRect((x - 0.47) * u, (z - 0.47) * u, 0.94 * u, 0.94 * u, 16); c.fill();
      c.strokeStyle = 'rgba(190,240,245,.35)'; c.lineWidth = 3; c.stroke();
    }
  });
  const maps = {}, face = mesh(new THREE.CircleGeometry(3.05, 72), cloth('#ffffff', { map: (maps[3] = grid(3, 1)), roughness: 0.8 }), [0, 0, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
  g.add(face);
  g.userData.board = ({ size, scale }) => { face.material.map = maps[size] ??= grid(size, scale); }; // 换成 3×3 或 4×4 的格子
  return g;
}

export function makeDuck() {
  const g = new THREE.Group(), y = '#ffd02e';
  g.add(mesh(new THREE.SphereGeometry(0.24, 24, 18), y, [0, 0.19, 0], { scale: [0.9, 0.78, 1.15] }));
  g.add(mesh(new THREE.SphereGeometry(0.16, 24, 18), y, [0, 0.46, 0.14]));
  g.add(mesh(new THREE.ConeGeometry(0.07, 0.15, 16), '#ff7a1f', [0, 0.44, 0.34], { rot: [Math.PI / 2, 0, 0], scale: [1.3, 1, 0.6] }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.025, 10, 8), '#2b1730', [s * 0.075, 0.51, 0.27], { cast: false }), mesh(new THREE.SphereGeometry(0.13, 16, 12), '#f5bd1c', [s * 0.2, 0.22, -0.02], { scale: [0.35, 0.7, 1.15], rot: [0.35, 0, s * 0.2] }));
  g.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), y, [0, 0.26, -0.23], { scale: [1.1, 0.7, 1.3], rot: [0.7, 0, 0] }));
  return bake(g);
}

// ---------- 小怪兽 ----------

export function makeMonster({ skin = '#8b4fd6', sheen = '#e3b8ff', belly = '#d9b6ff', paw = '#6b34b5', spot = '#b98af0' } = {}) {
  const g = new THREE.Group(), body = new THREE.Group();
  const fur = plush(skin, { sheenColor: new THREE.Color(sheen) });
  body.add(mesh(new THREE.SphereGeometry(0.62, 40, 32), fur, [0, 0.72, 0], { scale: [1, 1.08, 0.92] }));
  body.add(mesh(new THREE.SphereGeometry(0.42, 32, 24), plush(belly), [0, 0.52, 0.27], { scale: [0.95, 0.9, 0.75], cast: false }));
  // 小偷眼罩
  body.add(mesh(new THREE.SphereGeometry(0.635, 40, 10, 0, Math.PI * 2, 1.02, 0.52), cloth('#2b1730', { side: THREE.DoubleSide }), [0, 0.72, 0], { scale: [1, 1.08, 0.92], cast: false }));
  const eyes = new THREE.Group();
  for (const [x, r] of [[-0.2, 0.17], [0.21, 0.145]]) {
    eyes.add(mesh(new THREE.SphereGeometry(r, 24, 18), '#ffffff', [x, 0, 0], { scale: [1, 1, 0.6], cast: false }));
    eyes.add(mesh(new THREE.SphereGeometry(r * 0.66, 20, 14), toy('#f0a92c', { roughness: 0.1, clearcoat: 1 }), [x + 0.02, -0.01, r * 0.34], { scale: [1, 1, 0.5], cast: false }));
    eyes.add(mesh(new THREE.SphereGeometry(r * 0.46, 16, 12), toy('#1b0e20', { roughness: 0.05, clearcoat: 1 }), [x + 0.02, -0.01, r * 0.47], { scale: [1, 1, 0.55], cast: false }));
    eyes.add(mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), glow('#ffffff', 1.2), [x + r * 0.24, r * 0.22, r * 0.66], { cast: false }));
  }
  eyes.position.set(0, 0.9, 0.52);
  body.add(eyes);
  body.add(mesh(new THREE.TorusGeometry(0.13, 0.025, 10, 20, Math.PI), '#2b1730', [0, 0.62, 0.575], { rot: [0.1, 0, Math.PI], cast: false }));
  body.add(mesh(new THREE.ConeGeometry(0.035, 0.08, 10), '#ffffff', [0.06, 0.5, 0.6], { rot: [Math.PI, 0, 0], cast: false }));
  for (const s of [-1, 1]) {
    body.add(mesh(new THREE.ConeGeometry(0.11, 0.32, 18), '#ffc21a', [s * 0.3, 1.33, 0], { rot: [0, 0, -s * 0.35] }));
    body.add(mesh(new THREE.CapsuleGeometry(0.13, 0.22, 6, 16), fur, [s * 0.63, 0.6, 0.1], { rot: [0.3, 0, s * 0.7] }), mesh(new THREE.SphereGeometry(0.155, 18, 14), plush(paw), [s * 0.78, 0.46, 0.17]));
    body.add(mesh(new THREE.SphereGeometry(0.17, 18, 14), plush(paw), [s * 0.27, 0.12, 0.2], { scale: [1.25, 0.7, 1.75] }));
  }
  // 背面：小背鳍、斑点、尾巴、眼罩打的结
  for (const [y, z, r, k] of [[1.3, -0.3, -0.7, 1], [1.04, -0.5, -1.15, 1.15], [0.74, -0.59, -1.55, 1]]) body.add(mesh(new THREE.ConeGeometry(0.12 * k, 0.26 * k, 14), toy('#ffc21a'), [0, y, z], { rot: [r, 0, 0], scale: [0.5, 1, 1] }));
  for (const [x, y, z, r] of [[-0.34, 0.6, -0.44, 0.09], [0.36, 0.52, -0.42, 0.11], [0.3, 1.22, -0.27, 0.07], [-0.27, 0.36, -0.42, 0.07]]) body.add(mesh(new THREE.SphereGeometry(r, 16, 12), plush(spot), [x, y, z], { scale: [1, 1, 0.45], rot: [0, Math.atan2(x, z), 0], cast: false }));
  body.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.3, -0.42], [0.1, 0.2, -0.72], [0.36, 0.26, -0.88], [0.5, 0.5, -0.8]].map((v) => new THREE.Vector3(...v))), 20, 0.075, 12), fur), mesh(new THREE.ConeGeometry(0.15, 0.26, 16), toy('#ffc21a'), [0.55, 0.62, -0.76], { rot: [0.15, 0, -0.35], scale: [1, 1, 0.6] }));
  body.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), cloth('#3a2142'), [0.17, 0.9, -0.58]));
  for (const s of [-1, 1]) body.add(mesh(new RoundedBoxGeometry(0.13, 0.36, 0.03, 2, 0.012), cloth('#3a2142'), [0.17 + s * 0.09, 0.73, -0.64], { rot: [0.25, 0, s * 0.35] }));
  g.add(body);
  const shadow = softShadow(0.85); g.add(shadow);
  g.userData = { body, eyes, shadow, ground: 0 };
  return g;
}

const glare = (draw) => canvasTexture(128, 128, (c) => { c.translate(64, 64); draw(c); });
let halo, spark;
export function makeGem() {
  const g = new THREE.Group(), stone = new THREE.Group();
  // 八角切面：台面、上腰、下尖，每一面深浅不同
  const ringAt = (r, y, off = 0) => Array.from({ length: 8 }, (_, i) => { const a = ((i + off) / 8) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  const top = ringAt(0.21, 0.24), mid = ringAt(0.39, 0.07, 0.5), low = ringAt(0.37, 0.0, 0.5), tip = [0, -0.44, 0], pos = [], col = [];
  const shades = ['#8df0ff', '#23b8ee', '#c9faff', '#0e86d6', '#4fd8fb', '#0b6cc0', '#74e6ff', '#189fe4'];
  const face = (list, shade) => { const c = new THREE.Color(shade); for (const v of list) { pos.push(...v); col.push(c.r, c.g, c.b); } };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    face([[0, 0.24, 0], top[i], top[j]], i % 2 ? '#d9fcff' : '#aef4ff');
    face([top[i], mid[i], top[j]], shades[i]); face([top[j], mid[i], mid[j]], shades[(i + 3) % 8]);
    face([mid[i], low[i], mid[j]], '#0a62b4'); face([mid[j], low[i], low[j]], '#0a62b4');
    face([low[i], tip, low[j]], shades[(i * 3 + 1) % 8]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  stone.add(mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, emissive: '#0a8fe0', emissiveIntensity: 0.28, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, flatShading: true, side: THREE.DoubleSide })));
  stone.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 12), new THREE.LineBasicMaterial({ color: '#f2feff', transparent: true, opacity: 0.75 })));
  halo ??= glare((c) => { const s = c.createRadialGradient(0, 0, 4, 0, 0, 64); s.addColorStop(0, 'rgba(150,240,255,.85)'); s.addColorStop(0.4, 'rgba(60,190,255,.35)'); s.addColorStop(1, 'rgba(40,150,255,0)'); c.fillStyle = s; c.fillRect(-64, -64, 128, 128); });
  spark ??= glare((c) => { for (const [w, h] of [[62, 4], [4, 62], [26, 9], [9, 26]]) { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, 0, 0, -h); c.quadraticCurveTo(0, 0, w, 0); c.quadraticCurveTo(0, 0, 0, h); c.quadraticCurveTo(0, 0, -w, 0); c.fill(); } });
  const card = (map, size, at, order, blending = THREE.NormalBlending) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending })); m.scale.setScalar(size); m.position.set(...at); m.renderOrder = order; g.add(m); return m; };
  card(halo, 1.45, [0, -0.05, 0], 6, THREE.AdditiveBlending);
  const sparks = [[-0.3, 0.3, 0.45], [0.36, 0.1, 0.3], [0.1, -0.38, 0.26], [0.26, 0.42, 0.22]].map(([x, y, k]) => { const m = card(spark, k, [x, y, 0], 8); m.material.depthTest = false; m.userData.k = k; return m; });
  g.add(stone);
  g.userData = { stone, sparks };
  return g;
}

// ---------- 帐篷 ----------

function tentCloth(pts) { // 布面每条接缝往里收一点，看着是绷紧的帆布
  const geo = new THREE.LatheGeometry(pts, 128), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 - 0.022 * (1 - Math.abs(Math.sin(Math.atan2(x, z) * 8))); p.setX(i, x * k); p.setZ(i, z * k); }
  geo.computeVertexNormals();
  return geo;
}

export function makeTent() {
  const g = new THREE.Group();
  const pts = [[2.62, 0], [2.5, 0.1], [2.42, 2.4], [2.5, 2.95], [2.72, 3.1], [1.5, 3.75], [0.6, 4.35], [0.12, 4.85], [0, 4.9]].map((p) => new THREE.Vector2(...p));
  const stripes = canvasTexture(1024, 16, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff3de' : '#d8443a'; c.fillRect(i * 64, 0, 64, 16); c.fillStyle = 'rgba(80,20,10,.28)'; c.fillRect(i * 64 - 1, 0, 3, 16); }
  });
  g.add(mesh(tentCloth(pts), cloth('#ffffff', { map: stripes, side: THREE.DoubleSide })));
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    g.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), glow('#ffcf6a', 2.2), [Math.sin(a) * 2.76, 3.12, Math.cos(a) * 2.76], { cast: false }));
    const flap = new THREE.Shape(); flap.moveTo(-0.53, 0); flap.absarc(0, 0, 0.53, Math.PI, Math.PI * 2, false); // 檐下的扇贝边
    g.add(mesh(new THREE.ExtrudeGeometry(flap, { depth: 0.03, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 12 }), cloth(i % 2 ? '#f2b632' : '#fff3de'), [Math.sin(a) * 2.67, 3.12, Math.cos(a) * 2.67], { rot: [0, a, 0] }));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), '#fff3de', [0, 5.2, 0]));
  const flag = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.65, 0.2), new THREE.Vector2(0, 0.4)]);
  g.add(mesh(new THREE.ShapeGeometry(flag), new THREE.MeshStandardMaterial({ color: '#2b9fb8', side: THREE.DoubleSide }), [0, 5.18, 0]));
  return g;
}

// ---------- 透视灯和投影墙 ----------

const WALL = 3.75;

export function makeWall(kind) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas');
  cv.width = cv.height = 768;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const frame = new THREE.Group();
  frame.add(mesh(new RoundedBoxGeometry(3.4, 3.7, 0.16, 3, 0.07), paint('#c23a31'), [0, 1.44, -0.12]));
  for (const s of [-1, 1]) frame.add(mesh(new RoundedBoxGeometry(0.2, 3.82, 0.3, 3, 0.08), paint('#dc4a3f'), [s * 1.66, 1.46, -0.08]), mesh(new THREE.SphereGeometry(0.14, 18, 14), metal('#f0c566'), [s * 1.66, 3.42, -0.08]), mesh(new RoundedBoxGeometry(0.36, 0.17, 1.3, 3, 0.06), wood('#9a6238'), [s * 1.5, -0.45, 0]), mesh(new RoundedBoxGeometry(0.16, 0.5, 0.16, 2, 0.05), wood('#8a5633'), [s * 1.5, -0.28, 0.3], { rot: [-0.7, 0, 0] }));
  frame.add(mesh(new RoundedBoxGeometry(3.5, 0.2, 0.3, 3, 0.08), paint('#dc4a3f'), [0, 3.22, -0.08]), mesh(new RoundedBoxGeometry(3.5, 0.36, 0.3, 3, 0.08), paint('#dc4a3f'), [0, -0.2, -0.08]));
  g.add(bake(frame));
  const under = softShadow(2.1, 0.75); under.position.set(0, -0.53, 0); g.add(under);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), screenMat);
  screen.position.y = 1.55;
  g.add(screen);
  const inner = new THREE.Group();
  inner.add(g);
  if (kind === 'back') g.position.z = -WALL;
  else { g.position.x = -WALL; g.rotation.y = Math.PI / 2; }

  // lit=false 时是一块暗幕布
  inner.userData.paint = ({ cubes = [], gems = [], lit = false, grid = true }) => {
    const c = cv.getContext('2d'), { scale, size } = boardOf(cubes), U = 768 / 3.1, u = U * scale; // u：一块积木在幕布上有多大
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = lit ? '#ffedb0' : '#4b3a63'; c.fillRect(0, 0, 768, 768);
    if (!lit) { // 没亮的幕布：竖着的布褶，四周暗一点
      for (let i = 0; i < 9; i++) { const x = (i / 9) * 768, f = c.createLinearGradient(x, 0, x + 85, 0); f.addColorStop(0, 'rgba(20,8,40,.42)'); f.addColorStop(0.45, 'rgba(170,140,225,.2)'); f.addColorStop(1, 'rgba(20,8,40,.42)'); c.fillStyle = f; c.fillRect(x, 0, 86, 768); }
    }
    if (lit) {
      const glow = c.createRadialGradient(384, 384, 60, 384, 384, 560);
      glow.addColorStop(0, '#fff9dc'); glow.addColorStop(1, '#ffd877');
      c.fillStyle = glow; c.fillRect(0, 0, 768, 768);
      // 侧墙转了 90 度，画面的左右和 z 相反
      const cell = (q) => [((kind === 'back' ? q.x : -q.z) - 0.5) * u + 1.55 * U, 3.1 * U - (q.y + 1) * u];
      c.fillStyle = c.shadowColor = '#54407a'; c.shadowBlur = 9;
      const done = new Set();
      for (const q of cubes) { if (done.has(onWall(q, kind))) continue; done.add(onWall(q, kind)); const [x, y] = cell(q); c.fillRect(x - 1, y - 1, u + 2, u + 2); }
      c.shadowBlur = 0;
      if (grid) {
        c.strokeStyle = 'rgba(120,80,40,.28)'; c.lineWidth = 4;
        for (let i = 0; i <= size; i++) { const a = 1.55 * U + (i - size / 2) * u, b = 3.1 * U - i * u; c.beginPath(); c.moveTo(a, 0); c.lineTo(a, 768); c.moveTo(0, b); c.lineTo(768, b); c.stroke(); }
      }
      const spots = new Map(gems.map((q) => [onWall(q, kind), q])); // 两颗在同一条线上，只有一个光点
      for (const q of spots.values()) {
        const [x, y] = cell(q);
        c.setTransform(1, 0, 0, 1, 0, 0); c.translate(x + u / 2, y + u / 2); c.scale(scale, scale);
        const s = c.createRadialGradient(0, 0, 10, 0, 0, U * 0.62);
        s.addColorStop(0, '#d8fbff'); s.addColorStop(0.45, '#25d5ff'); s.addColorStop(1, 'rgba(37,213,255,0)');
        c.fillStyle = s; c.fillRect(-U * 0.62, -U * 0.62, U * 1.24, U * 1.24);
        c.fillStyle = '#ffffff'; c.strokeStyle = '#0b7fb0'; c.lineWidth = 9; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-34, -40); c.lineTo(34, -40); c.lineTo(64, -6); c.lineTo(0, 62); c.lineTo(-64, -6); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-64, -6); c.lineTo(64, -6); c.moveTo(-20, -6); c.lineTo(0, 62); c.lineTo(20, -6); c.stroke();
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.strokeStyle = 'rgba(60,30,60,.05)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 4; i < 768; i += 8) { c.moveTo(i, 0); c.lineTo(i, 768); c.moveTo(0, i); c.lineTo(768, i); } c.stroke(); // 布纹
    const edge = c.createRadialGradient(384, 384, 330, 384, 384, 580); edge.addColorStop(0, 'rgba(60,20,40,0)'); edge.addColorStop(1, lit ? 'rgba(130,60,10,.3)' : 'rgba(15,5,35,.55)'); c.fillStyle = edge; c.fillRect(0, 0, 768, 768);
    tex.needsUpdate = true;
  };
  inner.userData.paint({});
  return inner;
}

// 光柱：边缘和远端都淡出，照到积木之前就消失，不盖住积木的颜色
const beamMat = () => new THREE.ShaderMaterial({
  uniforms: { uOn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vN, vV; varying float vT; void main() { vT = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float uOn; varying vec3 vN, vV; varying float vT; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(vec3(1., .95, .84) * e * uOn * smoothstep(1., .25, vT) * smoothstep(0., .04, vT), 1.); }',
});
function beamPart(r0, y0, z0, r1, y1, z1, mat) { // 从 (y0,z0) 到 (y1,z1) 的一段圆台
  const a = new THREE.Vector3(0, y0, z0), b = new THREE.Vector3(0, y1, z1), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 36, 1, true), mat);
  m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return m;
}

export function makeLamp(kind) {
  const g = new THREE.Group(), head = new THREE.Group(), stand = new THREE.Group(), teal = '#2b93ab', gold = '#e6b04a';
  const bulb = new THREE.MeshBasicMaterial({ color: '#6a5a70', toneMapped: false }), inside = new THREE.MeshBasicMaterial({ color: '#8d7f86', side: THREE.BackSide, toneMapped: false });
  const bell = [[0.12, 0.34], [0.2, 0.3], [0.25, 0.16], [0.3, 0.02], [0.4, -0.16], [0.47, -0.27]].map((p) => new THREE.Vector2(...p));
  head.add(mesh(new THREE.LatheGeometry(bell, 40), paint(teal, { side: THREE.DoubleSide }), [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }));
  head.add(mesh(new THREE.LatheGeometry(bell.map((p) => new THREE.Vector2(p.x * 0.95, p.y)), 40), inside, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], cast: false }));
  head.add(mesh(new THREE.SphereGeometry(0.2, 20, 16), bulb, [0, 0, -0.06], { cast: false }));
  const trim = new THREE.Group();
  trim.add(mesh(new THREE.TorusGeometry(0.47, 0.035, 10, 44), metal(gold), [0, 0, -0.27]), mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 36), metal(gold), [0, 0, 0.15]), mesh(new THREE.SphereGeometry(0.15, 20, 14), metal(gold), [0, 0, 0.36]));
  head.add(bake(trim));
  head.position.y = 0.62;
  // 厚底座、立柱、叉臂和旋钮
  stand.add(mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.12, 40), wood('#8a5633'), [0, -0.48, 0]), mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.12, 40), paint(teal), [0, -0.37, 0]), mesh(new THREE.TorusGeometry(0.41, 0.028, 10, 40), metal(gold), [0, -0.42, 0], { rot: [Math.PI / 2, 0, 0] }));
  stand.add(mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 18), metal(gold), [0, -0.12, 0]), mesh(new THREE.SphereGeometry(0.1, 18, 12), metal(gold), [0, 0.1, 0]), mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 32, Math.PI), metal(gold), [0, 0.6, 0], { rot: [0, 0, Math.PI] }));
  for (const s of [-1, 1]) stand.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 18), paint('#dc4a3f'), [s * 0.5, 0.62, 0], { rot: [0, 0, Math.PI / 2] }));
  const foot = softShadow(0.85); foot.position.y = -0.53;
  g.add(head, bake(stand), foot);
  const near = beamMat();
  g.add(beamPart(0.44, 0.62, -0.28, 0.95, 0.9, -2.75, near));
  const turn = new THREE.Group();
  g.position.z = 4.75;
  turn.add(g);
  if (kind === 'side') turn.rotation.y = Math.PI / 2; // 从 +x 照向 -x
  turn.userData.light = (on) => { bulb.color.set(on ? '#fff2c8' : '#6a5a70').multiplyScalar(on ? 3.4 : 1); inside.color.set(on ? '#ffe6a6' : '#6f6673').multiplyScalar(on ? 1.5 : 1); near.uniforms.uOn.value = on ? 0.5 : 0; };
  return turn;
}

// 从墙上的光点穿过整堆积木的光柱
export function makeRay(gem, kind) {
  const { scale } = boardOf([gem]), L = 6.2 / scale;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(...(kind === 'back' ? [0.5, 0.5, L] : [L, 0.5, 0.5])),
    new THREE.MeshBasicMaterial({ color: '#25d5ff', transparent: true, opacity: 0.34, depthTest: false, depthWrite: false }));
  m.position.set(gem.x, gem.y + 0.5, gem.z);
  m.position[kind === 'back' ? 'z' : 'x'] = -WALL / scale + L / 2;
  m.renderOrder = 4;
  return m;
}

// ---------- 脚印 ----------

const paw = canvasTexture(256, 256, (c) => {
  c.fillStyle = '#fff1d6'; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#8b4fd6';
  c.beginPath(); c.ellipse(128, 156, 46, 38, 0, 0, 7); c.fill();
  for (const [x, y] of [[66, 104], [106, 70], [150, 70], [190, 104]]) { c.beginPath(); c.ellipse(x, y, 19, 25, 0, 0, 7); c.fill(); }
});

export function makePad() {
  const g = new THREE.Group();
  const side = paint('#f0934e');
  const base = mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.16, 48), side, [0, 0.08, 0]);
  g.add(mesh(new THREE.TorusGeometry(0.63, 0.045, 12, 48), metal('#f0c566'), [0, 0.155, 0], { rot: [Math.PI / 2, 0, 0], cast: false }));
  const face = mesh(new THREE.CircleGeometry(0.58, 40), new THREE.MeshStandardMaterial({ map: paw, roughness: 0.8 }), [0, 0.165, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.3, 16), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.6;
  g.add(base, face, hit);
  g.userData = { hit, mark: (on) => side.color.set(on ? '#25c3e6' : '#f0934e') };
  return g;
}
