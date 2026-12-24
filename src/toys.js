// 过关奖励：30 件玩具、5 枚奖章和礼物盒。能用房间里现成的就用现成的
import * as THREE from 'three';
import * as R from './room.js';
import { makeDuck, makeGem, mesh } from './props.js';
import { ANIMALS, makeAnimal } from './animals.js';
import { toy, wood, paint, cloth, metal, bake } from './materials.js';

const { box, cyl, sph, ring, tube, slab, lathe, at, group, starShape, FLAT } = R, PI = Math.PI;
const RED = '#d8443a', GOLD = '#f2b632', TEAL = '#2a93a6', CREAM = '#fff2da', PINE = '#e3b478', WALNUT = '#8a5633', PURPLE = '#8458bd';
const glass = () => toy('#d9f3fb', { transparent: true, opacity: 0.32, roughness: 0.04, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });

function telescope() {
  const g = new THREE.Group(), tube3 = new THREE.Group(), lie = { rot: [0, 0, PI / 2] };
  tube3.add(cyl(0.3, 0.3, 1.3, paint(TEAL), [0.55, 0, 0], lie), cyl(0.24, 0.24, 0.9, paint('#1d6577'), [-0.5, 0, 0], lie), cyl(0.17, 0.17, 0.6, metal(GOLD), [-1.15, 0, 0], lie), cyl(0.21, 0.17, 0.16, toy('#27405e'), [-1.48, 0, 0], lie), cyl(0.36, 0.33, 0.24, metal(GOLD), [1.25, 0, 0], lie));
  for (const [x, r] of [[-0.08, 0.31], [-0.92, 0.25], [0.95, 0.31]]) tube3.add(ring(r, 0.04, metal(GOLD), [x, 0, 0], { rot: [0, PI / 2, 0] }));
  tube3.add(cyl(0.3, 0.3, 0.03, toy('#8fd8f2', { roughness: 0.05, clearcoat: 1 }), [1.37, 0, 0], lie), cyl(0.07, 0.07, 0.6, metal('#d5dade'), [0.1, 0.4, 0], lie));
  for (const x of [-0.08, 0.28]) tube3.add(cyl(0.03, 0.03, 0.2, metal(GOLD), [x, 0.3, 0]));
  tube3.position.y = 2.2; tube3.rotation.z = 0.42;
  g.add(tube3, sph(0.17, metal(GOLD), [0, 1.86, 0]), cyl(0.2, 0.24, 0.2, wood(WALNUT), [0, 1.7, 0]));
  for (let i = 0; i < 3; i++) { const a = (i * PI * 2) / 3 + 0.5, x = Math.sin(a), z = Math.cos(a); g.add(tube([[x * 0.12, 1.68, z * 0.12], [x * 0.5, 0.85, z * 0.5], [x * 0.86, 0.06, z * 0.86]], 0.07, wood(PINE)), sph(0.1, metal(GOLD), [x * 0.88, 0.08, z * 0.88])); }
  return bake(g);
}

function magnifier() {
  const g = new THREE.Group();
  g.add(ring(0.95, 0.12, metal(GOLD), [0, 0, 0], { seg: 64, t: 16 }), ring(0.83, 0.035, metal('#c98d2c'), [0, 0, 0.06], { seg: 64 }), cyl(0.13, 0.13, 0.3, metal(GOLD), [0, -1.16, 0]), lathe([[0, 0], [0.13, 0.02], [0.2, 0.24], [0.17, 0.7], [0.2, 1.1], [0.14, 1.3], [0, 1.3]], wood(WALNUT), [0, -2.6, 0]), ring(0.185, 0.03, metal(GOLD), [0, -1.52, 0], FLAT), sph(0.12, metal(GOLD), [0, -2.6, 0]));
  bake(g);
  g.add(sph(0.86, glass(), [0, 0, 0], [1, 1, 0.16], { cast: false }), tube([[-0.5, 0.36, 0.15], [-0.3, 0.55, 0.15], [-0.02, 0.62, 0.15]], 0.045, toy('#ffffff'), { cast: false }));
  g.rotation.z = 0.5;
  return group(g);
}

