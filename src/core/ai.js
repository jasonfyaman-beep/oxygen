// Wraps any model behind four small jobs. Every answer is checked before the app trusts it.
// If the model is slow, down, or talks nonsense, each job returns null and the app's own rules take over.
import { photoPrompt, readPrompt, calloutPrompt, ladderPrompt } from './prompts.js';
import { calloutIsFair } from './safety.js';
import { validLadder } from './ladder.js';

const KINDS = ['done', 'bad_day', 'excuse', 'wins', 'rest', 'chat'];

export function parseJson(raw) {
  if (raw && typeof raw === 'object') return raw;
  const m = String(raw ?? '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// ask({ prompt, image, job }) -> text or object. Swap this one function to change AI company.
export function makeAI(ask, { timeoutMs = 20000, onError = () => {} } = {}) {
  const run = async (req) => {
    let timer;
    try {
      const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), timeoutMs); });
      return parseJson(await Promise.race([ask(req), late]));
    } catch (e) { onError(req.job, e); return null; } finally { clearTimeout(timer); }
  };
  return {
    async checkPhoto({ image, step, proof, hand }) {
      const r = await run({ job: 'photo', image, prompt: photoPrompt({ step, proof, hand }) });
      if (!r || !['yes', 'no', 'unclear'].includes(r.answer)) return null;
      const sure = Number.isFinite(+r.sure) ? Math.min(1, Math.max(0, +r.sure)) : 0.5;
      const sees = typeof r.sees === 'string' ? r.sees.replace(/[^\p{L}\p{N} ,'-]/gu, '').trim().slice(0, 70) : '';
      // A shaky yes or no is treated as "unclear", so nobody gets accused on a guess.
      return { answer: sure < 0.6 ? 'unclear' : r.answer, sure, sees, private: r.private === true };
    },
    async read({ text, step }) {
      const r = await run({ job: 'read', prompt: readPrompt({ text, step }) });
      if (!r) return null;
      return { kind: KINDS.includes(r.kind) ? r.kind : 'chat', danger: r.danger === true };
    },
    async callout(facts) {
      const r = await run({ job: 'callout', prompt: calloutPrompt(facts) });
      const t = typeof r?.text === 'string' ? r.text.trim() : '';
      return calloutIsFair(t, true) ? t : null;
    },
    async ladder(task) {
      const r = await run({ job: 'ladder', prompt: ladderPrompt({ task }) });
      if (r?.ok === false) return { ok: false };
      return validLadder(r) ? { ok: true, steps: r.steps.map((s) => s.trim().replace(/[.]$/, '')), proof: r.proof } : null;
    },
  };
}

// ---- providers ----
// Note: Google's Gemini API terms ban users under 18 and apps likely to be used by them, so it isn't here.
export function anthropic({ key, model = 'claude-haiku-5-5', base = 'https://api.anthropic.com', fetch: f = globalThis.fetch }) {
  return async ({ prompt, image }) => {
    const content = [{ type: 'text', text: prompt }];
    if (image) content.unshift({ type: 'image', source: { type: 'base64', media_type: image.type || 'image/jpeg', data: image.base64 } });
    const res = await f(`${base}/v1/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 400, messages: [{ role: 'user', content }] }),
    });
    if (!res.ok) throw new Error(`AI said ${res.status}`);
    const j = await res.json();
    return (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  };
}

export function openaiStyle({ key, model, base = 'https://api.openai.com', fetch: f = globalThis.fetch }) {
  return async ({ prompt, image }) => {
    const content = [{ type: 'text', text: prompt }];
    if (image) content.push({ type: 'image_url', image_url: { url: `data:${image.type || 'image/jpeg'};base64,${image.base64}` } });
    const res = await f(`${base}/v1/chat/completions`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: 'user', content }] }),
    });
    if (!res.ok) throw new Error(`AI said ${res.status}`);
    return (await res.json()).choices?.[0]?.message?.content ?? '';
  };
}
