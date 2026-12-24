// Loads the two free models in the browser. After this, photos and messages are read on this device.
import { makeLocalAI } from './core/local-ai.js';
import { wire } from './core/wire-models.js';
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
export async function loadAI(onPercent, onError) {
  const T = await import(LIB), files = new Map();
  T.env.allowLocalModels = false;
  const w = await wire(T, { device: 'wasm', onProgress: (p) => {
    if (p.status !== 'progress' || !p.total || p.total < 1e6) return;
    files.set(p.name + p.file, [p.loaded, p.total]);
    const [a, b] = [...files.values()].reduce((s, f) => [s[0] + f[0], s[1] + f[1]], [0, 0]);
    onPercent(Math.min(99, Math.round((100 * a) / Math.max(b, 45e6))));
  } });
  return makeLocalAI({ ...w, onError });
}
