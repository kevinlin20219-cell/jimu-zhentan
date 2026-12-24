// 四个档位的动物，都站在原点、脸朝 +z，高约 1.7
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mesh, makeMonster } from './props.js';
import { toy, wood, paint, cloth, plush, metal, glow, bake } from './materials.js';

const ball = (r, c, pos, scale, opt = {}) => mesh(new THREE.SphereGeometry(r, opt.seg ?? (r > 0.25 ? 28 : r > 0.12 ? 20 : 14), Math.round((opt.seg ?? (r > 0.25 ? 28 : r > 0.12 ? 20 : 14)) * 0.72)), c, pos, { scale, ...opt });
const cone = (r, h, c, pos, rot, scale) => mesh(new THREE.ConeGeometry(r, h, 28), c, pos, { rot, scale });
const ring = (r, t, m, pos, opt = {}) => mesh(new THREE.TorusGeometry(r, t, t < 0.03 ? 6 : 10, opt.seg ?? 30, opt.arc ?? Math.PI * 2), m, pos, opt);
const lathe = (pts, m, pos, opt) => mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 40), m, pos, opt);
const INK = '#24121f', GOLD = '#f0bd4e';
const wet = (c) => toy(c, { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }); // 水汪汪的眼睛

// 眼睛：眼白、虹膜、瞳孔、两点高光、一条眼皮
function eyes(g, x, y, z, r, iris, tilt = 0, lid = null) {
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.add(ball(r * 1.55, wet('#fffdf8'), [0, 0, 0], [1, 1.1, 0.5], { cast: false }), ball(r * 1.12, wet(iris), [0, -r * 0.04, r * 0.42], [1, 1.08, 0.42], { cast: false }), ball(r * 0.78, wet(INK), [0, -r * 0.02, r * 0.62], [1, 1.08, 0.42], { cast: false }));
    e.add(ball(r * 0.27, glow('#ffffff', 1.3), [r * 0.34, r * 0.42, r * 0.92], undefined, { cast: false, seg: 12 }), ball(r * 0.13, glow('#ffffff', 1), [-r * 0.32, -r * 0.34, r * 0.92], undefined, { cast: false, seg: 10 }));
    if (lid) e.add(mesh(new THREE.SphereGeometry(r * 1.6, 22, 8, 0, Math.PI * 2, 0, 0.72), lid, [0, r * 0.05, -r * 0.02], { scale: [1.02, 1.12, 0.6], rot: [-0.1, 0, -s * 0.16], cast: false }));
    e.position.set(s * x, y, z); e.rotation.set(tilt, s * 0.28, 0);
    g.add(e);
  }
}
const blush = (g, x, y, z) => { for (const s of [-1, 1]) g.add(ball(0.085, plush('#ff9a9a'), [s * x, y, z], [1.15, 0.72, 0.4], { cast: false, seg: 16 })); };

