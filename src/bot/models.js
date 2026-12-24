// Runs the two small open models on this computer. Same settings as web/models.js.
import { makeLocalAI } from '../core/local-ai.js';
export async function loadAI(onError) {
  const T = await import('@huggingface/transformers');
  const { wire } = await import('../core/wire-models.js');
  return makeLocalAI({ ...(await wire(T, { device: 'cpu' })), onError });
}
