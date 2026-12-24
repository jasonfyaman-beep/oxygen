// Optional: plug in a big chat model instead of the free on-device one (local-ai.js).
// It gets four small jobs. Every answer is checked before the app trusts it.
// If the model is slow, down, or talks nonsense, each job returns null and the app's own rules take over.
import { photoPrompt, readPrompt, calloutPrompt, ladderPrompt } from './prompts.js';
import { CLAIMS } from './claims.js';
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
      return { kind: KINDS.includes(r.kind) ? r.kind : 'chat', danger: r.danger === true, claim: Object.hasOwn(CLAIMS, r.claim) ? r.claim : null };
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
