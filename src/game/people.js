// The relatives, modelled in code: no downloaded models or textures.
import * as THREE from 'three';
import { bump, eyeTexture, knit, strands } from './textures.js';

const { sin, cos, max, min, sqrt, PI, abs, random } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const shadow = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
const mesh = (g, m, p) => { const o = shadow(new THREE.Mesh(g, m)); if (p) o.position.copy(p); return o; };

/* ---- the head is a formula, so lips and brows can sit exactly on it ---- */
const HX = 1; const HY = 1.17; const HZ = 0.98;
const wide = (y) => (y < 0 ? 1 - 0.22 * y * y : 1 - 0.05 * y * y);
const deep = (y) => (y < 0 ? 1 - 0.1 * y * y : 1);
const onHead = (d, k = 1) => V(d.x * HX * wide(d.y) * k, d.y * HY * k, d.z * HZ * deep(d.y) * k);
export function front(X, Y) {
  const y = max(-0.98, min(0.98, Y / HY));
  const x = X / (HX * wide(y));
  return sqrt(max(0, 1 - x * x - y * y)) * HZ * deep(y);
}
// k may be a number or a function of direction, which is how hair tucks under skin.
function headGeometry(k = 1) {
  const g = new THREE.SphereGeometry(1, 96, 72);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const v = onHead(d, typeof k === 'number' ? k : k(d)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

function limb(a, b, r, mat) {
  const d = b.clone().sub(a);
  const m = mesh(new THREE.CapsuleGeometry(r, d.length(), 10, 22), mat, a.clone().add(b).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}

const M4 = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const UP = V(0, 1, 0);
function scatter(geo, mat, items) {
  const im = shadow(new THREE.InstancedMesh(geo, mat, items.length));
  const c = new THREE.Color();
  items.forEach(({ p, dir, s = 1, spin = 0, tint }, i) => {
    Q.setFromUnitVectors(UP, dir.clone().normalize());
    if (spin) Q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
    M4.compose(p, Q, s.isVector3 ? s : V(s, s, s)); im.setMatrixAt(i, M4);
    im.setColorAt(i, c.setScalar(tint ?? 0.8 + random() * 0.35));
  });
  return im;
}
// Evenly spread directions over a sphere.
const fib = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n; const r = sqrt(1 - y * y); const a = i * 2.39996; return V(cos(a) * r, y, sin(a) * r); });
const curlGeo = new THREE.TorusGeometry(0.085, 0.042, 8, 14);
const curls = (mat, dirs, size = 1, base = 1.03) => scatter(curlGeo, mat, dirs.map((d) => ({ p: onHead(d, base + random() * 0.09), dir: V(d.x + (random() - 0.5) * 1.6, d.y + (random() - 0.5) * 1.6, d.z + (random() - 0.5) * 1.6), s: size * (0.85 + random() * 0.6), spin: random() * 6 })));
// Above zero is hair, below zero is face. Hair thickness fades to nothing at the edge.
const blend = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + (h * h * k) / 4; };
const edge = (d) => blend(d.y - 0.76 + 0.06 * cos(d.x * 2.6), -blend(d.z - 0.12 - d.y * 0.25, -(d.y + 0.36 - d.z * 0.35), 0.3), 0.3);
const hairline = (d) => edge(d) > 0;
const cap = (thick) => headGeometry((d) => 0.975 + (thick + 0.025) * min(1, max(0, edge(d) + 0.03) / 0.12) ** 0.6);

