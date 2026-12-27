// The app talking to the real bot. Who you are comes from Telegram's signature, or from the private link on this computer.
import { mountPhone } from './phone.js';

const root = document.getElementById('app'), hash = new URLSearchParams(location.hash.slice(1)), signed = hash.get('tgWebAppData');
let key = hash.get('k'); try { if (key) sessionStorage.setItem('k', key); else key = sessionStorage.getItem('k'); } catch { /* private mode */ }
if (hash.get('k')) history.replaceState(null, '', location.pathname); // keep the key out of the address bar
const auth = signed ? `tma ${signed}` : key ? `key ${key}` : null;
const lost = (t) => { root.className = ''; const p = document.createElement('p'); p.className = 'lost'; p.textContent = t; root.replaceChildren(p); };

async function ask(path, o = {}) {
  let r; try { r = await fetch(path, { ...o, headers: { authorization: auth, ...o.headers } }); } catch { throw Object.assign(new Error('offline'), { say: "Can't reach Oxygen. Is it running?" }); }
  if (r.ok) return r;
  throw Object.assign(new Error(String(r.status)), { status: r.status, ...(await r.json().catch(() => ({}))) });
}
async function small(file) { // photos are shrunk here first, so sending is quick
  const url = URL.createObjectURL(file), i = new Image(); i.src = url;
  try { await i.decode(); } catch { throw Object.assign(new Error('photo'), { say: "Can't open that photo." }); } finally { URL.revokeObjectURL(url); }
  const s = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.round(i.naturalWidth * s), height: Math.round(i.naturalHeight * s) });
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
}
if (!auth) lost('Open this from your Oxygen chat in Telegram.');
else {
  if (signed) { const t = document.createElement('script'); t.src = 'https://telegram.org/js/telegram-web-app.js'; t.onload = () => { const w = window.Telegram?.WebApp; w?.ready(); w?.expand(); w?.setHeaderColor?.('#f5f9fe'); w?.disableVerticalSwipes?.(); }; document.head.append(t); }
  const pics = new Map();
  const phone = mountPhone(root, {
    state: async () => (await ask('/api/state')).json(),
    say: (text) => ask('/api/say', { method: 'POST', body: JSON.stringify({ text }) }),
    photo: async (f) => ask('/api/photo', { method: 'POST', body: await small(f) }),
    src: (date) => { if (!pics.has(date)) pics.set(date, ask(`/api/photo/${date}`).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch((e) => { pics.delete(date); throw e; })); return pics.get(date); },
  });
  const poll = async () => { if (!document.hidden) try { await phone.refresh(); } catch (e) { if (e.status === 401 || e.status === 404) return lost(e.say); } setTimeout(poll, 3000); };
  poll();
}
