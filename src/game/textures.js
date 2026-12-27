// Textures painted at start-up on small canvases.
import * as THREE from 'three';
const { random, PI, sin } = Math;
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export function paint(w, h, draw, { repeat = [1, 1], colour = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const bump = (n, dots, r) => once(`bump${n}${dots}`, () => paint(n, n, (g) => { g.fillStyle = '#888'; g.fillRect(0, 0, n, n); for (let i = 0; i < dots; i++) { g.fillStyle = `rgba(${random() > 0.5 ? '255,255,255' : '0,0,0'},.16)`; g.beginPath(); g.arc(random() * n, random() * n, random() * r + 0.4, 0, 7); g.fill(); } }, { repeat: [3, 2], colour: false }));
export const strands = () => once('strands', () => paint(1024, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = random() * 255 | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = random() * 2.4 + 0.5; const x = random() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + random() * 14 - 7, h); g.stroke(); } }, { colour: false }));
export const eyeTexture = () => once('eye', () => paint(1024, 512, (g, w, h) => {
  g.fillStyle = '#fbf7f2'; g.fillRect(0, 0, w, h);
  const [x, y, r] = [w * 0.25, h * 0.5, 74];
  const e = g.createRadialGradient(x, y, r, x, y, 250); e.addColorStop(0, 'rgba(210,150,140,0)'); e.addColorStop(1, 'rgba(205,120,110,.5)'); g.fillStyle = e; g.fillRect(0, 0, w / 2, h);
  const i = g.createRadialGradient(x, y + 16, 8, x, y, r); i.addColorStop(0, '#a8682e'); i.addColorStop(0.72, '#5b3018'); i.addColorStop(1, '#22120d'); g.fillStyle = i; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.lineWidth = 1.5; for (let k = 0; k < 90; k++) { const a = (k / 90) * PI * 2; g.strokeStyle = k % 2 ? 'rgba(255,196,110,.28)' : 'rgba(20,8,4,.3)'; g.beginPath(); g.moveTo(x + Math.cos(a) * 36, y + sin(a) * 36); g.lineTo(x + Math.cos(a) * 68, y + sin(a) * 68); g.stroke(); }
  g.fillStyle = '#0a0608'; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill();
}));
export const knit = (colour, repeat = [24, 17]) => once(`knit${colour}${repeat}`, () => {
  const draw = (bg, lo, hi) => (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const s of [-1, 1]) for (const dy of [-h, 0]) { g.save(); g.translate(w / 2 + s * w * 0.24, h / 2 + dy + h * 0.25); g.rotate(s * 0.5); const q = g.createLinearGradient(-w * 0.2, 0, w * 0.2, 0); q.addColorStop(0, lo); q.addColorStop(0.5, hi); q.addColorStop(1, lo); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, w * 0.2, h * 0.52, 0, 0, 7); g.fill(); g.restore(); }
  };
  const c = new THREE.Color(colour); const css = (k) => `#${c.clone().multiplyScalar(k).getHexString()}`;
  return { map: paint(64, 64, draw(css(0.5), css(0.72), css(1.08)), { repeat }), bump: paint(64, 64, draw('#111', '#444', '#fff'), { repeat, colour: false }) };
});
export const wood = (a = '#6b3a20', b = '#8f5730', repeat = [1, 1]) => once(`wood${a}${repeat}`, () => paint(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 170; i++) { g.strokeStyle = random() > 0.45 ? b : '#3f1f10'; g.globalAlpha = 0.07 + random() * 0.24; g.lineWidth = random() * 5 + 0.6; const y = random() * h; const k = random() * 16; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + sin(x / 85 + i) * k); g.stroke(); } }, { repeat }));
export const cloth = () => once('cloth', () => paint(256, 256, (g, w, h) => {
  g.fillStyle = '#a92f24'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,225,.88)'; g.fillRect(0, 0, w, 20); g.fillRect(0, 0, 20, h); g.fillRect(0, 34, w, 5); g.fillRect(34, 0, 5, h); g.fillStyle = 'rgba(40,85,70,.65)'; g.fillRect(0, 118, w, 42); g.fillRect(118, 0, 42, h);
  for (let i = 0; i < w; i += 2) { g.fillStyle = i % 4 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.07)'; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } }, { repeat: [7, 5] }));
export const wrapping = (a, b, kind) => once(`wrap${a}${b}${kind}`, () => paint(512, 512, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.strokeStyle = b;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = (x + (y % 2 ? 0.75 : 0.25)) * 128; const cy = (y + 0.5) * 128;
    if (kind === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 13 : 32; g.lineTo(cx + Math.cos(k * PI / 5 - PI / 2) * r, cy + sin(k * PI / 5 - PI / 2) * r); } g.fill(); }
    else if (kind === 'dot') { g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); }
    else if (kind === 'flake') { g.lineWidth = 6; for (let k = 0; k < 6; k++) { g.save(); g.translate(cx, cy); g.rotate(k * PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 38); g.moveTo(0, 24); g.lineTo(11, 34); g.moveTo(0, 24); g.lineTo(-11, 34); g.stroke(); g.restore(); } }
    else { g.fillRect(x * 128, 0, 42, h); } }
}));
export const damask = () => once('damask', () => paint(256, 256, (g, w, h) => {
  g.fillStyle = '#1f5a53'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e726a';
  for (const [x, y] of [[64, 64], [192, 192], [64, 320], [192, -64]]) { g.save(); g.translate(x, y); for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(32, 18, 20, 56, 0, 68); g.bezierCurveTo(-20, 56, -32, 18, 0, 6); g.fill(); } g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.restore(); } }, { repeat: [11, 6] }));