function hair(style, colour) {
  const g = new THREE.Group();
  const map = strands();
  const mat = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.5, bumpMap: map, bumpScale: 3.2, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new THREE.Color(colour).lerp(new THREE.Color('#fff'), 0.35) });
  const wiry = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.62 });
  if (style === 'bun') {
    g.add(mesh(cap(0.07), mat));
    const bun = mesh(new THREE.SphereGeometry(0.44, 40, 30), mat, V(0, 1.42, -0.2)); bun.scale.y = 0.86; bun.rotation.z = 0.3; g.add(bun);
    const tie = mesh(new THREE.TorusGeometry(0.27, 0.06, 12, 30), new THREE.MeshStandardMaterial({ color: '#f6b73c', roughness: 0.4 }), V(0, 1.17, -0.17)); tie.rotation.x = PI / 2; g.add(tie);
  } else if (style === 'bald') {
    const s = new THREE.CapsuleGeometry(0.022, 0.2, 3, 6);
    g.add(scatter(s, wiry, fib(2600).filter((d) => d.y > -0.32 && d.y < 0.2 && d.z < 0.1).map((d) => ({ p: onHead(d, 1.03 + random() * 0.05), dir: V(d.x * 0.5 + (random() - 0.5) * 0.5, -1, d.z * 0.5) }))));
    for (let i = 0; i < 9; i++) { const c = new THREE.CatmullRomCurve3([-0.55, -0.2, 0.15, 0.5].map((x) => onHead(V(x, 0.86 + i * 0.012, 0.3 - i * 0.055).normalize(), 1.012))); g.add(mesh(new THREE.TubeGeometry(c, 18, 0.009, 5), wiry)); }
  } else if (style === 'puffs') {
    g.add(mesh(cap(0.05), mat));
    for (const x of [-1, 1]) {
      const c = V(x * 0.93, 0.98, -0.12);
      g.add(mesh(new THREE.SphereGeometry(0.46, 24, 18), wiry, c));
      g.add(scatter(curlGeo, wiry, fib(360).map((d) => ({ p: c.clone().addScaledVector(d, 0.47 + random() * 0.07), dir: V(random() - 0.5, random() - 0.5, random() - 0.5), s: 0.8 + random() * 0.4 }))));
      const tie = mesh(new THREE.TorusGeometry(0.24, 0.075, 12, 28), new THREE.MeshPhysicalMaterial({ color: '#e2472f', roughness: 0.25, clearcoat: 1 }), V(x * 0.69, 0.77, -0.08)); tie.lookAt(c); g.add(tie);
    }
  } else {
    const perm = style === 'perm';
    g.add(mesh(cap(0.04), wiry));
    g.add(curls(wiry, fib(perm ? 1500 : 1700).filter(hairline), perm ? 1.25 : 1.05, perm ? 1.1 : 1.07));
    g.add(curls(wiry, fib(800).filter((d) => hairline(d) && d.y > 0.2), 1.15, perm ? 1.2 : 1.19));
  }
  return g;
}

/* ---- a tube whose path changes every frame, for the lips ---- */
class Ribbon {
  constructor(n, mat) {
    this.n = n; this.k = 8; this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * this.k * 3), 3));
    const ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < this.k; j++) { const a = i * this.k + j; const b = ((i + 1) % n) * this.k + j; const c = ((i + 1) % n) * this.k + ((j + 1) % this.k); const d = i * this.k + ((j + 1) % this.k); ix.push(a, d, b, b, d, c); }
    this.g.setIndex(ix); this.m = mesh(this.g, mat); this.m.frustumCulled = false; this.m.castShadow = false;
  }
  set(pts, radius) {
    const p = this.g.attributes.position; const t = V(); const u = V(); const f = V(0, 0, 1); const n = this.n;
    for (let i = 0; i < n; i++) {
      t.subVectors(pts[(i + 1) % n], pts[(i + n - 1) % n]).normalize(); u.crossVectors(f, t).normalize();
      for (let j = 0; j < this.k; j++) { const a = (j / this.k) * PI * 2; const r = radius(i / n); p.setXYZ(i * this.k + j, pts[i].x + u.x * cos(a) * r, pts[i].y + u.y * cos(a) * r, pts[i].z + sin(a) * r * 0.8); }
    }
    p.needsUpdate = true; this.g.computeVertexNormals();
  }
}
class Patch {
  constructor(w, h, mat) { this.w = w; this.h = h; this.g = new THREE.PlaneGeometry(1, 1, w, h); this.m = new THREE.Mesh(this.g, mat); this.m.frustumCulled = false; }
  set(f) { const p = this.g.attributes.position; let i = 0; for (let y = 0; y <= this.h; y++) for (let x = 0; x <= this.w; x++) { const v = f(x / this.w, y / this.h); p.setXYZ(i++, v.x, v.y, v.z); } p.needsUpdate = true; this.g.computeVertexNormals(); }
}

