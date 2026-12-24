// 本地试玩用的小服务器：node serve.mjs，然后打开 http://localhost:5178
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
http.createServer(async (req, res) => {
  const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
  try {
    if (!file.startsWith(root) || !types[path.extname(file)]) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)], 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(5178, 'localhost', () => console.log('http://localhost:5178'));