function hourglass() {
  const g = new THREE.Group();
  for (const y of [0.1, 2.5]) g.add(cyl(0.86, 0.9, 0.2, wood(WALNUT), [0, y, 0]), ring(0.86, 0.05, metal(GOLD), [0, y, 0], FLAT));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.sin(a) * 0.72, z = Math.cos(a) * 0.72; g.add(lathe([[0.05, 0], [0.09, 0.3], [0.05, 0.6], [0.08, 1.15], [0.05, 1.7], [0.09, 2], [0.05, 2.3]], wood(PINE), [x, 0.15, z], 16)); }
  const sand = () => toy('#f3c14a', { roughness: 0.95 });
  g.add(lathe([[0, 0], [0.5, 0], [0.5, 0.12], [0.28, 0.4], [0, 0.58]], sand(), [0, 0.24, 0]), lathe([[0.02, 0], [0.12, 0.14], [0.4, 0.42], [0.47, 0.6], [0, 0.56]], sand(), [0, 1.32, 0]), cyl(0.018, 0.018, 0.6, sand(), [0, 1.05, 0]));
  bake(g);
  const m = lathe([[0.5, 0], [0.58, 0.2], [0.52, 0.55], [0.2, 0.92], [0.07, 1.08], [0.2, 1.24], [0.52, 1.6], [0.58, 1.95], [0.5, 2.16]], glass(), [0, 0.21, 0]); m.castShadow = false; g.add(m);
  return g;
}

function boat() {
  const g = new THREE.Group(), side = new THREE.Shape(); // 船身是侧面轮廓挤出来的
  side.moveTo(-1.35, 0.75); side.lineTo(1.6, 0.85); side.quadraticCurveTo(1.15, 0.08, 0.7, 0.05); side.lineTo(-0.95, 0.05); side.quadraticCurveTo(-1.3, 0.2, -1.35, 0.75);
  const hull = slab(side, 0.7, paint(RED), [0, 0, -0.35], { b: 0.12 }), sail = (pts, c, z) => slab(pts, 0.03, cloth(c, { side: THREE.DoubleSide }), [0, 0, z], { b: 0.02 });
  g.add(hull, box(2.5, 0.07, 0.72, wood(PINE), [0.02, 0.92, 0], 0.03), box(2.75, 0.09, 0.98, paint(CREAM), [0.02, 0.62, 0], 0.03), cyl(0.055, 0.07, 2.7, wood(WALNUT), [0.1, 2.2, 0]), cyl(0.04, 0.04, 1.5, wood(WALNUT), [-0.6, 1.25, 0], { rot: [0, 0, PI / 2] }));
  g.add(sail([[0.02, 1.32], [0.02, 3.35], [-1.3, 1.32]], CREAM, 0), sail([[0.2, 1.25], [0.2, 3.1], [1.35, 1.12]], GOLD, 0.02), slab(starShape(0.24), 0.03, paint(RED), [-0.36, 1.85, 0.05], { b: 0.01 }), sail([[0.12, 3.6], [0.12, 3.35], [0.6, 3.48]], RED, 0), box(0.6, 0.36, 0.5, paint(TEAL), [-0.75, 1.1, 0], 0.06), sph(0.06, metal(GOLD), [0.1, 3.6, 0]));
  for (const s of [-1, 1]) for (const x of [-0.5, 0.1, 0.7]) g.add(ring(0.1, 0.03, metal(GOLD), [x, 0.36, s * 0.47], { t: 8 }));
  return bake(g);
}

