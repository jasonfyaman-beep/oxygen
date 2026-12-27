// A pretend Telegram server for tests. The real bot code talks to it over real HTTP.
import http from 'node:http';
import { jpg, pixels } from './helpers.js';

export async function fakeTelegram({ token = '1:TEST' } = {}) {
  const inbox = [], sent = [], waiting = []; let id = 100, upd = 1, failNext = 0;
  const srv = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const file = req.url.match(/^\/file\/bot(.+?)\/photo-(\d+)\.jpg$/);
    if (file) { res.end(jpg(pixels(+file[2], { w: 320, h: 240 }))); return; }
    const m = req.url.match(/^\/bot(.+?)\/(\w+)$/), reply = (o, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (!m || m[1] !== token) return reply({ ok: false, error_code: 401, description: 'Unauthorized' }, 401);
    let b = {};
    if (/multipart/.test(req.headers['content-type'])) { for (const [k, v] of await new Response(Buffer.concat(chunks), { headers: { 'content-type': req.headers['content-type'] } }).formData()) b[k] = typeof v === 'string' ? (/^[\[{]/.test(v) ? JSON.parse(v) : k === 'chat_id' ? +v : v) : Buffer.from(await v.arrayBuffer()); } else if (chunks.length) b = JSON.parse(Buffer.concat(chunks));
    if (m[2] === 'getMe') return reply({ ok: true, result: { id: 1, username: 'oxygen_test_bot' } });
    if (m[2] === 'getUpdates') {
      const go = () => reply({ ok: true, result: inbox.filter((u) => u.update_id >= b.offset) });
      if (inbox.some((u) => u.update_id >= b.offset) || !b.timeout) return go();
      waiting.push(go); setTimeout(go, 200).unref(); return;
    }
    if (m[2] === 'getFile') return reply({ ok: true, result: { file_path: `${b.file_id}.jpg` } });
    if (failNext > 0) { failNext--; return reply({ ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 0 } }, 429); }
    const chat = b.chat_id; // enforce Telegram's own limits, so we'd notice breaking them
    if (b.text !== undefined && (b.text.length < 1 || b.text.length > 4096)) return reply({ ok: false, error_code: 400, description: 'bad text length' }, 400);
    if (b.caption?.length > 1024 || (m[2] === 'sendMediaGroup' && (b.media.length < 2 || b.media.length > 10))) return reply({ ok: false, error_code: 400, description: 'bad media' }, 400);
    if (m[2] !== 'sendChatAction') sent.push({ method: m[2], chat, ...b });
    reply({ ok: true, result: { message_id: ++id, ...(m[2] === 'sendPhoto' ? { photo: [{ file_id: `photo-${900 + id}` }] } : {}) } });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const push = (message) => { inbox.push({ update_id: upd++, message: { message_id: ++id, ...message } }); waiting.splice(0).forEach((f) => f()); };
  return {
    url: `http://127.0.0.1:${srv.address().port}`, token, sent,
    say: (chat, text, extra) => push({ chat: { id: chat, type: 'private' }, text, ...extra }),
    pic: (chat, n, caption) => push({ chat: { id: chat, type: 'private' }, caption, photo: [{ file_id: `photo-${n}`, width: 90, height: 67 }, { file_id: `photo-${n}`, width: 1280, height: 960 }] }),
    group: (text) => push({ chat: { id: -5, type: 'group' }, text }),
    fail: (n) => { failNext = n; },
    to: (chat) => sent.filter((s) => s.chat === chat), close: () => { srv.close(); srv.closeAllConnections(); },
  };
}
