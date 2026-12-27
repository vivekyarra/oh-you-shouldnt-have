// The line drawing: a handful of outlines from the SDK's 478-point face mesh.
export const LINES = {
  oval: { closed: true, i: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109] },
  browR: { i: [70, 63, 105, 66, 107] },
  browL: { i: [336, 296, 334, 293, 300] },
  eyeR: { closed: true, i: [33, 160, 159, 158, 133, 153, 145, 144] },
  eyeL: { closed: true, i: [362, 385, 386, 387, 263, 373, 374, 380] },
  nose: { i: [168, 197, 5, 4] },
  nostrils: { i: [98, 97, 2, 326, 327] },
  lipsOut: { closed: true, i: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146] },
  lipsIn: { closed: true, i: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95] },
};
export const PORTRAIT_POINTS = [...new Set(Object.values(LINES).flatMap((l) => l.i))];

// Returns { d, w, h } paths fitted to a box and mirrored, so it looks like a mirror.
export function portraitPaths(points, size = 200) {
  if (!points) return null;
  const all = LINES.oval.i.map((i) => points[i]);
  if (all.some((p) => !p)) return null;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = (size * 0.86) / Math.max(x1 - x0, y1 - y0, 1);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const map = (p) => [size / 2 - (p.x - cx) * k, size / 2 + (p.y - cy) * k];
  const out = {};
  for (const [name, { i, closed }] of Object.entries(LINES)) {
    const pts = i.map((n) => map(points[n]));
    out[name] = smooth(pts, closed);
  }
  return out;
}

function smooth(p, closed) {
  const n = p.length;
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${p[0].map((v) => v.toFixed(1))}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${[...c1, ...c2, ...c].map((v) => v.toFixed(1)).join(' ')}`;
  }
  return closed ? `${d}Z` : d;
}
