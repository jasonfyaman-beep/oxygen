// The folded blue light behind the page. Drawn small on a canvas and scaled up, so it costs almost nothing.
const W = 480, H = 270, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ease = (x) => (1 - Math.cos(Math.PI * x)) / 2;
const STOPS = [[0, '#fbfdff'], [.13, '#f4faff'], [.19, '#cfe6fd'], [.25, '#6fb0ee'], [.29, '#8cc3f6'], [.335, '#d9f0ff'], [.352, '#f0fcff'], [.36, '#8accff'], [.42, '#8ecfff'], [.62, '#8fd0ff'], [.74, '#a5dcff'], [.86, '#7dbdf5'], [.9, '#dff6ff'], [.93, '#a5dcff'], [1, '#f3faff']];
const RAMP = Array.from({ length: 512 }, (_, i) => {
  const u = i / 511; let k = 0; while (k < STOPS.length - 2 && STOPS[k + 1][0] <= u) k++;
  const [a, b] = [STOPS[k], STOPS[k + 1]], v = ease(Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])))), A = hex(a[1]), B = hex(b[1]);
  return A.map((n, j) => n + (B[j] - n) * v);
});
export function silk(canvas) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const draw = (t) => {
    let o = 0;
    for (let y = 0; y < H; y++) {
      const v = y / H, x0 = .16 - .46 * v + .085 * v ** 1.6 + .035 * Math.sin(t * .23), w = 1.02 + .22 * v + .05 * Math.sin(t * .17), b = .014 * Math.sin(t * .4);
      for (let x = 0; x < W; x++) { const u = (x / W - x0) / w, p = Math.min(511, Math.max(0, (u + b * Math.sin(u * 5.2 + v * 2.1)) * 511)), i = p | 0, f = p - i, A = RAMP[i], B = RAMP[Math.min(511, i + 1)]; for (let j = 0; j < 3; j++) d[o++] = A[j] + (B[j] - A[j]) * f; d[o++] = 255; }
    }
    g.putImageData(im, 0, 0);
  };
  draw(0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let last = 0, seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
  requestAnimationFrame(function step(ms) { if (seen && !document.hidden && ms - last > 40) { last = ms; draw(ms / 1000); } requestAnimationFrame(step); });
}
