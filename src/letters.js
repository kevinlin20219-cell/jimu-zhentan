// 立体字：把字形轮廓挤出成 3D，外面再包一层彩色厚边
import * as THREE from 'three';
import { GLYPHS } from './glyphs.js';
import { mesh } from './props.js';
import { toy, metal } from './materials.js';

const cache = new Map();

function shapesOf(ch) {
  if (cache.has(ch)) return cache.get(ch);
  const paths = [];
  let p = null;
  for (const [, op, args] of GLYPHS[ch].p.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = args.split(' ').map((v, i) => (i % 2 ? -v : +v) / 1000);
    if (op === 'M') { p = new THREE.Path(); paths.push(p); p.moveTo(...n); }
    else if (op === 'L') p.lineTo(...n);
    else if (op === 'Q') p.quadraticCurveTo(...n);
    else if (op === 'C') p.bezierCurveTo(...n);
  }
  // 面积最大的轮廓是外形，方向和它相反的是洞
  const loops = paths.map((path) => ({ path, pts: path.getPoints(4) })).filter((l) => l.pts.length > 2);
  for (const l of loops) l.area = THREE.ShapeUtils.area(l.pts);
  const sign = Math.sign(loops.reduce((a, b) => (Math.abs(b.area) > Math.abs(a.area) ? b : a)).area);
  const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };
  const outer = loops.filter((l) => Math.sign(l.area) === sign).map((l) => ({ ...l, shape: new THREE.Shape(l.pts) }));
  for (const h of loops.filter((l) => Math.sign(l.area) !== sign)) outer.find((o) => inside(h.pts[0], o.pts))?.shape.holes.push(new THREE.Path(h.pts));
  const shapes = outer.map((o) => o.shape);
  cache.set(ch, shapes);
  return shapes;
}

export const canWrite = (text) => [...text].every((c) => GLYPHS[c]);

// 返回一组字，每个字是一个子物体，方便一个个跳
export function makeLetters(text, { size = 1, front = '#ffffff', back = '#dd3f36', edge = 0.075, depth = 0.16, trim = null, shine = 0 } = {}) {
  const g = new THREE.Group();
  const face = toy(front, { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: front, emissiveIntensity: shine }), rim = toy(back, { roughness: 0.28, clearcoat: 1 }), gild = trim && metal(trim);
  const gap = 0.04, widths = [...text].map((c) => GLYPHS[c].w / 1000 + gap), total = widths.reduce((a, b) => a + b, 0) - gap;
  let x = -total / 2;
  [...text].forEach((c, i) => {
    const one = new THREE.Group(), shapes = shapesOf(c), w = widths[i] - gap;
    const a = new THREE.ExtrudeGeometry(shapes, { depth, bevelThickness: 0.035, bevelSize: 0.012, bevelSegments: 2, curveSegments: 4 });
    const b = new THREE.ExtrudeGeometry(shapes, { depth: depth * 0.9, bevelThickness: 0.05, bevelSize: edge, bevelSegments: 2, curveSegments: 4 });
    for (const geo of [a, b]) geo.translate(-w / 2, -0.36, 0);
    one.add(mesh(a, face, [0, 0, 0.06]), mesh(b, rim, [0, 0, -depth * 0.9]));
    if (gild) { const t = new THREE.ExtrudeGeometry(shapes, { depth: depth * 0.4, bevelThickness: 0.05, bevelSize: edge + 0.04, bevelSegments: 2, curveSegments: 4 }); t.translate(-w / 2, -0.36, 0); one.add(mesh(t, gild, [0, 0, -depth * 1.5])); }
    one.position.x = x + w / 2; x += widths[i];
    g.add(one);
  });
  g.scale.setScalar(size);
  return g;
}
