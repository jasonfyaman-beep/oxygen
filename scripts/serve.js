// Runs the web demo on your own computer: npm run demo
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import './build.js';
import handler from '../api/ai.js';

if (existsSync('.env')) for (const l of readFileSync('.env', 'utf8').split(/\r?\n/)) { const m = l.match(/^(AI_[A-Z]+)=(.+)$/); if (m) process.env[m[1]] ??= m[2].trim(); }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const port = +process.env.PORT || 4321;
http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/ai') {
    let size = 0; const chunks = []; for await (const c of req) { size += c.length; if (size > 3e6) { res.writeHead(413); return res.end(); } chunks.push(c); }
    try { req.body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : {}; } catch { req.body = {}; }
    const r = { setHeader: (k, v) => res.setHeader(k, v), status(c) { res.statusCode = c; return r; }, json(b) { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(b)); return r; } };
    return handler(req, r);
  }
  const file = join('public', normalize(path === '/' ? '/index.html' : path));
  if (!file.startsWith('public')) { res.writeHead(404); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