// 侦探小鸡：格子猎鹿帽、放大镜
function chick() {
  const g = new THREE.Group(), y = () => plush('#ffd02c');
  g.add(ball(0.62, y(), [0, 0.6, 0], [1.02, 0.94, 0.98]), ball(0.5, y(), [0, 1.2, 0.05]), ball(0.4, plush('#ffe685'), [0, 0.52, 0.32], [1, 0.95, 0.72], { cast: false }));
  g.add(cone(0.14, 0.24, '#ff8a24', [0, 1.13, 0.6], [Math.PI / 2 - 0.12, 0, 0], [1.35, 1, 0.55]), cone(0.1, 0.14, '#e96f13', [0, 1.07, 0.55], [Math.PI / 2 + 0.25, 0, 0], [1.2, 1, 0.5]));
  eyes(g, 0.21, 1.27, 0.42, 0.085, '#6b3f1d'); blush(g, 0.35, 1.08, 0.4);
  for (const s of [-1, 1]) {
    for (const [k, r] of [[0, 0.3], [1, 0.24], [2, 0.18]]) g.add(ball(r, plush(k ? '#ffc31b' : '#ffcb24'), [s * (0.58 + k * 0.03), 0.74 - k * 0.17, -0.02 - k * 0.07], [0.36, 0.72, 1], { rot: [0.35 + k * 0.1, 0, s * 0.42], seg: 22 }));
    for (const d of [-0.5, 0, 0.5]) g.add(ball(0.08, '#ff8a24', [s * 0.24 + Math.sin(d) * 0.16, 0.055, 0.28 + Math.cos(d) * 0.13], [0.85, 0.7, 1.7], { rot: [0, d, 0], seg: 14 }));
    g.add(mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 14), '#f07b16', [s * 0.24, 0.13, 0.26]));
  }
  g.add(ball(0.12, y(), [0, 0.72, -0.62], [0.8, 0.7, 1.4], { rot: [0.7, 0, 0] }));
  const hat = new THREE.Group(), tweed = () => cloth('#a9743e');
  hat.add(mesh(new THREE.SphereGeometry(0.43, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), tweed(), [0, 0, 0], { scale: [1, 0.86, 1] }), ring(0.425, 0.045, cloth('#5d3a20'), [0, 0.02, 0], { rot: [Math.PI / 2, 0, 0] }), ball(0.06, cloth('#5d3a20'), [0, 0.38, 0]));
  for (const s of [1, -1]) hat.add(ball(0.34, cloth('#8a5a2e'), [0, -0.01, s * 0.46], [1.05, 0.13, 0.85], { rot: [s * 0.3, 0, 0] }));
  for (let i = 0; i < 6; i++) hat.add(ring(0.372, 0.008, cloth('#6f4724'), [0, 0, 0], { rot: [0, (i / 6) * Math.PI, 0], arc: Math.PI, seg: 24, scale: [1.165, 1.0, 1.165], cast: false }));
  hat.position.set(0, 1.52, 0.0); hat.rotation.set(-0.1, 0, 0.1);
  g.add(hat);
  const glass = new THREE.Group();
  glass.add(ring(0.2, 0.035, metal(GOLD), [0, 0.36, 0]), mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 14), wood('#7a4425'), [0, 0, 0]), mesh(new THREE.CircleGeometry(0.19, 32), new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.38, roughness: 0.02, clearcoat: 1, side: THREE.DoubleSide }), [0, 0.36, 0], { cast: false }));
  glass.position.set(0.66, 0.6, 0.36); glass.rotation.set(0.1, -0.2, -0.28);
  g.add(ball(0.13, y(), [0.64, 0.58, 0.36], [1.1, 0.8, 0.9])); // 翅膀尖握住手柄
  g.add(glass);
  return bake(g);
}

// 狐狸：蓝围巾、蓬松大尾巴
function fox() {
  const g = new THREE.Group(), o = () => plush('#ee7428'), w = () => plush('#fff3e0'), d = () => plush('#55291f');
  g.add(ball(0.5, o(), [0, 0.55, 0], [0.96, 1.12, 0.9]), ball(0.35, w(), [0, 0.52, 0.22], [0.92, 1.15, 0.76], { cast: false }), ball(0.54, o(), [0, 1.26, 0.04], [1.14, 0.94, 0.95], { seg: 40 }));
  for (const s of [-1, 1]) {
    g.add(cone(0.24, 0.52, o(), [s * 0.37, 1.76, 0], [-0.08, 0, -s * 0.24], [1, 1, 0.6]), cone(0.14, 0.34, plush('#ffd2b0'), [s * 0.365, 1.72, 0.085], [-0.08, 0, -s * 0.24], [1, 1, 0.5]), cone(0.1, 0.2, d(), [s * 0.428, 1.955, 0], [-0.08, 0, -s * 0.24], [1.05, 1, 0.64]));
    g.add(ball(0.29, w(), [s * 0.29, 1.1, 0.29], [1, 0.74, 0.82], { cast: false }), ball(0.12, w(), [s * 0.55, 1.12, 0.16], [1.3, 0.5, 0.6], { rot: [0, 0, s * 0.5], cast: false, seg: 16 }));
    g.add(ball(0.17, d(), [s * 0.24, 0.09, 0.22], [0.95, 0.58, 1.35]), mesh(new THREE.CapsuleGeometry(0.115, 0.26, 8, 18), o(), [s * 0.47, 0.66, 0.16], { rot: [-0.5, 0, s * 0.42] }), ball(0.115, d(), [s * 0.4, 0.5, 0.3]));
    g.add(ball(0.05, w(), [s * 0.2, 1.56, 0.47], [1.3, 0.6, 0.5], { rot: [0, 0, s * 0.35], cast: false, seg: 12 }));
  }
  g.add(ball(0.24, w(), [0, 1.09, 0.5], [0.95, 0.72, 1], { cast: false }), ball(0.085, wet(INK), [0, 1.17, 0.73], [1.2, 0.85, 0.8]));
  g.add(mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16, Math.PI), INK, [-0.06, 1.03, 0.715], { rot: [0, 0, Math.PI], cast: false }), mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16, Math.PI), INK, [0.06, 1.03, 0.715], { rot: [0, 0, Math.PI], cast: false }));
  eyes(g, 0.235, 1.33, 0.455, 0.082, '#a5631c', 0, o()); blush(g, 0.42, 1.14, 0.42);
  g.add(ring(0.4, 0.105, cloth('#2f7fb8'), [0, 0.92, 0.02], { rot: [Math.PI / 2 + 0.08, 0, 0], scale: [1, 0.95, 1] }), mesh(new RoundedBoxGeometry(0.2, 0.5, 0.08, 3, 0.035), cloth('#2f7fb8'), [0.24, 0.68, 0.45], { rot: [-0.16, 0.25, 0.16] }));
  for (const k of [0.56, 0.72]) g.add(mesh(new RoundedBoxGeometry(0.205, 0.05, 0.085, 2, 0.02), cloth('#fff3e0'), [0.24 + (0.7 - k) * 0.15, k, 0.452 + (0.7 - k) * 0.1], { rot: [-0.16, 0.25, 0.16], cast: false }));
  const tail = new THREE.Group();
  for (const [y, r, x] of [[0.1, 0.13, 0], [0.26, 0.21, 0.02], [0.44, 0.27, 0.06], [0.63, 0.275, 0.12]]) tail.add(ball(r, o(), [x, y, 0], [1, 1.1, 1]));
  tail.add(ball(0.225, w(), [0.19, 0.84, 0], [1, 1.05, 1]), cone(0.17, 0.3, w(), [0.27, 1.04, 0], [0, 0, -0.35]));
  tail.position.set(0.4, 0.2, -0.32); tail.rotation.set(-0.3, 0, -0.55);
  g.add(tail);
  return bake(g);
}