function crown() {
  const g = new THREE.Group(), n = 8, gold = () => metal('#f4c23c');
  g.add(box(2.7, 0.5, 2.7, cloth('#7a3fa8'), [0, 0.28, 0], 0.24)); // 紫色软垫
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(sph(0.12, metal(GOLD), [x * 1.3, 0.26, z * 1.3]));
  g.add(ring(1, 0.08, gold(), [0, 0.62, 0], FLAT), ring(1, 0.06, gold(), [0, 0.98, 0], FLAT), mesh(new THREE.CylinderGeometry(1, 1, 0.4, 48, 1, true), metal('#eab22e', { side: THREE.DoubleSide }), [0, 0.8, 0]));
  g.add(sph(0.9, cloth('#b8322a'), [0, 0.92, 0], [1, 0.62, 1]));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, big = i % 2 === 0, h = big ? 0.85 : 0.55, p = slab([[-0.3, 0], [0, h], [0.3, 0]], 0.05, gold(), [0, 0, -0.03], { b: 0.03 });
    const o = group(p, sph(big ? 0.12 : 0.085, big ? toy(['#e5383b', '#2f7fc4', '#4fa65a', '#e5383b'][i / 2], { roughness: 0.05, clearcoat: 1 }) : gold(), [0, h + 0.08, 0]), sph(0.1, toy(big ? '#3bb0e8' : '#e5383b', { roughness: 0.05, clearcoat: 1 }), [0, -0.18, 0.05], [1, 1.2, 0.6]));
    g.add(at(o, Math.sin(a), 0.98, Math.cos(a), a));
  }
  return bake(g);
}

function trophy() {
  const g = new THREE.Group(), gold = () => metal('#f4c23c');
  g.add(box(1.5, 0.45, 1.5, wood(WALNUT), [0, 0.22, 0], 0.06), box(1.2, 0.24, 1.2, wood('#6f4024'), [0, 0.55, 0], 0.05), box(0.8, 0.24, 0.04, gold(), [0, 0.24, 0.76], 0.02));
  g.add(lathe([[0, 0], [0.5, 0], [0.46, 0.1], [0.16, 0.26], [0.1, 0.5], [0.19, 0.62], [0.1, 0.74], [0.3, 0.92], [0.72, 1.35], [0.86, 1.95], [0.92, 2.3], [0.84, 2.3], [0.76, 1.95], [0.6, 1.45], [0, 1.1]], gold(), [0, 0.66, 0], 56), ring(0.89, 0.05, gold(), [0, 2.95, 0], FLAT));
  for (const s of [-1, 1]) g.add(tube([[s * 0.84, 2.65, 0], [s * 1.35, 2.75, 0], [s * 1.42, 2.2, 0], [s * 1.0, 1.75, 0], [s * 0.62, 1.8, 0]], 0.075, gold()));
  g.add(slab(starShape(0.4), 0.08, paint(RED), [0, 2.35, 0.84], { b: 0.04, rot: [-0.12, 0, 0] }));
  return bake(g);
}

function crystal() { // 小怪兽偷的那种宝石，大一号，放在软垫上
  const s = makeGem().userData.stone; s.scale.setScalar(2.4); s.position.y = 1.5;
  const base = group(box(1.9, 0.42, 1.9, cloth('#b8322a'), [0, 0.22, 0], 0.2), ring(0.42, 0.07, metal(GOLD), [0, 0.52, 0], FLAT));
  for (const x of [-1, 1]) for (const z of [-1, 1]) base.add(sph(0.1, metal(GOLD), [x * 0.92, 0.2, z * 0.92]));
  return group(bake(base), s);
}

