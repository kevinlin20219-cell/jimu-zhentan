// 音效和角色说话都用 Web Audio 现场合成，不用机器朗读
let ctx = null, on = true;

export function unlock() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch {}
}
export function setSound(v) { on = v; if (!v) hush(); }

function note(freq, at, len, { type = 'triangle', gain = 0.16, to = freq } = {}) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len + 0.02);
}

export const sfx = {
  tap: () => note(520, 0, 0.09, { to: 760 }),
  hop: () => note(230, 0, 0.22, { to: 560, type: 'sine', gain: 0.2 }),
  drop: (n = 5) => { for (let i = 0; i < n; i++) note(170 + i * 26, 0.19 + i * 0.09, 0.12, { to: 90, type: 'sine', gain: 0.25 }); },
  tick: () => note(880, 0, 0.08, { type: 'square', gain: 0.05 }),
  lamp: () => { note(900, 0, 0.05, { type: 'square', gain: 0.05 }); note(1320, 0.05, 0.25, { gain: 0.07 }); },
  whoosh: () => note(140, 0, 0.6, { to: 420, type: 'sine', gain: 0.12 }),
  shake: () => { for (let i = 0; i < 8; i++) note(200 + (i % 2) * 90, i * 0.12, 0.09, { type: 'square', gain: 0.035 }); },
  yes: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.09, 0.32)),
  no: () => { note(330, 0, 0.18, { to: 260 }); note(260, 0.16, 0.3, { to: 190 }); },
  win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => note(f, i * 0.13, 0.35)),
};

// ---------- 角色叽里咕噜说话：一个字一个音，语调跟着标点走 ----------

// 每个元音两个共振峰，按小个子角色的嗓子调高
const VOWELS = [[980, 1650], [640, 2300], [420, 3000], [640, 1150], [450, 980]];
const MOODS = {
  '！': { pitch: 1.12, bend: 1.2, gap: 0.088 }, // 兴奋：高一点、快一点
  '？': { pitch: 1.04, bend: 1.12, gap: 0.098, end: 1.5 }, // 疑问：最后往上扬
  '…': { pitch: 0.86, bend: 0.9, gap: 0.125, end: 0.75 }, // 嘀咕：低、慢
  '。': { pitch: 1, bend: 0.95, gap: 0.1, end: 0.82 },
};
const MOST = 18; // 长句子只咕噜前面一段，不会没完没了

// 排好一句话的全部音节，返回总时长
export function babble(ac, out, text, t0) {
  let t = t0, count = 0;
  for (const [, words, stop = '。'] of text.matchAll(/([^，。！？…：、]+)([，。！？…：、])?/g)) {
    if (count >= MOST) break;
    const mood = MOODS[stop] ?? MOODS['。'], chars = [...words].filter((c) => /[\p{L}\p{N}]/u.test(c));
    chars.forEach((c, i) => {
      if (count++ >= MOST) return;
      const code = c.codePointAt(0), last = i === chars.length - 1;
      // 同一个字永远是同一个音，听起来才像一种语言
      const from = VOWELS[code % 5], to = VOWELS[(code >> 3) % 5];
      const len = mood.gap * (last ? 1.7 : 1.05), f = 300 * mood.pitch * [1, 1.13, 0.92, 1.24][(code >> 2) % 4] * (1 + 0.1 * (1 - i / chars.length));
      const osc = ac.createOscillator(), env = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.94, t);
      osc.frequency.linearRampToValueAtTime(f * mood.bend, t + len * 0.4);
      osc.frequency.linearRampToValueAtTime(f * (last ? mood.end ?? 1 : 1), t + len);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(1, t + 0.018); env.gain.setValueAtTime(1, t + len * 0.55); env.gain.linearRampToValueAtTime(0, t + len);
      [[from[0], to[0], 5, 1], [from[1], to[1], 8, 0.5]].forEach(([a, b, q, level]) => {
        const band = ac.createBiquadFilter(), g = ac.createGain();
        band.type = 'bandpass'; band.Q.value = q; g.gain.value = level;
        band.frequency.setValueAtTime(a, t); band.frequency.linearRampToValueAtTime(b, t + len * 0.8);
        osc.connect(band).connect(g).connect(env);
      });
      env.connect(out);
      osc.start(t); osc.stop(t + len + 0.02);
      t += mood.gap * (last ? 1.7 : 1);
    });
    t += stop === '，' || stop === '、' || stop === '：' ? 0.08 : 0.17;
  }
  return t - t0;
}

export const VOICE = 0.6;
let line = null, turn = 0;
export function hush() {
  turn++;
  if (!line) return;
  const old = line; line = null;
  old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, 0.015); // 淡出，不会“啪”一声
  setTimeout(() => old.disconnect(), 120);
}
// 开一条新的说话声道，旧的先停掉
async function open(level) {
  hush();
  if (!on || !ctx) return null;
  const mine = turn;
  try { if (ctx.state !== 'running') await ctx.resume(); } catch { return null; }
  if (mine !== turn || !on) return null;
  line = ctx.createGain(); line.gain.value = level; line.connect(ctx.destination);
  return line;
}
export async function speak(text) { const out = await open(VOICE); if (out) babble(ctx, out, text, ctx.currentTime + 0.16); }
export async function chirp(word) { const out = await open(VOICE); if (out) babble(ctx, out, word, ctx.currentTime + 0.02); }

// ---------- 真人录音 ----------
const clips = new Map();
export async function playClip(url) { // 放不出来就返回 null，由调用的地方兜底
  try {
    if (!ctx) return null;
    if (!clips.has(url)) {
      const r = await fetch(url);
      if (!r.ok) throw Error(`${url} ${r.status}`);
      clips.set(url, await ctx.decodeAudioData(await r.arrayBuffer()));
    }
    const buffer = clips.get(url), out = await open(1);
    if (out) { const src = ctx.createBufferSource(); src.buffer = buffer; src.connect(out); src.start(); }
    return { length: buffer.duration };
  } catch (e) { console.warn('录音放不出来', e); return null; }
}
