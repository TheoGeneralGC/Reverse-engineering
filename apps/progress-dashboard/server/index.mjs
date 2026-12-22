import { createServer } from 'node:http';
import { readFile, stat, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createApi } from './api.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const api = createApi();
const port = Number(process.env.DASHBOARD_PORT ?? 4310);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
createServer((req, res) => {
  api(req, res, async () => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      const url = new URL(req.url, 'http://127.0.0.1');
      const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
      if (relative.split('/').some(part => part.startsWith('.'))) { res.writeHead(404); return res.end(); }
      let filename = path.resolve(dist, relative || 'index.html');
      if (!filename.startsWith(path.resolve(dist) + path.sep)) { res.writeHead(404); return res.end(); }
      if (!await stat(filename).then(info => info.isFile()).catch(() => false)) {
        if (path.extname(relative)) { res.writeHead(404); return res.end(); }
        filename = path.join(dist, 'index.html');
      }
      const resolved = await realpath(filename);
      if (!resolved.startsWith(await realpath(dist) + path.sep)) { res.writeHead(404); return res.end(); }
      const content = await readFile(resolved);
      res.setHeader('Content-Type', mime[path.extname(resolved)] ?? 'application/octet-stream');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'");
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch { res.writeHead(500); res.end('Build the dashboard before starting it.'); }
  });
}).listen(port, '127.0.0.1', () => console.log(`Reconstruction dashboard: http://127.0.0.1:${port}`));
