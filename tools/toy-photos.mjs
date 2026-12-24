// 玩具柜里的照片是提前拍好的。改了玩具模型后要重拍：
//   1. npm start，另开一个终端运行 node tools/toy-photos.mjs
//   2. 浏览器打开 http://localhost:5178 ，在控制台运行：(await import('/tools/shoot.js')).shoot()
// 照片存进 pics/，拍完这个小服务会自己退出
import http from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
const dir = new URL('../pics/', import.meta.url); mkdirSync(dir, { recursive: true });
const server = http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5178'); r.setHeader('Access-Control-Allow-Headers', '*');
  const id = q.url.slice(1), parts = [];
  if (q.method !== 'POST' || !/^[a-z]+$/.test(id)) return r.end();
  if (id === 'done') { r.end('ok'); server.close(); return server.closeAllConnections(); }
  q.on('data', (d) => parts.push(d)).on('end', () => { const b = Buffer.concat(parts); writeFileSync(new URL(`${id}.webp`, dir), b); console.log(id, b.length); r.end('ok'); });
}).listen(5179, '127.0.0.1');