export class Relative {
  constructor(spec) {
    const { skin, hair: hc, style, top, trim, specs, tash, small, brow } = spec;
    this.g = new THREE.Group();
    this.size = small ? 0.8 : 1;
    const base = new THREE.Color(skin); const warm = base.clone().lerp(new THREE.Color('#d8402c'), 0.24 + base.r * 0.16);
    const pores = bump(512, 3400, 1.4);
    const skinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, bumpMap: pores, bumpScale: 0.5, sheen: 0.4, sheenRoughness: 0.45, sheenColor: base.clone().lerp(new THREE.Color('#ffb08a'), 0.5), clearcoat: 0.12, clearcoatRoughness: 0.5 });
    const plain = skinMat.clone(); plain.vertexColors = false; plain.color = base;
    const rosy = plain.clone(); rosy.color = warm.clone().lerp(base, 0.45);
    const fabric = knit(top);
    const cloth = new THREE.MeshPhysicalMaterial({ map: fabric.map, bumpMap: fabric.bump, bumpScale: 4, roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(top).lerp(new THREE.Color('#fff'), 0.4) });
    const trimMat = new THREE.MeshPhysicalMaterial({ color: trim, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color('#fff') });

    // Body, arms and hands resting on the table.
    const torso = mesh(new THREE.SphereGeometry(1, 48, 40), cloth, V(0, 0.25, -0.1)); torso.scale.set(1.42, 1.62, 0.86); this.g.add(torso);
    this.torso = torso;
    const collar = mesh(new THREE.TorusGeometry(0.47, 0.15, 16, 44), trimMat, V(0, 1.72, -0.04)); collar.rotation.x = PI / 2 - 0.16; this.g.add(collar);
    this.g.add(mesh(new THREE.CylinderGeometry(0.39, 0.45, 0.9, 32), plain, V(0, 1.95, -0.05)));
    for (const s of [-1, 1]) {
      const [a, b, c] = [V(s * 1.12, 1.02, -0.08), V(s * 1.5, 0.34, 0.86), V(s * 0.78, 0.25, 1.72)];
      this.g.add(limb(a, b, 0.33, cloth), limb(b, c, 0.27, cloth));
      const cuff = mesh(new THREE.TorusGeometry(0.23, 0.08, 12, 28), trimMat, c); cuff.lookAt(b); this.g.add(cuff);
      const hand = new THREE.Group(); hand.position.set(s * 0.55, 0.2, 1.93); hand.rotation.y = -s * 0.75;
      const palm = mesh(new THREE.SphereGeometry(0.21, 26, 20), plain); palm.scale.set(1, 0.62, 1.12); hand.add(palm);
      for (let i = 0; i < 4; i++) hand.add(limb(V((i - 1.5) * 0.105, 0.02, 0.13), V((i - 1.5) * 0.115, -0.07, 0.36 - abs(i - 1.5) * 0.035), 0.056, plain));
      hand.add(limb(V(-s * 0.15, 0, 0), V(-s * 0.27, -0.04, 0.17), 0.06, plain));
      this.g.add(hand);
    }

    // Head.
    const h = (this.head = new THREE.Group()); h.position.set(0, 3.1, 0); this.g.add(h);
    const hg = headGeometry();
    const col = new Float32Array(hg.attributes.position.count * 3); const p = hg.attributes.position; const c = new THREE.Color();
    const spots = [[-0.55, -0.24, 0.36], [0.55, -0.24, 0.36], [0, -0.14, 0.2], [0, -0.95, 0.24]];
    for (let i = 0; i < p.count; i++) {
      let k = 0; if (p.getZ(i) > 0) for (const [x, y, r] of spots) k = max(k, Math.exp(-((p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2) / (r * r)));
      c.copy(base).lerp(warm, k * 0.85); col.set([c.r, c.g, c.b], i * 3);
    }
    hg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    h.add(mesh(hg, skinMat));
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.SphereGeometry(0.23, 24, 20), rosy, V(s * 1.01, 0, -0.04)); ear.scale.set(0.45, 1.1, 0.8); h.add(ear);
      const rim = mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 24), plain, V(s * 1.07, 0.02, 0.02)); rim.scale.y = 1.25; rim.rotation.y = s * 1.15; h.add(rim);
    }
    const nose = mesh(new THREE.SphereGeometry(0.19, 30, 24), rosy, V(0, -0.15, front(0, -0.15) + 0.07)); nose.scale.set(1.08, 0.88, 0.95); h.add(nose);
    h.add(limb(V(0, 0.16, front(0, 0.16) - 0.03), V(0, -0.1, front(0, -0.1) + 0.03), 0.085, plain));
    for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.1, 18, 14), rosy, V(s * 0.15, -0.2, front(0.15, -0.2) + 0.03)); h.add(w); }

    // Eyes: wet spheres behind real eyelids.
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group(); const R = small ? 0.285 : 0.255; e.position.set(s * 0.37, 0.13, front(0.37, 0.13) - 0.11); e.rotation.y = s * 0.1;
      const ball = mesh(new THREE.SphereGeometry(R, 40, 30), new THREE.MeshPhysicalMaterial({ map: eyeTexture(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 })); e.add(ball);
      const up = mesh(new THREE.SphereGeometry(R * 1.085, 36, 20, 0, PI * 2, 0, PI / 2), plain); const lo = mesh(new THREE.SphereGeometry(R * 1.035, 36, 20, 0, PI * 2, PI / 2, PI / 2), plain);
      const lash = mesh(new THREE.TorusGeometry(R * 1.09, 0.016, 8, 40, PI), new THREE.MeshStandardMaterial({ color: '#1b1216', roughness: 0.5 })); lash.rotation.x = PI / 2; up.add(lash);
      e.add(up, lo); h.add(e);
      return { ball, up, lo };
    });
    const browMat = new THREE.MeshStandardMaterial({ color: brow || hc, roughness: 0.7 });
    const strand = new THREE.CapsuleGeometry(0.014, 0.12, 3, 6);
    this.brows = [-1, 1].map((s) => {
      const b = new THREE.Group();
      b.add(scatter(strand, browMat, Array.from({ length: 130 }, () => { const u = random(); const x = (u - 0.5) * 0.56; return { p: V(x, 0.05 * sin(u * PI) + (random() - 0.5) * 0.085 * (1 - abs(u - 0.5)), -0.18 * x * x - s * x * 0.42), dir: V(s, 0.35 - (s * x) * 1.2, 0.12), s: 0.9 }; })));
      h.add(b); return b;
    });
    if (tash) {
      const whisk = new THREE.CapsuleGeometry(0.02, 0.26, 3, 6);
      this.tash = new THREE.Group();
      this.tash.add(scatter(whisk, new THREE.MeshStandardMaterial({ color: hc, roughness: 0.65 }), Array.from({ length: 460 }, () => { const x = (random() - 0.5) * 1.06; const y = -0.41 - x * x * 0.42 + (random() - 0.5) * 0.13; return { p: V(x, y, front(x, y) + 0.07 + random() * 0.07), dir: V(x * 2.4, -0.75, -abs(x) * 0.7) }; })));
      h.add(this.tash);
    }
    if (specs) {
      const wire = new THREE.MeshPhysicalMaterial({ color: '#2a2430', metalness: 0.5, roughness: 0.25, clearcoat: 1 });
      for (const s of [-1, 1]) {
        const o = mesh(new THREE.TorusGeometry(0.335, 0.032, 12, 48), wire, V(s * 0.38, 0.11, front(0.38, 0.11) + 0.2)); o.rotation.y = s * 0.14; h.add(o);
        h.add(limb(V(s * 0.71, 0.15, front(0.7, 0.15) + 0.14), V(s * 1.05, 0.12, -0.05), 0.024, wire));
      }
      h.add(limb(V(-0.05, 0.16, 1.17), V(0.05, 0.16, 1.17), 0.03, wire));
    }
    h.add(hair(style, hc));

    // Mouth.
    const lip = plain.clone(); lip.color = base.clone().lerp(new THREE.Color('#9c2433'), 0.42); lip.roughness = 0.36; lip.clearcoat = 0.35;
    this.lips = new Ribbon(52, lip);
    this.inside = new Patch(26, 6, new THREE.MeshStandardMaterial({ color: '#3b0b14', roughness: 0.8, side: THREE.DoubleSide }));
    this.teeth = new Patch(26, 3, new THREE.MeshPhysicalMaterial({ color: '#fbf6ea', roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }));
    this.tongue = new Patch(20, 4, new THREE.MeshPhysicalMaterial({ color: '#d2525a', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }));
    h.add(this.lips.m, this.inside.m, this.teeth.m, this.tongue.m);

    this.now = { mood: 0.3, doubt: 0, look: 0, x: 0, lean: 0, spin: 0 };
    this.to = { ...this.now }; this.away = false; this.talkUntil = 0; this.blinkAt = 1500; this.last = 0;
  }
  set(v) { Object.assign(this.to, v); }
  turn(away) { this.away = away; this.to.spin = away ? 2.75 : 0; }

  draw(t) {
    const dt = min(60, t - (this.last || t)); this.last = t;
    const n = this.now;
    for (const k of Object.keys(n)) n[k] = lerp(n[k], this.to[k], 1 - Math.exp(-dt / (k === 'spin' ? 105 : 115)));
    const { mood, doubt, look, x, lean, spin } = n;
    const s = this.size;
    this.g.scale.setScalar(s * (1 + lean * 0.05));
    this.g.position.set(x / 100, -0.02, lean * 0.3);
    this.g.rotation.y = spin * 0.55 + 0.1;
    const breath = sin(t / 1050); this.torso.scale.set(1.42 + breath * 0.012, 1.62 + breath * 0.02, 0.86 + breath * 0.018);
    const talking = t < this.talkUntil;
    this.head.rotation.set(lean * 0.07 + (talking ? sin(t / 170) * 0.025 : 0) - max(0, mood) * 0.03, spin * 0.45 + sin(t / 1700) * 0.045 + look * 0.2, doubt * -0.15 + sin(t / 1400) * 0.02);
    this.head.position.y = 3.1 + breath * 0.012 - lean * 0.03;

    if (t > this.blinkAt + 150) this.blinkAt = t + 1600 + random() * 3000;
    const blink = t > this.blinkAt ? sin(((t - this.blinkAt) / 150) * PI) : 0;
    const joy = max(0, mood);
    const upper = lerp(lerp(-0.62, -0.18, doubt), 0.42, blink);
    const lower = lerp(0.72, 0.14, min(1, joy * 0.75 + doubt * 0.45));
    const dart = sin(t / 730) > 0.93 ? 0.09 : 0;
    this.eyes.forEach((e) => { e.up.rotation.x = upper; e.lo.rotation.x = lower; e.ball.rotation.set(0.07 + lean * 0.03, look * 0.4 + dart + 0.02, 0); });
    const gloom = max(0, -mood);
    this.brows.forEach((b, i) => {
      const side = i ? 1 : -1; const up = i ? doubt * 0.16 : -doubt * 0.08;
      const y = 0.53 + joy * 0.06 + up - gloom * 0.02; b.position.set(side * 0.38, y, front(0.38, y) + 0.06);
      b.rotation.z = side * (gloom * -0.3 + (i ? -doubt * 0.12 : doubt * 0.34));
    });

    // Lips follow the head's own surface.
    const syll = talking ? abs(sin(t / 78)) * (0.6 + 0.4 * sin(t / 230)) : 0;
    const w = 0.31 + joy * 0.16 - syll * 0.05 - gloom * 0.04; const curve = mood * 0.17;
    const open = max(0.012, syll * 0.2 + max(0, mood - 0.45) * 0.42);
    const y0 = -0.56; const at = (u, off, dz) => { const X = (u * 2 - 1) * w; const b = 1 - (u * 2 - 1) ** 2; const Y = y0 + curve * (1 - b) * 0.95 - curve * 0.35 * b + off * b + (doubt * 0.07) * (u - 0.5); return V(X, Y, front(X, Y) + dz); };
    const pts = []; for (let i = 0; i < 26; i++) pts.push(at(i / 26, open * 0.22, 0.03)); for (let i = 0; i < 26; i++) pts.push(at(1 - i / 26, -open * 0.85, 0.03));
    this.lips.set(pts, (u) => 0.034 + 0.026 * sin(((u * 2) % 1) * PI));
    const gap = (v) => lerp(open * 0.22, -open * 0.85, v);
    this.inside.set((u, v) => at(u, gap(v), 0.014));
    const show = open > 0.05; this.teeth.m.visible = this.tongue.m.visible = show;
    if (show) { const th = min(0.42, 0.1 / open); this.teeth.set((u, v) => at(0.07 + u * 0.86, gap(v * th), 0.026)); this.tongue.set((u, v) => at(0.27 + u * 0.46, gap(1 - v * 0.36 * sin(u * PI)), 0.024)); }
  }
}
