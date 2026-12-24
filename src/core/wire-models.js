// Connects the open models to local-ai.js. `T` is the transformers.js library, in a browser or in Node.
export const VISION = 'onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX', TEXT = 'Xenova/all-MiniLM-L6-v2';

export async function wire(T, { device, onProgress = () => {} } = {}) {
  const o = { dtype: 'q8', device, progress_callback: onProgress };
  const [clip, prep, tok, mini] = await Promise.all([
    T.CLIPModel.from_pretrained(VISION, o), T.AutoProcessor.from_pretrained(VISION), T.AutoTokenizer.from_pretrained(VISION),
    T.pipeline('feature-extraction', TEXT, o),
  ]);
  const unit = (v) => { const n = Math.hypot(...v); return Array.from(v, (x) => x / n); };
  const lines = new Map(); // each description only has to be read once
  async function scorePhoto(image, texts) {
    const blob = new Blob([Uint8Array.from(atob(image.base64), (c) => c.charCodeAt(0))], { type: image.type || 'image/jpeg' });
    const pixels = await prep(await T.RawImage.fromBlob(blob));
    const need = texts.filter((t) => !lines.has(t));
    const out = await clip({ ...tok(need.length ? need : ['a photo'], { padding: true, truncation: true }), ...pixels });
    const w = out.text_embeds.dims[1];
    need.forEach((t, i) => lines.set(t, unit(out.text_embeds.data.slice(i * w, (i + 1) * w))));
    const photo = unit(out.image_embeds.data);
    return texts.map((t) => 100 * lines.get(t).reduce((s, x, i) => s + x * photo[i], 0));
  }
  const embed = async (texts) => (await mini(texts, { pooling: 'mean', normalize: true })).tolist();
  return { scorePhoto, embed };
}