function drum() {
  const g = new THREE.Group();
  g.add(cyl(1, 1, 1.1, paint(RED), [0, 0.7, 0], { seg: 56 }), cyl(0.96, 0.96, 0.06, cloth('#fff6e4'), [0, 1.29, 0], { seg: 56 }));
  for (const y of [0.16, 1.24]) g.add(ring(1.01, 0.08, metal(GOLD), [0, y, 0], { ...FLAT, seg: 56 }));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, b = ((i + 1) / 16) * PI * 2, [y, z] = i % 2 ? [0.24, 1.16] : [1.16, 0.24]; g.add(tube([[Math.sin(a) * 1.03, y, Math.cos(a) * 1.03], [Math.sin((a + b) / 2) * 1.05, 0.7, Math.cos((a + b) / 2) * 1.05], [Math.sin(b) * 1.03, z, Math.cos(b) * 1.03]], 0.028, cloth(CREAM), { seg: 8 })); }
  for (const s of [-1, 1]) g.add(at(group(cyl(0.05, 0.07, 1.7, wood(PINE), [0, 0, 0], { rot: [0, 0, PI / 2] }), sph(0.13, wood(PINE), [0.88, 0, 0])), s * 0.12, 1.42, 0.05 * s, s * 0.6 + (s > 0 ? 0 : PI)));
  return bake(g);
}

function lighthouse() {
  const g = new THREE.Group();
  for (const [x, z, r] of [[0, 0, 1.15], [0.8, 0.35, 0.55], [-0.75, 0.4, 0.6], [0.2, 0.85, 0.5]]) g.add(sph(r, paint('#8d8f98'), [x, 0.12, z], [1, 0.42, 1]));
  for (let i = 0; i < 5; i++) { const a = 0.72 - i * 0.075, b = 0.72 - (i + 1) * 0.075; g.add(cyl(b, a, 0.56, paint(i % 2 ? '#fff6e6' : RED), [0, 0.6 + i * 0.56, 0], { seg: 40 })); }
  g.add(cyl(0.56, 0.5, 0.14, paint('#27405e'), [0, 3.2, 0]), ring(0.54, 0.03, metal(GOLD), [0, 3.5, 0], FLAT), cyl(0.27, 0.27, 0.56, toy('#ffe48a', { emissive: '#ffc23a', emissiveIntensity: 1.1 }), [0, 3.55, 0]), lathe([[0, 0.5], [0.12, 0.42], [0.44, 0], [0, 0]], paint(RED), [0, 3.84, 0]), sph(0.08, metal(GOLD), [0, 4.38, 0]));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; g.add(cyl(0.02, 0.02, 0.3, metal(GOLD), [Math.sin(a) * 0.54, 3.36, Math.cos(a) * 0.54])); }
  g.add(box(0.34, 0.58, 0.1, wood(WALNUT), [0, 0.62, 0.69], 0.05), box(0.2, 0.26, 0.08, toy('#ffe48a'), [0, 1.75, 0.55], 0.03), box(0.18, 0.24, 0.08, toy('#ffe48a'), [0, 2.55, 0.45], 0.03));
  return bake(g);
}

