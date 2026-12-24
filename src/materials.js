// 材质：塑料、木头、烤漆、布、毛绒、金属。细节在着色器里现算，不用贴图
import * as THREE from 'three';

export const detail = { value: 1 }; // 低画质时关掉细节

const COMMON = /* glsl */`
uniform float uDetail; varying vec3 vP;
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// 太远看不清的细节淡掉，避免闪烁
float aa(float freq) { vec3 w = fwidth(vP) * freq; return 1. - smoothstep(.3, 1., max(w.x, max(w.y, w.z))); }
vec3 dent(vec3 n, float h, float k) {
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  return normalize(abs(det) * n - k * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}`;

// 每种材质：参数、颜色和高度怎么变。q 是细节坐标，x 沿着物体最长的方向
const KINDS = {
  plastic: { p: { roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.18 }, amp: 0, code: 'r = (vn(q * 5.) - .5) * .18;' },
  wood: { p: { roughness: 0.55 }, amp: 0.004, code: `
    float g = vn(q * vec3(.9, 9., 9.) + vn(q * 1.3) * 2.2), fine = mix(.5, vn(q * vec3(4., 60., 60.)), aa(60.));
    tint = mix(vec3(.72, .64, .56), vec3(1.1), g) * (.9 + .2 * fine); h = fine; r = (.5 - g) * .2;` },
  paint: { p: { roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25 }, amp: 0.0022, code: `
    float g = vn(q * vec3(1., 12., 12.)), fine = mix(.5, vn(q * vec3(4., 55., 55.)), aa(55.));
    tint = vec3(.93 + .1 * g + .04 * fine); h = fine; r = (.5 - g) * .14;` },
  cloth: { p: { roughness: 0.95 }, amp: 0.006, code: `
    float k = aa(26.), w = sin(q.x * 80.) * sin((q.y + q.z) * 80.);
    h = w * k; tint = vec3(.97 + .07 * w * k + (vn(q * 3.) - .5) * .1);` },
  plush: { p: { roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color('#fff0dc') }, amp: 0.011, code: `
    float k = aa(20.), n = vn(q * vec3(13., 20., 20.)) * .65 + vn(q * 34. + 7.) * .35;
    h = n * k; tint = vec3(mix(.98, .89 + .18 * n, k) * (.95 + .1 * vn(q * 3.)));` },
  puff: { p: { roughness: 1, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff') }, amp: 0, code: 'tint = vec3(.96 + .06 * vn(q * 3.));' },
  metal: { p: { roughness: 0.28, metalness: 0.9 }, amp: 0, code: 'r = (vn(q * 7.) - .5) * .2;' },
};

export function material(kind, color, extra = {}) {
  const K = KINDS[kind], m = new THREE.MeshPhysicalMaterial({ color, ...K.p, ...extra });
  m.userData = { kind, bake: Object.keys(extra).length === 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDetail = detail;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;\n#ifdef BAKED\nattribute vec3 local;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef BAKED\nvP = local;\n#elif defined(USE_INSTANCING)\nvP = position * vec3(length(instanceMatrix[0]), length(instanceMatrix[1]), length(instanceMatrix[2])) + instanceMatrix[3].yzx * 1.7;\n#else\nvP = position;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 tint = vec3(1.); float h = 0., r = 0.; vec3 q = vP;
        if (uDetail > .5) { ${K.code} } diffuseColor.rgb *= tint;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + r, .04, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${K.amp ? `if (uDetail > .5) normal = dent(normal, h, ${K.amp.toFixed(4)});` : ''}`);
  };
  m.customProgramCacheKey = () => kind;
  return m;
}
export const toy = (color, extra) => material('plastic', color, extra);
export const wood = (color, extra) => material('wood', color, extra);
export const paint = (color, extra) => material('paint', color, extra);
export const cloth = (color, extra) => material('cloth', color, extra);
export const plush = (color, extra) => material('plush', color, extra);
export const puff = (color, extra) => material('puff', color, extra);
export const metal = (color, extra) => material('metal', color, extra);
export const glow = (color, power = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

// 把一组不会互相移动的小零件并成几块，一次画完
let seed = 1;
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.material.userData.bake) return;
    const id = `${o.material.userData.kind}|${o.castShadow}`;
    if (!bins.has(id)) bins.set(id, []);
    bins.get(id).push(o); gone.push(o);
  });
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4();
  for (const [id, list] of bins) {
    const count = list.reduce((s, o) => s + o.geometry.attributes.position.count, 0);
    const icount = list.reduce((s, o) => s + (o.geometry.index?.count ?? o.geometry.attributes.position.count), 0);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), loc = new Float32Array(count * 3), idx = new Uint32Array(icount);
    let at = 0, ia = 0;
    for (const o of list) {
      const { position: p, normal: n } = o.geometry.attributes, c = o.material.color, index = o.geometry.index;
      m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4);
      o.geometry.computeBoundingBox();
      const size = o.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(o.scale).toArray(), long = size.indexOf(Math.max(...size));
      seed = (seed * 16807) % 2147483647; const shift = (seed % 1000) / 37;
      for (let i = 0; i < p.count; i++) {
        const k = (at + i) * 3;
        v.fromBufferAttribute(p, i); const s = v.clone().multiply(o.scale).toArray();
        loc[k] = s[long] + shift; loc[k + 1] = s[(long + 1) % 3] + shift; loc[k + 2] = s[(long + 2) % 3];
        v.applyMatrix4(m4).toArray(pos, k); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(nor, k);
        c.toArray(col, k);
      }
      const len = index?.count ?? p.count;
      for (let i = 0; i < len; i++) idx[ia + i] = at + (index ? index.getX(i) : i);
      at += p.count; ia += len;
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, arr] of [['position', pos], ['normal', nor], ['color', col], ['local', loc]]) geo.setAttribute(name, new THREE.BufferAttribute(arr, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const [kind, cast] = id.split('|'), mat = material(kind, '#ffffff');
    mat.vertexColors = true; mat.defines = { ...mat.defines, BAKED: '' };
    if (list.some((o) => o.material.side === THREE.DoubleSide)) mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = cast === 'true'; mesh.receiveShadow = true;
    mat.userData = {};
    gone.forEach((o) => { if (list.includes(o)) o.removeFromParent(); });
    root.add(mesh);
  }
  for (const o of gone) o.geometry.dispose();
  return root;
}