// 猫头鹰教授：金边眼镜、学士帽、领结
function owl() {
  const g = new THREE.Group(), p = () => plush('#7450bd'), l = () => plush('#cbb3f2');
  g.add(ball(0.66, p(), [0, 0.86, 0], [1, 1.22, 0.9], { seg: 44 }), ball(0.47, l(), [0, 0.6, 0.25], [0.96, 1.05, 0.77], { cast: false }));
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = (i - (3 - (r % 2)) / 2) * 0.2, y = 0.8 - r * 0.14; g.add(ball(0.075, plush(r % 2 ? '#9a7ad6' : '#8661c9'), [x, y, 0.585 - x * x * 0.55 - Math.abs(y - 0.6) * 0.13], [1, 0.75, 0.42], { cast: false, seg: 14 })); }
  for (const s of [-1, 1]) {
    g.add(ball(0.33, l(), [s * 0.25, 1.26, 0.37], [1, 1, 0.45], { cast: false }), ring(0.27, 0.036, metal(GOLD), [s * 0.265, 1.26, 0.6], { rot: [-0.06, s * 0.14, 0], seg: 44 }), ring(0.2, 0.02, metal(GOLD), [s * 0.6, 1.3, 0.35], { rot: [Math.PI / 2, 0, s * 0.4], arc: 1.5, seg: 14 }));
    g.add(cone(0.17, 0.4, p(), [s * 0.44, 1.7, 0.06], [0, 0, -s * 0.5], [1, 1, 0.6]), cone(0.09, 0.24, l(), [s * 0.44, 1.69, 0.13], [0, 0, -s * 0.5], [1, 1, 0.4]));
    for (const [k, y, r] of [[0, 0.95, 0.34], [1, 0.74, 0.29], [2, 0.54, 0.22]]) g.add(ball(r, plush(['#5b3aa3', '#6846b0', '#7855c0'][k]), [s * (0.64 - k * 0.015), y, -0.04 - k * 0.04], [0.3, 1, 0.95], { rot: [0.12, 0, s * 0.2], seg: 24 }));
    for (const d of [-0.45, 0, 0.45]) g.add(ball(0.085, '#ffa51f', [s * 0.25 + Math.sin(d) * 0.16, 0.06, 0.34 + Math.cos(d) * 0.1], [0.85, 0.75, 1.6], { rot: [0, d, 0], seg: 14 }));
    g.add(mesh(new THREE.CapsuleGeometry(0.1, 0.1, 6, 14), '#f0951a', [s * 0.25, 0.14, 0.3]));
  }
  eyes(g, 0.262, 1.26, 0.52, 0.12, '#f0a62a');
  g.add(ring(0.05, 0.022, metal(GOLD), [0, 1.3, 0.66], { arc: Math.PI, seg: 14 }), cone(0.095, 0.22, '#ffa51f', [0, 1.09, 0.65], [Math.PI * 0.86, 0, 0], [1, 1, 0.8]));
  for (const s of [-1, 1]) g.add(cone(0.11, 0.2, cloth('#d8443a'), [s * 0.11, 0.9, 0.62], [0.1, 0, s * Math.PI / 2], [1, 1, 0.55])); g.add(ball(0.055, cloth('#b8322a'), [0, 0.9, 0.64]));
  const cap = new THREE.Group();
  cap.add(mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.17, 32), cloth('#28335c'), [0, 0, 0]), mesh(new RoundedBoxGeometry(0.86, 0.05, 0.86, 2, 0.02), cloth('#31407a'), [0, 0.11, 0], { rot: [0, 0.6, 0] }), ball(0.045, metal(GOLD), [0, 0.15, 0]), mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), metal(GOLD), [0.21, 0.14, 0.05], { rot: [0, -0.25, Math.PI / 2] }), mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.22, 12), cloth(GOLD), [0.43, 0.02, 0.1]));
  cap.position.set(0, 1.74, 0.02); cap.rotation.set(0.06, 0, -0.08);
  g.add(cap);
  return bake(g);
}

