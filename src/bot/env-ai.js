import { makeAI, anthropic, openaiStyle } from '../core/ai.js';
// AI_KEY is required. AI_COMPANY is "anthropic" (default) or "openai". AI_MODEL is optional for anthropic.
export function askFromEnv(env = process.env) {
  if (!env.AI_KEY) return null;
  return env.AI_COMPANY === 'openai'
    ? openaiStyle({ key: env.AI_KEY, model: env.AI_MODEL, base: env.AI_BASE || undefined })
    : anthropic({ key: env.AI_KEY, model: env.AI_MODEL || undefined, base: env.AI_BASE || undefined });
}
export function aiFromEnv(onError, env = process.env) { const ask = askFromEnv(env); return ask ? makeAI(ask, { onError }) : null; }
