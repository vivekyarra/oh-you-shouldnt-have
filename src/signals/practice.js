// Practice mode: the keyboard pretends to be a face. No camera, no SDK, and the
// screen says so the whole time. It feeds the same judge as the live signal.
import { PORTRAIT_POINTS } from '../core/portrait.js';
import { EMOTIONS } from '../core/face.js';

const KEYS = { ArrowUp: 'smile', KeyS: 'smile', ArrowDown: 'grimace', KeyG: 'grimace', KeyC: 'shut', KeyT: 'talk' };

export class PracticeSignals {
  constructor({ onSample }) {
    this.onSample = onSample;
    this.live = false;
    this.down = new Set();
    this.v = { smile: 0, grimace: 0, shut: 0 };
    this.key = (e) => {
      const name = KEYS[e.code];
      if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.type === 'keydown') this.down.add(name); else this.down.delete(name);
    };
    this.blur = () => this.down.clear();
  }
  hold(name, on) { if (on) this.down.add(name); else this.down.delete(name); }
  async start() {
    addEventListener('keydown', this.key);
    addEventListener('keyup', this.key);
    addEventListener('blur', this.blur);
    this.timer = setInterval(() => this.tick(), 33);
  }
  async stop() {
    clearInterval(this.timer);
    removeEventListener('keydown', this.key);
    removeEventListener('keyup', this.key);
    removeEventListener('blur', this.blur);
  }
  tick() {
    for (const k of Object.keys(this.v)) {
      const to = this.down.has(k) ? 1 : 0;
      this.v[k] += (to - this.v[k]) * (k === 'shut' ? 0.6 : 0.3);
    }
    const { smile, grimace, shut } = this.v;
    const expr = Object.fromEntries(EMOTIONS.map((e) => [e, 0]));
    expr.happy = 92 * smile * (1 - grimace * 0.7);
    expr.disgust = 74 * grimace;
    expr.neutral = Math.max(0, 100 - expr.happy - expr.disgust);
    const talking = this.down.has('talk');
    this.onSample({ t: performance.now(), expr, eye: 0.3 * (1 - shut) + 0.04, talking,
      points: drawnFace(smile, grimace, shut, talking ? Math.abs(Math.sin(performance.now() / 70)) : 0) });
  }
}

export function drawnFace(smile, grimace, shut, open = 0) {
  const p = {};
  const ring = (ids, cx, cy, rx, ry, start = -Math.PI / 2, dir = 1) => ids.forEach((id, i) => {
    const a = start + dir * (i / ids.length) * Math.PI * 2;
    p[id] = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
  });
  const oval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  ring(oval, 200, 200, 78, 104);
  const lid = 7 * (1 - shut) + 0.6;
  ring([33, 160, 159, 158, 133, 153, 145, 144], 168, 180, 15, lid, Math.PI);
  ring([362, 385, 386, 387, 263, 373, 374, 380], 232, 180, 15, lid, Math.PI);
  [70, 63, 105, 66, 107].forEach((id, i) => { p[id] = { x: 146 + i * 10, y: 160 - Math.sin((i / 4) * Math.PI) * 7 - smile * 4 + grimace * (i * 2.6 - 1) }; });
  [336, 296, 334, 293, 300].forEach((id, i) => { p[id] = { x: 214 + i * 10, y: 160 - Math.sin((i / 4) * Math.PI) * 7 - smile * 4 + grimace * ((4 - i) * 2.6 - 1) }; });
  [168, 197, 5, 4].forEach((id, i) => { p[id] = { x: 200 - i * 1.4, y: 172 + i * 14 }; });
  [98, 97, 2, 326, 327].forEach((id, i) => { p[id] = { x: 186 + i * 7, y: 220 + Math.sin((i / 4) * Math.PI) * 4 - grimace * 3 }; });
  const w = 26 + smile * 13 - grimace * 4;
  const curve = smile * 13 - grimace * 11;
  const lips = (ids, ww, up, low) => ids.forEach((id, i) => {
    const half = ids.length / 2;
    const upper = i <= half;
    const u = upper ? i / half : 1 - (i - half) / half;
    const x = 200 - ww + 2 * ww * u;
    const bend = Math.sin(u * Math.PI);
    p[id] = { x, y: 252 - curve * (1 - bend) * 0.8 + curve * bend * 0.35 + (upper ? -up : low) * bend };
  });
  const gap = open * 9 + smile * 5;
  lips([61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], w, 6 + gap * 0.3, 8 + gap);
  lips([78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95], w * 0.86, 0.8, 1 + gap);
  for (const i of PORTRAIT_POINTS) if (!p[i]) p[i] = { x: 200, y: 200 };
  return p;
}