// 小神龙：金角、鬃毛、红翅膀、怀里一颗龙珠
function dragon() {
  const g = new THREE.Group(), red = '#dd4a3c', cream = '#f0eaa8';
  const N = () => paint('#3fae5b'), D = () => paint('#2c8a46');
  g.add(ball(0.55, N(), [0, 0.6, 0], [1, 1.12, 0.95], { seg: 40 }), ball(0.42, paint(cream), [0, 0.55, 0.22], [0.9, 1.14, 0.8], { cast: false }), ball(0.52, N(), [0, 1.32, 0.04], [1.08, 0.93, 0.95], { seg: 40 }), ball(0.33, paint('#63c878'), [0, 1.15, 0.42], [1.2, 0.76, 0.9]));
  for (let i = 0; i < 5; i++) g.add(ring(0.37 - Math.abs(i - 1.8) * 0.045, 0.013, paint('#cdbf6c'), [0, 0.26 + i * 0.135, 0.21], { rot: [Math.PI / 2 - 0.08, 0, 0], arc: Math.PI, scale: [0.94, 0.86, 1], cast: false }));
  g.add(mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 26, 2.2), INK, [0, 1.17, 0.68], { rot: [0.1, 0, Math.PI + 0.47], cast: false }));
  for (const s of [-1, 1]) {
    g.add(ball(0.05, paint('#63c878'), [s * 0.13, 1.27, 0.66], undefined, { cast: false, seg: 14 }), ball(0.025, INK, [s * 0.14, 1.28, 0.7], undefined, { cast: false, seg: 10 }), cone(0.03, 0.07, '#ffffff', [s * 0.17, 0.99, 0.63], [Math.PI, 0, 0]));
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * 0.25, 1.66, -0.02], [s * 0.34, 1.86, -0.08], [s * 0.33, 2.06, -0.02]].map((v) => new THREE.Vector3(...v))), 14, 0.07, 12), metal(GOLD)), cone(0.07, 0.16, metal(GOLD), [s * 0.32, 2.12, 0.01], [0.25, 0, s * 0.12]), cone(0.05, 0.16, metal(GOLD), [s * 0.41, 1.9, -0.05], [0, 0, -s * 1.05]));
    g.add(cone(0.14, 0.36, N(), [s * 0.6, 1.44, 0], [0, 0, -s * 1.15], [1, 1, 0.5]), cone(0.08, 0.24, paint('#ffc7a8'), [s * 0.6, 1.435, 0.05], [0, 0, -s * 1.15], [1, 1, 0.4]));
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * 0.28, 1.12, 0.62], [s * 0.52, 1.2, 0.66], [s * 0.7, 1.06, 0.58], [s * 0.86, 1.14, 0.5]].map((v) => new THREE.Vector3(...v))), 20, 0.018, 8), metal(GOLD), [0, 0, 0], { cast: false })); // 龙须
    const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(s * 0.3, 0.62, s * 0.86, 0.72); wing.quadraticCurveTo(s * 0.68, 0.46, s * 0.76, 0.2); wing.quadraticCurveTo(s * 0.55, 0.28, s * 0.5, -0.04); wing.quadraticCurveTo(s * 0.32, 0.08, s * 0.18, -0.2);
    const wg = new THREE.Group(); wg.add(mesh(new THREE.ExtrudeGeometry(wing, { depth: 0.03, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 14 }), paint(red)));
    for (const [x, y] of [[0.86, 0.72], [0.74, 0.22], [0.49, 0]]) wg.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0.04), new THREE.Vector3(s * x * 0.96, y * 0.96, 0.05)), 2, 0.024, 8), metal(GOLD), [0, 0, 0], { cast: false }));
    wg.position.set(s * 0.36, 0.84, -0.32); wg.rotation.y = s * 0.35; g.add(wg);
    g.add(ball(0.19, N(), [s * 0.28, 0.09, 0.24], [0.95, 0.58, 1.3]), mesh(new THREE.CapsuleGeometry(0.105, 0.22, 8, 18), N(), [s * 0.44, 0.7, 0.28], { rot: [-0.9, 0, -s * 0.35] }));
    for (const d of [-0.35, 0, 0.35]) g.add(cone(0.028, 0.07, paint(cream), [s * 0.28 + d * 0.28, 0.07, 0.49], [Math.PI / 2, 0, 0]));
  }
  g.add(ball(0.17, toy('#ffb52e', { emissive: '#ff8a1c', emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1 }), [0, 0.66, 0.6]));
  eyes(g, 0.23, 1.47, 0.43, 0.095, '#e0912a', 0, paint('#3fae5b'));
  for (const [y, z, r, k] of [[1.86, 0.02, -0.15, 1], [1.8, -0.22, -0.6, 1.1], [1.58, -0.42, -1, 1.15], [1.26, -0.5, -1.4, 1], [0.92, -0.52, -1.5, 0.95], [0.6, -0.54, -1.65, 0.85]]) g.add(cone(0.13 * k, 0.3 * k, paint(red), [0, y, z], [r, 0, 0], [0.5, 1, 1]));
  for (let i = 0; i < 9; i++) { const a = i * 2.4; g.add(ball(0.05, D(), [Math.sin(a) * 0.5 * (i % 2 ? 1 : 0.9), 0.62 + ((i * 7) % 5) * 0.09, -0.26 - Math.abs(Math.cos(a)) * 0.14], [1, 1, 0.4], { cast: false, seg: 12 })); }
  const tail = new THREE.CatmullRomCurve3([[0, 0.3, -0.3], [0.42, 0.15, -0.55], [0.88, 0.2, -0.35], [1.02, 0.52, -0.15]].map((v) => new THREE.Vector3(...v)));
  g.add(mesh(new THREE.TubeGeometry(tail, 28, 0.13, 14), N()), cone(0.2, 0.36, paint(red), [1.05, 0.72, -0.1], [0.2, 0, -0.2], [1, 1, 0.45]), ball(0.15, paint(red), [1.03, 0.6, -0.12], [1, 0.8, 0.5]));
  return bake(g);
}

