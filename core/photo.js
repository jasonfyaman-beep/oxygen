// Checks that need no AI: is it blank, and have I seen this exact photo before?
// `gray` is a 17x16 grid of brightness values (272 numbers, 0-255), row by row.
const W = 17, H = 16;
export function shrink(rgba, w, h) {
  const out = new Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor((x * w) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / W));
    const y0 = Math.floor((y * h) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / H));
    const sx = Math.max(1, Math.floor((x1 - x0) / 12)), sy = Math.max(1, Math.floor((y1 - y0) / 12));
    let sum = 0, n = 0;
    for (let j = y0; j < y1; j += sy) for (let i = x0; i < x1; i += sx) {
      const k = (j * w + i) * 4;
      sum += 0.299 * rgba[k] + 0.587 * rgba[k + 1] + 0.114 * rgba[k + 2]; n++;
    }
    out[y * W + x] = sum / n;
  }
  return out;
}

// dHash: 256 bits saying "is each spot brighter than its right-hand neighbour?"
// It survives re-saving, resizing and mild filters, so a re-sent screenshot still matches.
export function fingerprint(gray) {
  let bits = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) bits += gray[y * W + x] > gray[y * W + x + 1] ? '1' : '0';
  let hex = '';
  for (let i = 0; i < bits.length; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

export function distance(a, b) {
  if (!a || !b || a.length !== b.length) return 256;
  let d = 0;
  for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } }
  return d;
}

export function isBlank(gray) {
  const mean = gray.reduce((s, v) => s + v, 0) / gray.length;
  const spread = Math.sqrt(gray.reduce((s, v) => s + (v - mean) ** 2, 0) / gray.length);
  return spread < 4 || mean < 10;
}
