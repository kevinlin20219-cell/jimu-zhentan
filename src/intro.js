// 每关的老师开场：题目带拼音，念到哪个字哪个字亮，可以再听一遍
import { playClip, chirp, hush } from './audio.js';
import VOICE from './voice.js';

// 录音由 tools/voice.py 按这三句台词生成；改了台词要重新跑一遍
// 录音放不出来时，每亮一个字就用怪兽语“咕噜”一声
export const LINES = [
  '小xiǎo怪guài兽shòu 拍pāi了le 一yī张zhāng 照zhào片piàn。 *看kàn一yī看kàn， *想xiǎng一yī想xiǎng， 它tā 站zhàn在zài 哪nǎ个gè 脚jiǎo印yìn上shàng？',
  '宝bǎo石shí 藏cáng在zài 积jī木mù里lǐ。 *看kàn一yī看kàn 墙qiáng上shàng的de 光guāng点diǎn， *找zhǎo一yī找zhǎo， 宝bǎo石shí 在zài 哪nǎ几jǐ块kuài 里lǐ？',
  '*记jì一yī记jì， 每měi块kuài 积jī木mù 在zài 哪nǎ里lǐ。 等děng 帐zhàng篷peng 升shēng起qǐ来lái， *找zhǎo一yī找zhǎo， 哪nǎ块kuài 积jī木mù 被bèi动dòng过guo？',
];
const PAUSE = { '，': 1.6, '。': 2.6, '？': 2.6 }; // 标点处停几个字的时间
const PACE = 270; // 没有录音时，每个字多少毫秒

const el = (tag, cls, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

export function makeLine(i) {
  const line = LINES[i], { clip, at, end } = VOICE[i], p = el('p', 'lesson'), cells = [];
  for (const word of line.split(' ')) {
    const w = el('span', word.startsWith('*') ? 'word key' : 'word');
    for (const [, han, pinyin, stop] of word.matchAll(/(\p{Script=Han})([^\p{Script=Han}，。？]*)([，。？]?)/gu)) {
      const c = el('span', 'cell');
      c.append(el('i', '', pinyin), el('b', '', han + stop));
      w.append(c); cells.push({ c, han, w: 1 + (PAUSE[stop] ?? 0) });
    }
    p.append(w);
  }
  const all = cells.reduce((s, x) => s + x.w, 0);
  let sum = 0;
  for (const x of cells) { x.at = sum / all; sum += x.w; }
  const text = line.replace(/[^\p{Script=Han}，。？]/gu, '');
  p.setAttribute('role', 'img'); p.setAttribute('aria-label', text);

  let timer, turn = 0;
  const stop = () => { turn++; clearInterval(timer); hush(); for (const x of cells) x.c.classList.remove('on', 'said'); };
  async function play() {
    stop();
    const mine = turn, voice = await playClip(clip);
    if (mine !== turn) return;
    const t0 = performance.now(), total = voice ? end : all * PACE; // 录音里每个字有准确时间，怪兽语按停顿估算
    let now = -1;
    timer = setInterval(() => {
      const ms = performance.now() - t0, t = ms / total;
      const k = voice ? at.findLastIndex((x) => x <= ms) : cells.findLastIndex((x) => x.at <= t);
      if (k !== now) {
        now = k;
        cells.forEach((x, n) => { x.c.classList.toggle('said', n < k); x.c.classList.toggle('on', n === k); });
        if (!voice && k >= 0) chirp(cells[k].han);
      }
      if (t >= 1) { clearInterval(timer); for (const x of cells) { x.c.classList.remove('on'); x.c.classList.add('said'); } }
    }, 40);
  }
  return { el: p, play, stop };
}
