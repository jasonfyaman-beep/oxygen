// The Oxygen app, served from this computer. It opens inside Telegram (or in a browser on this computer),
// and shows the same record the texts come from. Nothing here is public: every request has to prove who it's from.
import http from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// Telegram signs who opened the app. This checks the signature with the bot's own token.
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export function whoFromTelegram(initData, token, now = Date.now(), maxAge = 24 * 3600) {
  const p = new URLSearchParams(initData), hash = p.get('hash'); if (!hash) return null;
  p.delete('hash');
  const text = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const want = createHmac('sha256', createHmac('sha256', 'WebAppData').update(token).digest()).update(text).digest('hex');
  if (!same(want, hash)) return null;
  const age = now / 1000 - +p.get('auth_date'); if (!(age < maxAge) || age < -300) return null;
  try { return JSON.parse(p.get('user')).id ?? null; } catch { return null; }
}
// For opening it on this computer: a private link that only the bot can make.
export const linkKey = (id, secret) => `${id}.${createHmac('sha256', secret).update(`app:${id}`).digest('base64url')}`;
export function whoFromLink(key, secret) { const id = String(key).split('.')[0]; return id && same(linkKey(id, secret), key) ? id : null; }

// hooks = { state(id), say(id, text), photo(id, jpegBuffer), picture(id, date) -> Buffer|null }
export function serveApp({ token, secret, hooks, port = 4322, now = Date.now, log = console.log }) {
  const hits = new Map(); // a simple speed limit per person
  const slow = (id) => { const t = now(), h = (hits.get(id) ?? []).filter((x) => t - x < 60000); h.push(t); hits.set(id, h); return h.length > 60; };
  const srv = http.createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const json = (code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
    try {
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET') return json(405, {});
        const clean = normalize(path === '/' ? '/app.html' : path).split(sep).join('/');
        // Only the page's own files. Never .env, never data/.
        const file = clean.startsWith('/core/') ? join(ROOT, 'src', clean) : /^\/(app\.html|live\.js|phone\.(js|css)|silk\.js|logo\.svg|fonts\/[\w.-]+)$/.test(clean) ? join(ROOT, 'web', clean) : null;
        if (!file || clean.includes('..')) return json(404, {});
        const body = await readFile(file).catch(() => null); if (!body) return json(404, {});
        res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); return res.end(body);
      }
      const [kind, value] = (req.headers.authorization ?? '').split(/ (.*)/s);
      const id = kind === 'tma' ? whoFromTelegram(value ?? '', token, now()) : kind === 'key' ? whoFromLink(value ?? '', secret) : null;
      if (!id) return json(401, { say: 'Open this from your Oxygen chat.' });
      if (path === '/api/state' && req.method === 'GET') { const s = await hooks.state(id); return s ? json(200, s) : json(404, { say: 'Say hi to the bot in Telegram first.' }); }
      const pic = path.match(/^\/api\/photo\/(\d{4}-\d\d-\d\d)$/);
      if (pic && req.method === 'GET') { const b = await hooks.picture(id, pic[1]); if (!b) return json(404, {}); res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' }); return res.end(b); }
      if (req.method !== 'POST') return json(404, {});
      if (slow(id)) return json(429, { say: 'Slow down a second.' });
      const max = path === '/api/photo' ? 6e6 : 8000, parts = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > max) return json(413, { say: 'That file is too big.' }); parts.push(c); }
      const body = Buffer.concat(parts);
      if (path === '/api/say') { const text = JSON.parse(body.toString()).text; if (typeof text !== 'string' || !text.trim()) return json(400, {}); await hooks.say(id, text.slice(0, 1000)); return json(200, {}); }
      if (path === '/api/photo') { if (body[0] !== 0xff || body[1] !== 0xd8) return json(400, { say: "That isn't a photo I can read." }); await hooks.photo(id, body); return json(200, {}); }
      json(404, {});
    } catch (e) { log('app error:', e.message); if (!res.headersSent) json(500, { say: 'Something broke on my side. Try again.' }); else res.end(); }
  });
  return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', () => ok({ port: srv.address().port, close: () => { srv.close(); srv.closeAllConnections(); } })); });
}