function ufo() {
  const g = new THREE.Group(), steel = metal('#b9c6d6');
  g.add(lathe([[0, 0], [0.5, 0.02], [1.1, 0.26], [1.62, 0.52], [1.66, 0.6], [1.1, 0.78], [0.72, 0.86], [0, 0.88]], steel, [0, 0.75, 0], 64), ring(1.64, 0.06, metal(GOLD), [0, 1.31, 0], { ...FLAT, seg: 64 }), ring(0.74, 0.06, metal(GOLD), [0, 1.6, 0], { ...FLAT, seg: 48 }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, c = ['#ff6a5c', '#ffd24a', '#5fd18a', '#5bc6ee'][i % 4]; g.add(sph(0.105, toy(c, { emissive: c, emissiveIntensity: 0.5 }), [Math.sin(a) * 1.32, 1.47, Math.cos(a) * 1.32], undefined, { seg: 14 })); }
  for (let i = 0; i < 3; i++) { const a = (i * PI * 2) / 3 + 0.5; g.add(tube([[Math.sin(a) * 0.7, 0.86, Math.cos(a) * 0.7], [Math.sin(a) * 1.05, 0.1, Math.cos(a) * 1.05]], 0.055, metal('#7d8fa3')), sph(0.16, metal(GOLD), [Math.sin(a) * 1.07, 0.08, Math.cos(a) * 1.07], [1, 0.5, 1])); }
  // 里面坐着一个小绿人
  g.add(sph(0.33, paint('#6cc36a'), [0, 1.86, 0], [1, 1.1, 0.95]));
  for (const s of [-1, 1]) g.add(sph(0.1, '#1b1220', [s * 0.13, 1.92, 0.27], [0.9, 1.3, 0.6], { rot: [0, 0, s * -0.3] }), tube([[s * 0.1, 2.16, 0], [s * 0.18, 2.32, 0]], 0.02, paint('#6cc36a')), sph(0.05, paint(GOLD), [s * 0.18, 2.34, 0]));
  bake(g); const dome = mesh(new THREE.SphereGeometry(0.72, 40, 20, 0, PI * 2, 0, PI / 2), glass(), [0, 1.6, 0], { cast: false, scale: [1, 1.25, 1] }); g.add(dome);
  return g;
}

function windmill() {
  const g = new THREE.Group(), sails = new THREE.Group();
  g.add(cyl(1.15, 1.25, 0.16, paint('#6fb865'), [0, 0.08, 0]), cyl(0.56, 0.86, 2, paint(CREAM), [0, 1.16, 0], { seg: 8 }), cyl(0.62, 0.62, 0.12, wood(WALNUT), [0, 2.2, 0], { seg: 8 }), mesh(new THREE.ConeGeometry(0.74, 0.8, 8), paint(RED), [0, 2.65, 0]), box(0.42, 0.72, 0.12, wood(WALNUT), [0, 0.52, 0.76], 0.06), sph(0.04, metal(GOLD), [0.12, 0.52, 0.85]));
  for (const y of [1.25, 1.75]) g.add(cyl(0.15, 0.15, 0.1, toy('#8fd8f2', { roughness: 0.05 }), [0, y, 0.7 - y * 0.09], FLAT), ring(0.16, 0.03, wood(WALNUT), [0, y, 0.75 - y * 0.09], { t: 8 }));
  for (let i = 0; i < 4; i++) { const w = group(box(0.07, 1.35, 0.07, wood(WALNUT), [0, 0.68, 0], 0.02), box(0.36, 1, 0.03, cloth(i % 2 ? GOLD : TEAL), [0.21, 0.82, 0], 0.01)); for (let k = 0; k < 4; k++) w.add(box(0.4, 0.035, 0.05, wood(PINE), [0.2, 0.36 + k * 0.31, 0.01], 0.01)); w.rotation.z = (i * PI) / 2 + 0.35; sails.add(w); }
  sails.add(sph(0.14, metal(GOLD), [0, 0, 0.06])); sails.position.set(0, 2.42, 0.78); g.add(cyl(0.06, 0.06, 0.5, wood(WALNUT), [0, 2.42, 0.55], FLAT), sails);
  for (const [x, z, c] of [[-0.85, 0.55, RED], [0.9, 0.5, GOLD], [-0.95, -0.2, PURPLE], [0.7, 0.78, '#ef8fae']]) g.add(sph(0.09, paint(c), [x, 0.26, z]));
  return bake(g);
}

function carousel() {
  const g = new THREE.Group(), n = 6;
  g.add(cyl(1.5, 1.6, 0.2, paint(TEAL), [0, 0.1, 0], { seg: 56 }), cyl(1.4, 1.4, 0.08, wood(PINE), [0, 0.24, 0], { seg: 56 }), ring(1.5, 0.05, metal(GOLD), [0, 0.2, 0], { ...FLAT, seg: 56 }), cyl(0.26, 0.3, 2, paint(CREAM), [0, 1.24, 0]), sph(0.12, metal(GOLD), [0, 3.24, 0]));
  for (let i = 0; i < 12; i++) { // 红白相间的顶棚
    const roof = mesh(new THREE.CylinderGeometry(0.05, 1.62, 0.85, 4, 1, false, (i / 12) * PI * 2, PI / 6), paint(i % 2 ? '#fff6e6' : RED), [0, 2.74, 0]); g.add(roof);
    const a = ((i + 0.5) / 12) * PI * 2; g.add(sph(0.17, paint(i % 2 ? RED : GOLD), [Math.sin(a) * 1.56, 2.28, Math.cos(a) * 1.56], [1, 0.8, 0.5], { rot: [0, a, 0] }));
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, y = i % 2 ? 0.82 : 1.05, c = [CREAM, '#ef8fae', GOLD][i % 3], h = new THREE.Group();
    h.add(sph(0.2, paint(c), [0, 0, 0], [1.6, 0.95, 0.85]), cyl(0.09, 0.12, 0.34, paint(c), [0.28, 0.2, 0], { rot: [0, 0, -0.5] }), sph(0.12, paint(c), [0.42, 0.36, 0], [1.4, 0.9, 0.8]), box(0.24, 0.07, 0.36, cloth(RED), [-0.02, 0.18, 0], 0.03), tube([[-0.3, 0.05, 0], [-0.44, 0, 0], [-0.46, -0.2, 0]], 0.045, paint(PURPLE), { seg: 8 }), sph(0.1, paint(PURPLE), [0.24, 0.32, 0], [0.7, 1.5, 0.5]));
    for (const [x, r] of [[0.2, -0.5], [-0.2, 0.5]]) for (const s of [-1, 1]) h.add(cyl(0.035, 0.045, 0.32, paint(c), [x, -0.22, s * 0.09], { rot: [0, 0, r] }));
    g.add(at(h, Math.sin(a) * 1.05, y, Math.cos(a) * 1.05, a), cyl(0.03, 0.03, 2, metal(GOLD), [Math.sin(a) * 1.05, 1.28, Math.cos(a) * 1.05]));
  }
  return bake(g);
}

function throne() {
  const g = new THREE.Group(), gold = () => metal('#f4c23c'), red = () => cloth('#b8322a');
  g.add(box(2.3, 0.2, 2, paint('#5a3f99'), [0, 0.1, 0.1], 0.05), box(1.9, 0.16, 1.7, paint('#6f52b5'), [0, 0.28, 0], 0.05), box(1.4, 0.4, 1.2, gold(), [0, 0.72, 0], 0.08), box(1.16, 0.24, 1.06, red(), [0, 0.98, 0.06], 0.1), box(1.4, 1.9, 0.2, gold(), [0, 1.8, -0.55], 0.1), box(1.08, 1.45, 0.14, red(), [0, 1.78, -0.45], 0.08));
  for (const s of [-1, 1]) g.add(box(0.2, 0.16, 1.15, gold(), [s * 0.7, 1.4, 0], 0.07), cyl(0.07, 0.07, 0.5, gold(), [s * 0.7, 1.12, 0.45]), sph(0.15, gold(), [s * 0.7, 1.42, 0.58]), cyl(0.09, 0.11, 0.4, gold(), [s * 0.58, 0.5, 0.48]), sph(0.15, toy('#e5383b', { roughness: 0.05, clearcoat: 1 }), [s * 0.66, 2.86, -0.55]));
  for (let i = -1; i < 2; i++) g.add(mesh(new THREE.ConeGeometry(0.2, i ? 0.4 : 0.6, 20), gold(), [i * 0.38, i ? 2.9 : 3, -0.55]), sph(0.08, toy(i ? '#3bb0e8' : '#e5383b', { roughness: 0.05, clearcoat: 1 }), [i * 0.38, i ? 3.14 : 3.34, -0.55]));
  for (const [x, y] of [[-0.28, 2.2], [0.28, 2.2], [0, 1.8], [-0.28, 1.42], [0.28, 1.42]]) g.add(sph(0.05, gold(), [x, y, -0.37], [1, 1, 0.5]));
  return bake(g);
}

const engine = () => { const c = R.train().userData.cars[0]; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); return c; };