function king() { // 小怪兽的老大：皇冠、红披风、权杖
  const g = new THREE.Group(), m = makeMonster({ skin: '#3f56c9', sheen: '#b9c8ff', belly: '#b7c6ff', paw: '#2b3a96', spot: '#7f93ee' });
  m.remove(m.userData.shadow); m.scale.setScalar(1.28); g.add(m);
  const crown = new THREE.Group(), band = mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.2, 40, 1, true), metal(GOLD, { side: THREE.DoubleSide }), [0, 0, 0]);
  crown.add(band, ring(0.36, 0.035, metal(GOLD), [0, -0.1, 0], { rot: [Math.PI / 2, 0, 0] }), ring(0.4, 0.03, metal(GOLD), [0, 0.1, 0], { rot: [Math.PI / 2, 0, 0] }), ball(0.34, cloth('#b8322a'), [0, 0.02, 0], [1, 0.7, 1]));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.sin(a) * 0.4, z = Math.cos(a) * 0.4; crown.add(cone(0.1, 0.3, metal(GOLD), [x, 0.22, z], [0, 0, 0]), ball(0.052, toy(i % 2 ? '#3bb0e8' : '#e5383b', { roughness: 0.05, clearcoat: 1 }), [x, 0.39, z])); }
  crown.position.set(0, 1.86, 0); crown.rotation.set(0.06, 0, -0.1); g.add(crown);
  // 披风：背后一整片，领口有白毛边
  const geo = new THREE.CylinderGeometry(0.62, 1.12, 1.3, 40, 8, true, Math.PI * 0.62, Math.PI * 0.76), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.05 * Math.sin(a * 11) * (0.65 - p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  g.add(mesh(geo, cloth('#c8302b', { side: THREE.DoubleSide }), [0, 0.74, -0.02]));
  for (let i = 0; i < 13; i++) { const a = Math.PI * (0.56 + (i / 12) * 0.88); g.add(ball(0.12, plush('#fff4e2'), [Math.sin(a) * 0.7, 1.36, Math.cos(a) * 0.64 - 0.02], undefined, { seg: 14 })); }
  // 右手的权杖
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 16), metal(GOLD), [1.08, 0.82, 0.36], { rot: [0.05, 0, -0.08] }), ball(0.15, toy('#e5383b', { roughness: 0.05, clearcoat: 1 }), [1.14, 1.66, 0.4]), ring(0.13, 0.03, metal(GOLD), [1.135, 1.54, 0.395], { rot: [Math.PI / 2, 0, 0] }));
  return g;
}

