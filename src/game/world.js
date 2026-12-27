// The party: a lit 3D room, a table, and presents. Everything is built in code.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Relative } from './people.js';
import { cloth, damask, knit, paint, strands, wood, wrapping } from './textures.js';

const { sin, cos, PI, random, min, max, abs } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const add = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot);
  if (Array.isArray(scale)) m.scale.set(...scale); else m.scale.setScalar(scale);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};
const glowMap = () => paint(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

const WRAP = { pushpa: ['#e8a72c', '#c2347a', 'star', '#c2347a'], bernard: ['#28527a', '#cfe0ea', 'stripe', '#d9dfe4'], theo: ['#241f3a', '#ff8a55', 'dot', '#ff7a45'], nia: ['#79cdb8', '#f4553d', 'dot', '#f4553d'], odile: ['#7a58ad', '#f3dc83', 'flake', '#f0d468'] };

function giftBox(id) {
  const [a, b, kind, r] = WRAP[id]; const g = new THREE.Group();
  const paper = phys({ map: wrapping(a, b, kind), roughness: 0.34, clearcoat: 0.45, clearcoatRoughness: 0.25 });
  const ribbon = phys({ color: r, roughness: 0.24, clearcoat: 0.5, side: THREE.DoubleSide });
  add(g, new RoundedBoxGeometry(1.9, 1.3, 1.6, 4, 0.035), paper, [0, 0.65, 0]);
  add(g, new RoundedBoxGeometry(2.04, 0.4, 1.74, 4, 0.04), paper, [0, 1.42, 0]);
  add(g, new RoundedBoxGeometry(0.32, 1.67, 1.78, 3, 0.02), ribbon, [0, 0.82, 0]); add(g, new RoundedBoxGeometry(2.08, 1.67, 0.32, 3, 0.02), ribbon, [0, 0.82, 0]);
  const strip = (pts, w) => { // a flat satin strip swept along a curve
    const c = new THREE.CatmullRomCurve3(pts); const n = 40; const geo = new THREE.PlaneGeometry(1, 1, n, 4); const p = geo.attributes.position; let i = 0;
    for (let y = 0; y <= 4; y++) for (let x = 0; x <= n; x++) { const q = c.getPoint(x / n); const k = (y / 4 - 0.5) * w * (0.35 + 0.65 * sin((x / n) * PI)); p.setXYZ(i++, q.x, q.y + sin((y / 4) * PI) * 0.02, q.z + k); }
    geo.computeVertexNormals(); return geo;
  };
  for (const s of [-1, 1]) {
    add(g, strip([V(0, 1.68, 0), V(s * 0.36, 2.12, 0.04), V(s * 0.82, 2.16, 0.08), V(s * 0.78, 1.8, 0.08), V(s * 0.3, 1.68, 0.03), V(0, 1.68, 0)], 0.42), ribbon);
    add(g, strip([V(0, 1.68, 0.05), V(s * 0.3, 1.73, 0.4), V(s * 0.52, 1.66, 0.72), V(s * 0.72, 1.38, 0.96), V(s * 0.74, 1.08, 0.99)], 0.36), ribbon);
  }
  add(g, new THREE.SphereGeometry(0.17, 24, 18), ribbon, [0, 1.76, 0.02], [0, 0, 0], [1.15, 0.85, 1.1]);
  g.rotation.y = -0.32;
  return g;
}

function sweater() {
  const g = new THREE.Group(); const k = knit('#3fa08c', [7, 6]); const wool = phys({ map: k.map, bumpMap: k.bump, bumpScale: 5, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#bff3e6') });
  const y = knit('#f0ae35', [9, 1.4]); const rib = phys({ map: y.map, bumpMap: y.bump, bumpScale: 4, roughness: 1, sheen: 0.8 });
  const sleeve = (a, b, r) => { const d = b.clone().sub(a); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); const m = add(g, new THREE.CapsuleGeometry(r, d.length(), 8, 24), wool); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.copy(q); m.scale.z = 0.62; const c = add(g, new THREE.CylinderGeometry(r * 0.97, r * 0.9, 0.24, 28), rib); c.position.copy(b).addScaledVector(d.normalize(), 0.16); c.quaternion.copy(q); c.scale.z = 0.66; };
  add(g, new THREE.SphereGeometry(1, 40, 32), wool, [0, 1.25, 0], [0, 0, 0], [0.84, 1.08, 0.34]); add(g, new RoundedBoxGeometry(1.5, 1.35, 0.52, 6, 0.24), wool, [0, 0.95, 0]);
  add(g, new RoundedBoxGeometry(1.52, 0.24, 0.55, 5, 0.1), rib, [0, 0.27, 0]); add(g, new THREE.TorusGeometry(0.33, 0.1, 14, 36), rib, [0, 2.2, 0.03], [PI / 2 - 0.3, 0, 0], [1, 0.75, 1]);
  sleeve(V(-0.66, 1.85, 0), V(-1.2, 0.85, 0.1), 0.235); sleeve(V(0.66, 1.85, 0), V(1.2, 0.85, 0.1), 0.235);
  sleeve(V(0.02, 1.35, 0.3), V(0.42, 0.62, 1.05), 0.225); // the third one
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.08 : 0.19; star.lineTo(cos((i * PI) / 5 + PI / 2) * r, sin((i * PI) / 5 + PI / 2) * r); }
  add(g, new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelSize: 0.015, bevelThickness: 0.015 }), rib, [-0.38, 1.35, 0.33]);
  g.rotation.set(-0.08, -0.22, 0); return g;
}
function portrait(photo) {
  const g = new THREE.Group(); const gold = phys({ color: '#d79a2b', metalness: 0.85, roughness: 0.28, clearcoat: 0.4 });
  const [w, h] = [1.72, 2.12];
  for (const s of [-1, 1]) { add(g, new RoundedBoxGeometry(0.24, h + 0.24, 0.2, 5, 0.08), gold, [(s * w) / 2, h / 2 + 0.12, 0]); add(g, new RoundedBoxGeometry(w + 0.24, 0.24, 0.2, 5, 0.08), gold, [0, h / 2 + 0.12 + (s * h) / 2, 0]); for (const t of [-1, 1]) add(g, new THREE.SphereGeometry(0.17, 20, 16), gold, [(s * w) / 2, h / 2 + 0.12 + (t * h) / 2, 0.07]); }
  add(g, new THREE.PlaneGeometry(w - 0.12, h - 0.12), phys({ map: photo, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 }), [0, h / 2 + 0.12, 0.04]);
  add(g, new RoundedBoxGeometry(w, h, 0.08, 2, 0.02), wood && std({ map: wood() }), [0, h / 2 + 0.12, -0.05]);
  g.rotation.set(-0.12, -0.24, 0); return g;
}
function headphones() {
  const g = new THREE.Group(); const shell = phys({ color: '#e4502c', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 }); const dark = std({ color: '#1a1822', roughness: 0.75 }); const metal = phys({ color: '#d5d9e2', metalness: 1, roughness: 0.16 });
  add(g, new THREE.TorusGeometry(0.86, 0.075, 18, 70, PI), metal, [0, 1.15, 0]); add(g, new THREE.TorusGeometry(0.8, 0.12, 18, 60, PI * 0.72), dark, [0, 1.15, 0], [0, 0, PI * 0.14], [1, 1, 1.5]);
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(0.45, 0.4, 0.3, 48), shell, [s * 0.96, 0.92, 0], [0, 0, s * PI / 2]); add(g, new THREE.TorusGeometry(0.3, 0.14, 18, 40), dark, [s * 0.76, 0.92, 0], [0, PI / 2, 0]); add(g, new THREE.TorusGeometry(0.27, 0.022, 10, 40), metal, [s * 1.12, 0.92, 0], [0, PI / 2, 0]); add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 32), metal, [s * 1.115, 0.92, 0], [0, 0, PI / 2]); }
  add(g, new THREE.CylinderGeometry(0.92, 1.02, 0.42, 56), phys({ color: '#2b2744', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#9a90ff') }), [0, 0.21, 0]);
  g.rotation.y = 0.55; g.userData.spin = true; return g;
}
function macaroni() {
  const g = new THREE.Group(); const pic = new THREE.Group(); g.add(pic);
  add(pic, new RoundedBoxGeometry(2.1, 2.35, 0.06, 3, 0.02), std({ map: paint(512, 560, (c, w, h) => { c.fillStyle = '#f5a9bd'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(255,255,255,${random() * 0.16})`; c.fillRect(random() * w, random() * h, 3, 1); } c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(250, 262, 190, 215, 0.1, 0, 7); c.fill(); c.fillStyle = '#2c7f70'; c.font = '64px "Bagel Fat One"'; c.save(); c.translate(130, 535); c.rotate(-0.06); c.fillText('YOU', 0, 0); c.restore(); }), roughness: 0.9 }));
  const elbow = new THREE.TorusGeometry(0.075, 0.036, 10, 14, PI); const pasta = phys({ color: '#eeb04a', roughness: 0.32, clearcoat: 0.5 }); const red = phys({ color: '#e2472f', roughness: 0.3, clearcoat: 0.6 }); const brown = phys({ color: '#a45f22', roughness: 0.35, clearcoat: 0.5 });
  const put = (m, x, y, r) => add(pic, elbow, m, [x, y, 0.06 + random() * 0.03], [random() * 0.5, random() * 0.5, r]);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * PI * 2; put(pasta, cos(a) * 0.66 + (random() - 0.5) * 0.03, 0.08 + sin(a) * 0.77, a + PI / 2 + (random() - 0.5) * 0.7); }
  for (let i = 0; i < 54; i++) put(brown, (random() - 0.5) * 1.15, 0.72 + random() * 0.32 - 0.1, random() * 6);
  for (let i = 0; i < 11; i++) { const u = i / 10 - 0.5; put(red, u * 0.78, -0.42 + u * u * 1.1 + u * 0.2, random() * 0.7 + PI); }
  for (let i = 0; i < 5; i++) put(pasta, 0.02 + i * 0.012, 0.2 - i * 0.075, PI / 2);
  for (const [x, y, r] of [[-0.27, 0.3, 0.16], [0.28, 0.36, 0.23]]) { add(pic, new THREE.SphereGeometry(r, 26, 18), phys({ color: '#fff', roughness: 0.1, clearcoat: 1 }), [x, y, 0.06], [0, 0, 0], [1, 1, 0.45]); add(pic, new THREE.SphereGeometry(r * 0.5, 18, 14), phys({ color: '#0d0a10', roughness: 0.2 }), [x + r * 0.3, y - r * 0.35, 0.06 + r * 0.34], [0, 0, 0], [1, 1, 0.4]); }
  pic.position.y = 1.2; pic.rotation.set(-0.13, -0.24, 0.03); return g;
}
function fish() {
  const g = new THREE.Group(); const board = new THREE.Group(); g.add(board);
  add(board, new RoundedBoxGeometry(2.7, 1.5, 0.18, 5, 0.08), phys({ map: wood('#5f311a', '#91562c'), roughness: 0.38, clearcoat: 0.6 }), [0, 1.0, -0.05]); add(board, new RoundedBoxGeometry(0.72, 0.17, 0.03, 3, 0.01), phys({ color: '#dba43c', metalness: 0.9, roughness: 0.25 }), [0, 0.38, 0.06]);
  const scales = paint(256, 256, (c, w, h) => { c.fillStyle = '#2b9187'; c.fillRect(0, 0, w, h); for (let y = 9; y >= 0; y--) for (let x = -1; x < 9; x++) { const q = c.createRadialGradient(x * 32 + (y % 2) * 16, y * 28 - 4, 3, x * 32 + (y % 2) * 16, y * 28, 20); q.addColorStop(0, '#83e0cd'); q.addColorStop(1, '#176a64'); c.fillStyle = q; c.beginPath(); c.arc(x * 32 + (y % 2) * 16, y * 28, 18, 0, 7); c.fill(); } }, { repeat: [5, 3] });
  const skin = phys({ map: scales, bumpMap: scales, bumpScale: 1.6, roughness: 0.2, clearcoat: 1, iridescence: 0.7 }); const fin = phys({ color: '#e8743a', roughness: 0.3, clearcoat: 0.7, side: THREE.DoubleSide }); const lip = phys({ color: '#e89a7e', roughness: 0.25, clearcoat: 1 });
  const tail = new THREE.Group(); const head = new THREE.Group(); board.add(tail, head); head.position.set(-0.25, 1.04, 0.24); tail.position.set(0.32, 1.04, 0.22);
  add(board, new THREE.SphereGeometry(1, 40, 28), skin, [0.02, 1.04, 0.22], [0, 0, 0], [0.78, 0.42, 0.27]);
  add(head, new THREE.SphereGeometry(1, 36, 26), skin, [-0.32, 0, 0], [0, 0, 0], [0.52, 0.37, 0.28]);
  const mouth = add(head, new THREE.TorusGeometry(0.13, 0.05, 14, 30), lip, [-0.83, 0, 0.04], [0, PI / 2 - 0.25, 0]); add(head, new THREE.SphereGeometry(0.12, 16, 12), std({ color: '#3a0d12' }), [-0.79, 0, 0.04]);
  add(head, new THREE.SphereGeometry(0.115, 22, 16), phys({ color: '#fff', roughness: 0.08, clearcoat: 1 }), [-0.45, 0.13, 0.22]); add(head, new THREE.SphereGeometry(0.062, 16, 12), phys({ color: '#0b0a0f', roughness: 0.1 }), [-0.47, 0.135, 0.3]);
  add(tail, new THREE.SphereGeometry(1, 30, 22), skin, [0.32, 0, 0], [0, 0, 0], [0.45, 0.25, 0.17]);
  const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(0.24, 0.12, 0.42, 0.44); f.quadraticCurveTo(0.34, 0.1, 0.44, 0); f.quadraticCurveTo(0.34, -0.1, 0.42, -0.44); f.quadraticCurveTo(0.24, -0.12, 0, 0);
  add(tail, new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelSize: 0.02, bevelThickness: 0.02 }), fin, [0.66, 0, -0.02]);
  const d = new THREE.Shape(); d.moveTo(-0.4, 0); d.quadraticCurveTo(-0.1, 0.42, 0.42, 0.02); add(board, new THREE.ExtrudeGeometry(d, { depth: 0.03, bevelSize: 0.015, bevelThickness: 0.015 }), fin, [0.05, 1.38, 0.18]); add(board, new THREE.SphereGeometry(0.2, 18, 12), fin, [0.02, 0.92, 0.5], [0, 0, 0.5], [1, 0.5, 0.18]);
  board.scale.setScalar(1.12); board.rotation.set(-0.1, -0.2, 0); g.userData.tick = (t) => { const k = max(0, sin(t / 105)); head.rotation.y = -k * 0.5; tail.rotation.y = k * 0.55; mouth.scale.set(1, 0.6 + abs(sin(t / 95)) * 0.75, 1); }; return g;
}

export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(33, 1.6, 0.1, 60);
    this.env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env; this.scene.environmentIntensity = 0.34;
    const key = new THREE.SpotLight('#ffd3a0', 190, 0, 0.62, 0.9); key.position.set(4.6, 6.6, 6.4); key.target.position.set(-0.4, 1.7, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 7; key.shadow.camera.near = 3; key.shadow.camera.far = 18;
    const cool = new THREE.DirectionalLight('#86a8ff', 1.15); cool.position.set(-6, 4, 2.5); const rim = new THREE.SpotLight('#ffb877', 130, 0, 0.8, 1); rim.position.set(3.2, 5, -4); rim.target.position.set(-1, 2.6, 0);
    this.key = key; this.scene.add(key, key.target, cool, rim, rim.target);
    this.table(); this.bg = this.room(); this.glow = glowMap(); this.fairy(); this.snow();
    this.gift = new THREE.Group(); this.scene.add(this.gift); this.person = null; this.sway = 0; this.push = 0; this.pushTo = 0; this.pop = 1;
    this.slow = 0; this.ratio = min(devicePixelRatio || 1, 1.75);
    addEventListener('resize', () => this.size()); this.size();
  }
  size() { const [w, h] = [innerWidth, innerHeight]; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h > 1.45 ? 33 : 33 * min(1.7, 1.45 / (w / h)); this.cam.updateProjectionMatrix(); }

  table() {
    const top = add(this.scene, new RoundedBoxGeometry(15, 0.3, 7, 4, 0.08), std({ map: cloth(), roughness: 0.94 }), [0, -0.15, 4.1]); top.castShadow = false;
    const china = phys({ color: '#f3efe6', roughness: 0.14, clearcoat: 1 }); const mug = new THREE.Group(); mug.position.set(-3.35, 0, 2.7); this.scene.add(mug);
    const prof = [[0, 0], [0.34, 0], [0.42, 0.08], [0.43, 0.8], [0.4, 0.82], [0.37, 0.78], [0.36, 0.1], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
    add(mug, new THREE.LatheGeometry(prof, 48), china); add(mug, new THREE.TorusGeometry(0.22, 0.06, 14, 30, PI * 1.15), china, [-0.42, 0.42, 0], [0, 0, PI / 2 - 0.2]); add(mug, new THREE.CylinderGeometry(0.37, 0.37, 0.02, 40), phys({ color: '#3b190d', roughness: 0.15 }), [0, 0.7, 0]); add(mug, new THREE.TorusGeometry(0.432, 0.02, 8, 48), std({ color: '#c33a2b' }), [0, 0.62, 0], [PI / 2, 0, 0]);
    for (const [x, z, s] of [[0.1, 0.08, 1], [-0.13, 0.02, 0.9], [0.02, -0.16, 0.95]]) add(mug, new RoundedBoxGeometry(0.17, 0.13, 0.17, 4, 0.05), std({ color: '#fff7ee', roughness: 0.8 }), [x, 0.74, z], [0.1, x * 9, 0.1], s);
    const plate = new THREE.Group(); plate.position.set(3.75, 0, 3); this.scene.add(plate);
    add(plate, new THREE.LatheGeometry([[0, 0.02], [0.5, 0.02], [0.84, 0.12], [0.86, 0.15], [0.5, 0.07], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)), 56), china);
    const dough = std({ color: '#b8743a', roughness: 0.88 }); const chip = phys({ color: '#2c130b', roughness: 0.3 });
    for (const [x, y, z, a] of [[-0.24, 0.13, 0.1, 0], [0.24, 0.13, 0.14, 0.05], [0, 0.13, -0.27, 0], [0.02, 0.27, 0.03, 0.14]]) { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.set(a, x * 7, a); plate.add(c); add(c, new THREE.SphereGeometry(0.29, 26, 16), dough, [0, 0, 0], [0, 0, 0], [1, 0.27, 1]); for (let i = 0; i < 9; i++) { const q = random() * 6.3; const d = random() * 0.21; add(c, new THREE.SphereGeometry(0.036, 8, 6), chip, [cos(q) * d, 0.07 - d * 0.1, sin(q) * d]); } }
  }

  // The far room never moves, so it is rendered once, softened like a lens would,
  // and hung behind the scene. That leaves the processor free for the camera SDK.
  room() {
    const s = new THREE.Scene(); s.environment = this.env; s.environmentIntensity = 0.2;
    add(s, new THREE.PlaneGeometry(26, 14), std({ map: damask(), roughness: 0.9 }), [0, 4, -4]);
    add(s, new THREE.BoxGeometry(26, 0.22, 0.25), std({ map: wood('#5a2f1c', '#7e4a2a', [8, 1]) }), [0, 0.55, -3.9]); add(s, new THREE.BoxGeometry(26, 4, 0.1), std({ map: wood('#4d2919', '#6e4025', [6, 1]) }), [0, -1.55, -3.95]);
    const white = std({ color: '#ece6da', roughness: 0.5 }); const night = paint(256, 320, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#101b46'); q.addColorStop(1, '#6f86c9'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6da'; g.shadowBlur = 40; g.shadowColor = '#fff2c4'; g.beginPath(); g.arc(186, 66, 20, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#1d3157'; for (let i = 0; i < 11; i++) { const x = i * 27; const k = 46 + (i * 37) % 50; g.beginPath(); g.moveTo(x - 24, h - 40); g.lineTo(x, h - 40 - k); g.lineTo(x + 24, h - 40); g.fill(); } g.fillStyle = '#d9e4fb'; g.beginPath(); g.ellipse(120, h, 230, 52, 0, 0, 7); g.fill(); });
    add(s, new THREE.PlaneGeometry(3, 3.7), new THREE.MeshBasicMaterial({ map: night }), [1.7, 4.1, -3.95]);
    for (const x of [0.15, 1.7, 3.25]) add(s, new THREE.BoxGeometry(0.17, 3.9, 0.2), white, [x, 4.1, -3.85]); for (const y of [2.2, 4.1, 6]) add(s, new THREE.BoxGeometry(3.3, 0.17, 0.2), white, [1.7, y, -3.85]); add(s, new THREE.BoxGeometry(3.7, 0.16, 0.6), white, [1.7, 2.1, -3.7]);
    const velvet = phys({ color: '#a32636', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#ff9a90') }); for (const side of [-1, 1]) for (let i = 0; i < 7; i++) add(s, new THREE.CylinderGeometry(0.13, 0.17, 5.4, 14), velvet, [1.7 + side * (1.85 + i * 0.15), 3.9, -3.5 + (i % 2) * 0.12]);
    // Lamp on a sideboard.
    add(s, new RoundedBoxGeometry(3.6, 2.2, 1.1, 3, 0.05), phys({ map: wood('#6a3519', '#a0602f'), roughness: 0.35, clearcoat: 0.5 }), [6, 0.4, -3.1]); add(s, new THREE.SphereGeometry(0.36, 30, 24), phys({ color: '#2f8a80', roughness: 0.12, clearcoat: 1 }), [5.7, 1.85, -3], [0, 0, 0], [1, 1.15, 1]); add(s, new THREE.CylinderGeometry(0.5, 0.78, 0.95, 40, 1, true), std({ color: '#ffdf9e', emissive: '#ffb452', emissiveIntensity: 2.1, side: THREE.DoubleSide }), [5.7, 2.85, -3]);
    const lamp = new THREE.PointLight('#ffb35c', 60, 0, 1.8); lamp.position.set(5.6, 2.9, -2.2); s.add(lamp);
    // Tree.
    const tree = new THREE.Group(); tree.position.set(-4.8, -0.9, -2.4); s.add(tree); const n = 5200; const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.028, 0.42, 4), std({ color: '#ffffff', roughness: 0.75 }), n); const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const C = new THREE.Color();
    const cone = (u) => { const step = (u * 6) % 1; return (1 - u) * 1.95 * (1.1 - step * 0.42) + 0.06; };
    for (let i = 0; i < n; i++) { const u = 1 - Math.sqrt(random()); const a = random() * 7; const R = cone(u) * (0.72 + random() * 0.28); Q.setFromUnitVectors(V(0, 1, 0), V(cos(a), -0.25 + random() * 0.5, sin(a)).normalize()); M.compose(V(cos(a) * R, 0.5 + u * 6.2, sin(a) * R), Q, V(1, 1, 1)); needles.setMatrixAt(i, M); needles.setColorAt(i, C.setHSL(0.39 + random() * 0.05, 0.55, 0.1 + random() * 0.12)); } tree.add(needles);
    ['#e23c30', '#f0b43a', '#e7e3f2', '#3aa6c0', '#e23c30', '#f0b43a'].forEach((c, k) => { for (let i = 0; i < 8; i++) { const u = random() * 0.88; const a = random() * 3.2; add(tree, new THREE.SphereGeometry(0.15, 20, 16), phys({ color: c, metalness: 0.55, roughness: 0.14, clearcoat: 1 }), [cos(a) * cone(u), 0.5 + u * 6.2, sin(a) * cone(u)]); } });
    for (let i = 0; i < 90; i++) { const u = random() * 0.95; const a = random() * 3.3; const q = add(tree, new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: ['#ffd98a', '#fff0c8', '#ffb35c'][i % 3] }), [cos(a) * cone(u) * 1.04, 0.5 + u * 6.2, sin(a) * cone(u) * 1.04]); q.material.color.multiplyScalar(3); }
    const tl = new THREE.PointLight('#ffcf8a', 24); tl.position.set(-3.6, 3, 0.4); const fill = new THREE.HemisphereLight('#8fb4ff', '#5a3018', 0.55); const wash = new THREE.PointLight('#ffb978', 45, 0, 1.7); wash.position.set(0, 6, 1.5); s.add(tl, fill, wash);

    const [W, H] = [1800, 1000]; const cam = new THREE.PerspectiveCamera(39, W / H, 0.1, 60); cam.position.set(0, 3.1, 9.4); cam.lookAt(0, 2.15, 0);
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.r.render(s, cam);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.filter = 'blur(5px) saturate(1.08)'; g.drawImage(this.r.domElement, -10, -10, W + 20, H + 20); g.filter = 'none';
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(10,8,20,0)'); v.addColorStop(1, 'rgba(10,8,20,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const dist = 13.4; const h = 2 * dist * Math.tan((39 * PI) / 360);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(h * (W / H), h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, depthWrite: false })); const dir = V(0, 2.15 - 3.1, -9.4).normalize(); plane.position.set(0, 3.1, 9.4).addScaledVector(dir, dist); plane.lookAt(0, 3.1, 9.4); plane.renderOrder = -1; this.scene.add(plane);
    return plane;
  }
  sprite(color, size, pos, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(...pos); this.scene.add(s); return s; }
  fairy() { const cols = ['#ffb347', '#ff5c45', '#58d6bd', '#ff86b8']; this.bulbs = Array.from({ length: 26 }, (_, i) => { const x = -6.4 + i * 0.51; const y = 5.25 - abs(sin((i / 25) * PI * 4)) * 0.34; return this.sprite(cols[i % 4], 0.62, [x, y, -1.5]); }); this.halo = this.sprite('#ff9d3f', 5.5, [4.4, 3.1, -2], 0.4); }
  snow() { this.flakes = Array.from({ length: 34 }, () => { const s = this.sprite('#dfe9ff', 0.05 + random() * 0.07, [0.4 + random() * 2.7, 2.4 + random() * 2.9, -3], 0.85); s.userData.v = 0.15 + random() * 0.3; return s; }); }

  // Everything is built and drawn once before play. A stutter at the reveal would
  // hide the very split second the game is about.
  async warm(rounds, bernard, onStep) {
    this.people ??= new Map(); this.presents ??= new Map();
    const hold = [this.person, this.gift];
    for (const r of rounds) {
      for (const f of [() => this.meet(r.look), () => this.put('box', r.id), () => this.put(r.gift, r.id, bernard)]) { f(); this.gift.scale.setScalar(1); this.r.render(this.scene, this.cam); await new Promise((q) => setTimeout(q, 0)); }
      onStep();
    }
    this.scene.remove(this.gift); if (this.person) this.scene.remove(this.person.g);
    [this.person, this.gift] = hold; if (this.person) this.scene.add(this.person.g); this.scene.add(this.gift);
  }
  meet(spec) {
    if (this.person) this.scene.remove(this.person.g);
    this.people ??= new Map();
    if (spec && !this.people.has(spec)) this.people.set(spec, new Relative(spec));
    this.person = spec ? this.people.get(spec) : null;
    if (this.person) { this.person.turn(false); this.person.now.spin = 0; this.person.talkUntil = 0; this.scene.add(this.person.g); }
    return this.person;
  }
  // Uncle Bernard's present really is a photograph of Uncle Bernard.
  photo(spec) {
    const s = new THREE.Scene(); s.background = new THREE.Color('#56788f'); s.environment = this.env; s.environmentIntensity = 0.5; const k = new THREE.SpotLight('#ffe2bd', 90, 0, 0.7, 1); k.position.set(3, 6, 6); k.target.position.set(0, 3, 0); s.add(k, k.target);
    const p = new Relative(spec); Object.assign(p.now, { mood: 0.95, doubt: 0.7, look: -0.3 }); p.to = { ...p.now }; p.blinkAt = 1e9; s.add(p.g); p.draw(1000); p.eyes[1].up.rotation.x = 0.4; p.eyes[1].lo.rotation.x = 0.05;
    const c = new THREE.PerspectiveCamera(30, 1.6 / 2, 0.1, 30); c.position.set(0, 3.1, 7.6); c.lookAt(0, 2.75, 0); const rt = new THREE.WebGLRenderTarget(640, 800, { samples: 4, colorSpace: THREE.SRGBColorSpace }); this.r.setRenderTarget(rt); this.r.render(s, c); this.r.setRenderTarget(null); return rt.texture;
  }
  put(kind, id, bernard) {
    this.scene.remove(this.gift); const make = { box: () => giftBox(id), sweater, headphones, macaroni, fish, portrait: () => portrait(this.photo(bernard)) }[kind]; this.presents ??= new Map(); const name = kind === 'box' ? `box-${id}` : kind; if (!this.presents.has(name)) this.presents.set(name, make ? make() : new THREE.Group()); this.gift = this.presents.get(name);
    this.gift.position.set(1.75, 0.01, 1.75); this.pop = 0; this.scene.add(this.gift);
  }
  draw(t) {
    const dt = min(60, t - (this.t || t)); this.t = t; const k = 1 - Math.exp(-dt / 330);
    this.push += (this.pushTo - this.push) * k; this.pop = min(1, this.pop + dt / 520); const p = this.pop; const e = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
    this.gift.scale.setScalar(max(0.01, e)); if (this.gift.userData.tick) this.gift.userData.tick(t); if (this.gift.userData.spin) this.gift.rotation.y += dt * 0.0006;
    this.cam.position.set(sin(t / 5200) * 0.13 - this.push * 0.25, 3.35 + sin(t / 4100) * 0.05, 9.9 - this.push * 2.3); this.cam.lookAt(-this.push * 0.6, 1.95 + this.push * 0.5, 0);
    this.bulbs.forEach((b, i) => { b.material.opacity = 0.62 + 0.38 * sin(t / 620 + i * 1.7); }); this.flakes.forEach((f) => { f.position.y -= (f.userData.v * dt) / 1000; f.position.x += sin(t / 900 + f.userData.v * 40) * 0.0012; if (f.position.y < 2.3) f.position.y = 5.3; });
    if (this.person) this.person.draw(t); this.r.render(this.scene, this.cam);
    // Drop resolution before frame rate: the SDK needs a steady camera.
    this.slow = this.slow * 0.96 + (dt > 27 ? 0.04 : 0); if (this.slow > 0.6 && this.ratio > 0.75) { this.ratio *= 0.8; this.slow = 0; this.size(); }
  }
}
