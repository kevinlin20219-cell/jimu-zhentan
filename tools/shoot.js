// 在本机的游戏页面里拍玩具照片，配合 tools/toy-photos.mjs 使用
import { makeToy, makeMedal } from '../src/toys.js';
import { CHAPTERS, TOYS } from '../src/progress.js';
const TILT = { book: 0.75, xylophone: 0.65, crown: 0.36 }; // 扁的东西要从高一点的地方拍
export async function shoot(only = null) { // 只拍几件：shoot(['drum', 'king'])
  const { stage } = window.debugGame;
  for (const id of [...CHAPTERS, ...CHAPTERS.flatMap((c) => TOYS[c].map(([t]) => t))].filter((t) => !only || only.includes(t))) {
    const medal = CHAPTERS.includes(id), i = new Image();
    i.src = stage.thumb(medal ? makeMedal(id) : makeToy(id), { turn: medal ? 0 : -0.4, tilt: medal ? 0 : TILT[id] ?? 0.22 });
    await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(i, 0, 0);
    await fetch(`http://localhost:5179/${id}`, { method: 'POST', body: await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9)) });
  }
  await fetch('http://localhost:5179/done', { method: 'POST' });
  return 'done';
}