const MAKE = { ball: R.beachBall, stacker: R.ringStacker, duck: makeDuck, abc: R.abcBlocks, rainbow: R.rainbow, teddy: () => bake(R.teddy()), crayons: R.crayons, xylophone: R.xylophone, book: R.book, balloons: R.balloons, telescope, train: engine, hourglass, magnifier, globe: () => bake(R.globe()), plant: R.plant, boat, castle: R.castle, robot: () => bake(R.robot()), chest: R.toyChest, rocket: R.rocket, crown, crystal, trophy, drum, lighthouse, ufo, windmill, carousel, throne };
export const makeToy = (id) => MAKE[id]();

export function makeMedal(id) { // 金牌、缎带，正中间站着这一章的动物
  const g = new THREE.Group(), color = ANIMALS[id][1], animal = makeAnimal(id);
  for (const s of [-1, 1]) g.add(slab([[-0.36, 0], [0.36, 0], [0.36, -1.5], [0, -1.2], [-0.36, -1.5]], 0.05, cloth(s > 0 ? RED : PURPLE), [s * 0.5, -0.75, -0.16], { rot: [0, 0, s * 0.3], b: 0.02 }));
  g.add(cyl(1.36, 1.36, 0.16, metal('#f4c23c'), [0, 0, 0], { ...FLAT, seg: 64 }), ring(1.3, 0.11, metal('#f4c23c'), [0, 0, 0.08], { seg: 72 }), cyl(1.16, 1.16, 0.04, paint(color), [0, 0, 0.09], { ...FLAT, seg: 64 }));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; g.add(sph(0.05, metal('#fff0c0'), [Math.sin(a) * 1.3, Math.cos(a) * 1.3, 0.19], undefined, { seg: 10 })); }
  bake(g);
  animal.scale.set(0.82, 0.82, 0.5); animal.position.set(0, -0.98, 0.42); g.add(animal);
  return g;
}

