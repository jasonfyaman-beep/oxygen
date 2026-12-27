// Telegram only opens apps from a secure web address. This borrows a free, random one from Cloudflare
// (no account) that leads to this computer while Oxygen runs. It only starts if you said yes in setup.
// Anyone who finds the address still can't see anything: every request needs Telegram's signature.
import { spawn } from 'node:child_process';

export function openTunnel(port, log = console.log, cmd = null) {
  const win = process.platform === 'win32', [c, ...a] = cmd ?? ['npx', '--yes', 'cloudflared@0.9.0', 'tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`];
  const p = spawn(c, a, { shell: win, windowsHide: true });
  const url = new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('It took too long.')), 120000); t.unref?.();
    let seen = ''; const read = (d) => { seen = (seen + d).slice(-4000); const m = seen.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && !/api\.trycloudflare/.test(m[0])) { clearTimeout(t); setTimeout(ok, cmd ? 0 : 4000, m[0]); } };
    p.stdout.on('data', read); p.stderr.on('data', read);
    p.on('error', (e) => { clearTimeout(t); no(e); }); p.on('exit', (code) => { clearTimeout(t); no(new Error(`It stopped (${code}).`)); });
  });
  return { url, stop: () => { if (win) spawn('taskkill', ['/pid', String(p.pid), '/t', '/f'], { windowsHide: true }); else p.kill(); } };
}
