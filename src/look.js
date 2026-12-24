// 画面后期：角落阴影（AO）、辉光、远景虚化、调色。设备跟不上就一档一档往下关
import * as THREE from 'three';
import { detail } from './materials.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const u = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));

const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInv; varying vec2 vUv;
vec3 viewAt(vec2 uv) { vec4 p = uInv * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }`;

const AO = /* glsl */`${DEPTH}
uniform vec2 uTexel; uniform float uScale;
void main() {
  vec3 p = viewAt(vUv);
  if (-p.z > 60.) { gl_FragColor = vec4(1.); return; }
  vec3 l = p - viewAt(vUv - vec2(uTexel.x, 0.)), r = viewAt(vUv + vec2(uTexel.x, 0.)) - p;
  vec3 d = p - viewAt(vUv - vec2(0., uTexel.y)), t = viewAt(vUv + vec2(0., uTexel.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(t.z) ? d : t));
  vec2 px = floor(gl_FragCoord.xy);
  float a = 6.2832 * fract(52.9829189 * fract(dot(mod(px, 4.), vec2(.06711056, .00583715) * 17.))), sum = 0.;
  for (int i = 0; i < 14; i++) {
    float k = (float(i) + .5) / 14., th = a + float(i) * 2.399963;
    vec2 uv = vUv + vec2(cos(th), sin(th)) * k * uScale / -p.z * vec2(uTexel.x / uTexel.y, 1.);
    vec3 v = viewAt(uv) - p; float dd = dot(v, v);
    sum += max(0., dot(v, n) - .02) / (dd + .02) * smoothstep(1.1, .2, dd);
  }
  gl_FragColor = vec4(clamp(1. - sum * 1.15 / 14., 0., 1.), 0., 0., 1.);
}`;
const AOBLUR = /* glsl */`${DEPTH}
uniform sampler2D tAO; uniform vec2 uTexel;
void main() {
  float z = viewAt(vUv).z, s = 0., w = 0.;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 uv = vUv + (vec2(x, y) + .5) * uTexel; float k = max(0., 1. - abs(viewAt(uv).z - z) * 2.5) + .001;
    s += texture2D(tAO, uv).r * k; w += k;
  }
  gl_FragColor = vec4(s / w, 0., 0., 1.);
}`;
const DOWN = /* glsl */`
uniform sampler2D tMap; uniform vec2 uTexel; uniform float uCut; varying vec2 vUv;
vec3 take(vec2 o) { vec3 c = min(texture2D(tMap, vUv + o * uTexel).rgb, vec3(12.)); float b = max(c.r, max(c.g, c.b)); return c * max(0., b - uCut) / max(b, 1e-4); }
void main() { gl_FragColor = vec4((take(vec2(0.)) * 4. + take(vec2(-1.)) + take(vec2(1.)) + take(vec2(1., -1.)) + take(vec2(-1., 1.))) / 8., 1.); }`;
const UP = /* glsl */`
uniform sampler2D tMap, tBase; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tMap, vUv).rgb * 4.;
  for (int i = 0; i < 4; i++) { float s = i < 2 ? -1. : 1.; vec2 o = i % 2 == 0 ? vec2(s, 0.) : vec2(0., s); c += texture2D(tMap, vUv + o * uTexel).rgb * 2.; }
  c += texture2D(tMap, vUv + uTexel).rgb + texture2D(tMap, vUv - uTexel).rgb + texture2D(tMap, vUv + uTexel * vec2(1., -1.)).rgb + texture2D(tMap, vUv - uTexel * vec2(1., -1.)).rgb;
  gl_FragColor = vec4(c / 16. + texture2D(tBase, vUv).rgb, 1.);
}`;
const FINAL = /* glsl */`${DEPTH}
uniform sampler2D tMap, tAO, tBloom; uniform vec2 uTexel; uniform float uAO, uBloom, uFocus, uDof, uVignette, uHalo;
float blurOf(float z) { return smoothstep(uFocus + 3.5, uFocus + 15., z) * uDof; }
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o;
  float peak = max(c.r, max(c.g, c.b)); if (peak < .76) return c;
  float d = .24, np = 1. - d * d / (peak + d - .76); c *= np / peak;
  return mix(c, vec3(np), 1. - 1. / (.15 * (peak - np) + 1.));
}
void main() {
  vec3 c = texture2D(tMap, vUv).rgb;
  if (uDof > 0.) {
    float b = blurOf(-viewAt(vUv).z);
    if (b > .5) {
      vec3 s = c; float w = 1.;
      for (int i = 1; i < 16; i++) {
        float k = sqrt(float(i) / 16.), th = float(i) * 2.399963; vec2 uv = vUv + vec2(cos(th), sin(th)) * k * b * uTexel;
        float g = step(b * .4, blurOf(-viewAt(uv).z)); s += min(texture2D(tMap, uv).rgb, vec3(4.)) * g; w += g;
      }
      c = s / w;
    }
  }
  if (uAO > 0.) c *= mix(vec3(1.), mix(vec3(.24, .1, .13), vec3(1.), texture2D(tAO, vUv).r), uAO);
  if (uBloom > 0.) c += texture2D(tBloom, vUv).rgb * uBloom;
  if (uHalo > 0.) { // 纯色背景上一圈柔光，跟着镜头走，哪个方向看都一样
    float far = smoothstep(9., 20., -viewAt(vUv).z); c *= 1. + uHalo * far * (.16 - .42 * smoothstep(0., .8, length((vUv - vec2(.5, .58)) * vec2(1.1, 1.))));
  }
  c = neutral(c);
  vec2 q = vUv - .5; c *= 1. - uVignette * smoothstep(.25, .95, dot(q, q) * 2.2);
  float lum = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(lum), c, 1.06) * mix(vec3(.985, .985, 1.03), vec3(1.02, 1.005, .975), smoothstep(.05, .6, lum));
  c = clamp(c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  c = mix(c, c * c * (3. - 2. * c), .16);
  gl_FragColor = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.);
}`;

// 每一档：像素比上限、抗锯齿、AO、辉光、虚化
const LEVELS = [
  { dpr: 1, direct: true },
  { dpr: 1.25, samples: 4, ao: 0, bloom: 1, dof: 0 },
  { dpr: 1.5, samples: 4, ao: 1, bloom: 1, dof: 0 },
  { dpr: 2, samples: 4, ao: 1, bloom: 1, dof: 1 },
];

export class Look {
  constructor(renderer) {
    this.r = renderer;
    const touch = matchMedia('(pointer: coarse)').matches;
    this.level = renderer.extensions.has('EXT_color_buffer_float') ? (touch ? 2 : 3) : 0;
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.ao = pass(u({ tDepth: null, uInv: new THREE.Matrix4(), uTexel: new THREE.Vector2(), uScale: 1 }), AO);
    this.aoBlur = pass(u({ tDepth: null, tAO: null, uInv: new THREE.Matrix4(), uTexel: new THREE.Vector2() }), AOBLUR);
    this.down = pass(u({ tMap: null, uTexel: new THREE.Vector2(), uCut: 0 }), DOWN);
    this.up = pass(u({ tMap: null, tBase: null, uTexel: new THREE.Vector2() }), UP);
    this.final = pass(u({ tDepth: null, tMap: null, tAO: null, tBloom: null, uInv: new THREE.Matrix4(), uTexel: new THREE.Vector2(), uAO: 0, uBloom: 0, uFocus: 18, uDof: 0, uVignette: 0.3, uHalo: 0 }), FINAL);
    this.slow = 0; this.count = 0;
    detail.value = this.level > 0 ? 1 : 0;
  }
  get q() { return LEVELS[this.level]; }
  get dpr() { return Math.min(devicePixelRatio, this.q.dpr); }

  // 连续掉帧就降一档；返回 true 表示换了画质
  watch(ms) {
    if (document.hidden || ms > 450) return false; // 切走页面时的停顿不算
    this.count++; this.slow += ms;
    if (this.slow < 2000) return false;
    const avg = this.slow / this.count;
    this.slow = this.count = 0;
    if (avg < 25 || this.level === 0) { this.bad = 0; return false; }
    this.bad = (this.bad ?? 0) + 1;
    if (this.bad < 2) return false; // 刚打开时编译着色器会卡一下，等第二次再降
    this.level--; this.bad = 0; this.free();
    detail.value = this.level > 0 ? 1 : 0;
    return true;
  }
  free() { for (const t of this.targets ?? []) { t.depthTexture?.dispose(); t.dispose(); } this.targets = null; this.w = 0; }
  alloc(w, h) {
    if (w === this.w && h === this.h) return;
    this.free(); this.w = w; this.h = h;
    const half = { type: THREE.HalfFloatType, depthBuffer: false }, hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.aoA = new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false }); this.aoB = this.aoA.clone();
    this.mips = Array.from({ length: 5 }, (_, i) => new THREE.WebGLRenderTarget(Math.max(1, hw >> i), Math.max(1, hh >> i), half));
    this.ups = this.mips.slice(0, 4).map((m) => m.clone());
    this.targets = [this.main, this.aoA, this.aoB, ...this.mips, ...this.ups];
  }
  draw(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }

  render(scene, camera, focus, { dof = true, halo = 0 } = {}) {
    const r = this.r, q = this.q;
    if (q.direct) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const s = r.getDrawingBufferSize(new THREE.Vector2());
    this.alloc(s.x, s.y);
    r.setRenderTarget(this.main); r.render(scene, camera);
    const depth = this.main.depthTexture, inv = camera.projectionMatrixInverse;
    if (q.ao) {
      const a = this.ao.uniforms, b = this.aoBlur.uniforms;
      a.tDepth.value = b.tDepth.value = depth; a.uInv.value.copy(inv); b.uInv.value.copy(inv);
      a.uTexel.value.set(1 / this.aoA.width, 1 / this.aoA.height); b.uTexel.value.copy(a.uTexel.value);
      a.uScale.value = 0.9 * camera.projectionMatrix.elements[5] / 2;
      this.draw(this.ao, this.aoA);
      b.tAO.value = this.aoA.texture; this.draw(this.aoBlur, this.aoB);
    }
    let src = this.main;
    this.mips.forEach((m, i) => {
      const d = this.down.uniforms;
      d.tMap.value = src.texture; d.uTexel.value.set(1 / src.width, 1 / src.height); d.uCut.value = i ? 0 : 1.05;
      this.draw(this.down, m); src = m;
    });
    for (let i = 3; i >= 0; i--) {
      const p = this.up.uniforms;
      p.tMap.value = src.texture; p.tBase.value = this.mips[i].texture; p.uTexel.value.set(1 / src.width, 1 / src.height);
      this.draw(this.up, this.ups[i]); src = this.ups[i];
    }
    const f = this.final.uniforms;
    f.tDepth.value = depth; f.uInv.value.copy(inv); f.tMap.value = this.main.texture; f.tAO.value = this.aoB.texture; f.tBloom.value = src.texture;
    f.uAO.value = q.ao; f.uBloom.value = 0.14; f.uHalo.value = halo; f.uFocus.value = focus; f.uDof.value = q.dof && dof ? s.y * 0.0075 : 0; f.uTexel.value.set(1 / s.x, 1 / s.y);
    this.draw(this.final, null);
  }
}

// 环境反光：一间有大窗的暖色房间，玩具表面会映出窗户
export function makeEnvironment(renderer) {
  const s = new THREE.Scene(), add = (w, h, d, c, k, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); s.add(m); };
  add(20, 12, 20, '#c9b8a6', 0.55, [0, 3, 0]);
  add(20, 0.1, 20, '#c98a55', 0.5, [0, -2.9, 0]); add(20, 0.1, 20, '#fff2df', 0.95, [0, 8.9, 0]);
  for (const x of [-1.9, 1.9]) for (const y of [2.3, 5.5]) add(0.1, 2.9, 3.4, '#fff0d2', 11, [-9.8, y, x + 1]); // 左边的大窗
  for (const x of [-1.3, 1.3]) add(2.3, 4, 0.1, '#d5ecff', 5, [x, 4, -9.8]); // 后面的窗
  add(5, 0.1, 5, '#fff6e6', 5, [2, 8.7, 3]);
  add(0.1, 5, 8, '#ff9f78', 0.9, [9.8, 2, 0]);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}