export function makeGift(color = RED) { // 盒子和盖子分开，盖子能飞起来
  const base = bake(group(box(2, 1.5, 2, paint(color), [0, 0.76, 0], 0.08), box(0.36, 1.52, 2.04, cloth(CREAM), [0, 0.76, 0], 0.04), box(2.04, 1.52, 0.36, cloth(CREAM), [0, 0.76, 0], 0.04)));
  const lid = group(box(2.2, 0.38, 2.2, paint('#ef6a5e'), [0, 0, 0], 0.08), box(0.38, 0.4, 2.24, cloth(CREAM), [0, 0, 0], 0.04), box(2.24, 0.4, 0.38, cloth(CREAM), [0, 0, 0], 0.04), sph(0.17, cloth(GOLD), [0, 0.32, 0]));
  for (const s of [-1, 1]) lid.add(ring(0.32, 0.1, cloth(GOLD), [s * 0.36, 0.42, 0], { rot: [0, 0, s * 0.5], scale: [1.15, 0.75, 1] }));
  return { base, lid: bake(lid) };
}

export function makeStand(gold) { // 展示用的小圆台；三颗星换成金的
  const m = () => (gold ? metal('#f4c23c') : wood('#9a6238')), g = group(cyl(gold ? 1.7 : 1.5, gold ? 1.78 : 1.58, 0.16, m(), [0, 0.08, 0], { seg: 64 }), cyl(1.38, 1.42, 0.18, gold ? metal('#ffdc73') : paint(CREAM), [0, 0.23, 0], { seg: 64 }), ring(1.39, 0.045, metal(GOLD), [0, 0.31, 0], { ...FLAT, seg: 64 }));
  if (gold) for (let i = 0; i < 3; i++) { const t = (i - 1) * 0.24; g.add(at(slab(starShape(0.13), 0.03, paint(RED), [0, 0, 0], { b: 0.015 }), Math.sin(t) * 1.52, 0.275, Math.cos(t) * 1.52, t)); }
  return bake(g);
}