export const ANIMALS = { chick: [chick, '#e98240'], fox: [fox, '#3a93a8'], owl: [owl, '#e9b03c'], dragon: [dragon, '#cf4338'], king: [king, '#6a4bb0'] };
export const makeAnimal = (id) => ANIMALS[id][0]();

// ---------- 图标用的小模型 ----------

const box = (w, h, d, c, pos, r = 0.08, opt) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), c, pos, opt);

export const ICONS = {
  camera() {
    const g = new THREE.Group();
    g.add(box(1.5, 1, 0.55, '#ff6b5a', [0, 0, 0], 0.18), box(0.5, 0.24, 0.4, '#fff1d6', [-0.1, 0.55, 0]), box(0.24, 0.16, 0.24, '#ffc93c', [0.5, 0.55, 0], 0.05));
    for (const [r, h, c, z] of [[0.4, 0.3, '#fff1d6', 0.36], [0.31, 0.32, '#2b3f66', 0.38], [0.18, 0.34, '#5bc6ee', 0.4]]) g.add(mesh(new THREE.CylinderGeometry(r, r, h, 32), c, [0, -0.04, z], { rot: [Math.PI / 2, 0, 0] }));
    return g;
  },
  bulb() {
    const g = new THREE.Group();
    g.add(ball(0.5, toy('#ffd93b', { emissive: '#ffb200', emissiveIntensity: 0.35, roughness: 0.15 }), [0, 0.35, 0], [1, 1.05, 1]), mesh(new THREE.CylinderGeometry(0.33, 0.22, 0.3, 24), '#ffd93b', [0, -0.12, 0]));
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.2 - i * 0.02, 0.06, 10, 24), '#8fa3b5', [0, -0.32 - i * 0.12, 0], { rot: [Math.PI / 2, 0, 0] }));
    return g;
  },
  house() {
    const g = new THREE.Group();
    g.add(box(1.1, 0.9, 0.9, '#fff1d6', [0, 0, 0]), mesh(new THREE.ConeGeometry(1.02, 0.75, 4), '#e5433a', [0, 0.8, 0], { rot: [0, Math.PI / 4, 0] }), box(0.34, 0.56, 0.1, '#2b9fb8', [0, -0.17, 0.44], 0.04));
    return g;
  },
  bell() {
    const g = new THREE.Group();
    const pts = [[0, 0.62], [0.2, 0.58], [0.36, 0.38], [0.4, 0], [0.5, -0.3], [0.66, -0.45], [0.62, -0.53], [0, -0.53]].map((p) => new THREE.Vector2(...p)).reverse();
    g.add(mesh(new THREE.LatheGeometry(pts, 40), '#ffc93c'), ball(0.16, '#e5433a', [0, -0.6, 0]), mesh(new THREE.TorusGeometry(0.12, 0.05, 10, 24), '#ffc93c', [0, 0.72, 0]));
    return g;
  },
  star() {
    const s = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.3 : 0.62, a = (i * Math.PI) / 5 + Math.PI / 2; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
    return mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 5 }), toy('#ffcb2e', { clearcoat: 1, roughness: 0.2 }));
  },
};
