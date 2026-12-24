// 过关奖励：24 件玩具、4 枚奖章和礼物盒。能用房间里现成的就用现成的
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

const engine = () => { const c = R.train().userData.cars[0]; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); return c; };

const MAKE = { ball: R.beachBall, stacker: R.ringStacker, duck: makeDuck, abc: R.abcBlocks, rainbow: R.rainbow, teddy: () => bake(R.teddy()), crayons: R.crayons, xylophone: R.xylophone, book: R.book, balloons: R.balloons, telescope, train: engine, hourglass, magnifier, globe: () => bake(R.globe()), plant: R.plant, boat, castle: R.castle, robot: () => bake(R.robot()), chest: R.toyChest, rocket: R.rocket, crown, crystal, trophy };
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
