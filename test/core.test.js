import test from 'node:test';
import assert from 'node:assert/strict';
import { makeProfile, readFace, eyeOpenness, meanExpression, eyesShut, EMOTIONS } from '../src/core/face.js';
import { RevealGate } from '../src/core/gate.js';
import { judge, coverage, talkedFor } from '../src/core/judge.js';

const E = (o) => Object.fromEntries(EMOTIONS.map((e) => [e, o[e] || 0]));
const REST = E({ neutral: 80, sad: 20 });
const SMILE = E({ happy: 90, neutral: 10 });
const P = makeProfile(REST, SMILE, 0.3);

// Build a reaction at 30 fps from a function of milliseconds since the reveal.
function reaction(fn, ms = 9000) {
  const out = [];
  for (let t = 0; t <= ms; t += 33) {
    const { expr, talking = false } = fn(t);
    out.push({ t: 1000 + t, expr, talking, ...readFace(P, expr) });
  }
  return out;
}
const marks = { reveal: 1000, turn: 6000, lookBack: 7500, end: 9000 };
const run = (fn, extra = {}) => judge({ samples: reaction(fn), marks, mode: 'delight', ...extra });
const thanks = (t) => t > 2500 && t < 3500;

test('rest reads as nothing, your own smile reads as full delight', () => {
  assert.equal(readFace(P, REST).delight, 0);
  assert.equal(readFace(P, REST).leak, 0);
  assert.ok(readFace(P, SMILE).delight > 0.99);
  assert.ok(readFace(P, SMILE).leak < 1);
});
test('a smile the model calls contempt still counts as a smile, not a leak', () => {
  const odd = E({ contempt: 70, happy: 20, neutral: 10 });
  const p = makeProfile(REST, odd, 0.3);
  const r = readFace(p, odd);
  assert.ok(r.delight > 0.99);
  assert.ok(r.leak < 1);
});
test('disgust on top of rest is a leak and is named', () => {
  const r = readFace(P, E({ neutral: 40, disgust: 60 }));
  assert.equal(r.leakName, 'disgust');
  assert.ok(r.leak > 40);
});
test('a grimace is not mistaken for part of a smile', () => {
  assert.ok(readFace(P, E({ disgust: 90, neutral: 10 })).delight < 0.05);
});
test('a smile too close to the resting face is refused', () => {
  assert.equal(makeProfile(REST, E({ neutral: 75, happy: 10, sad: 15 }), 0.3).usable, false);
});
test('a quick held smile with thanks is believed', () => {
  const r = run((t) => ({ expr: t < 400 ? REST : SMILE, talking: thanks(t) }));
  assert.equal(r.believed, true);
  assert.equal(r.score, 100);
  assert.deepEqual(r.notes, ['perfect']);
  assert.ok(Math.abs(r.onsetMs - 400) < 50);
});
test('a 200 ms flash of disgust before the smile is caught at the right time', () => {
  const r = run((t) => ({ expr: t >= 300 && t < 500 ? E({ disgust: 70, neutral: 30 }) : t < 700 ? REST : SMILE, talking: thanks(t) }));
  assert.equal(r.leak.name, 'disgust');
  assert.ok(r.leak.at >= 290 && r.leak.at <= 510, String(r.leak.at));
  assert.ok(r.score < 100);
});
test('a single noisy frame is not a leak', () => {
  const r = run((t) => ({ expr: t === 330 ? E({ disgust: 80, neutral: 20 }) : SMILE, talking: thanks(t) }));
  assert.equal(r.leak, null);
});
test('dropping the smile when they turn away is caught by the look back', () => {
  const r = run((t) => ({ expr: t < 300 || t > 5200 ? REST : SMILE, talking: thanks(t) }));
  assert.equal(r.caught, true);
  assert.equal(r.believed, false);
  assert.ok(r.notes.includes('caught'));
});
test('no smile is never believed', () => {
  const r = run((t) => ({ expr: REST, talking: thanks(t) }));
  assert.equal(r.believed, false);
  assert.ok(r.notes.includes('flat'));
});
test('the hide round rewards a blank face and punishes a grin', () => {
  assert.equal(run(() => ({ expr: REST }), { mode: 'hide' }).believed, true);
  assert.equal(run((t) => ({ expr: t > 1000 ? SMILE : REST }), { mode: 'hide' }).believed, false);
});
test('a lost face is not judged instead of scored zero', () => {
  const samples = reaction(() => ({ expr: SMILE })).filter((s) => s.t < 3000 || s.t > 5000);
  const r = judge({ samples, marks, mode: 'delight' });
  assert.equal(r.judged, false);
  assert.equal(r.score, null);
  assert.equal(coverage(samples, 1000, 9000).ok, false);
});
test('pulse only matters when both readings exist', () => {
  const good = (t) => ({ expr: t < 300 ? REST : SMILE, talking: thanks(t) });
  assert.equal(run(good, { pulse: { rest: 70, now: null } }).score, 100);
  assert.equal(run(good, { pulse: { rest: 70, now: 80 } }).score, 90);
});
test('talking time ignores gaps', () => {
  assert.equal(talkedFor([{ t: 0, talking: true }, { t: 100, talking: true }, { t: 5000, talking: true }]), 300);
});
test('the gate reveals on opening, and only after the hold', () => {
  const g = new RevealGate(P, 1000);
  const ev = [];
  for (let t = 0; t < 4000; t += 33) {
    const shut = (t > 300 && t < 700) || (t > 1200 && t < 2800);
    const e = g.push({ t, eye: shut ? 0.08 : 0.3, delight: 0 });
    if (e) ev.push(e);
  }
  assert.deepEqual(ev, ['shut', 'peeked', 'shut', 'ready', 'reveal']);
  assert.ok(Math.abs(g.revealedAt - 2800) < 40);
  assert.equal(g.preSmiled, false);
});
test('smiling before you look is noticed', () => {
  const g = new RevealGate(P, 500);
  for (let t = 0; t < 1500; t += 33) g.push({ t, eye: 0.08, delight: 0.9 });
  assert.equal(g.preSmiled, true);
});
test('eye openness comes from lid distance over eye width', () => {
  const p = Array.from({ length: 478 }, () => ({ x: 0, y: 0 }));
  const eye = (l, r, lids, h) => { p[l] = { x: 0, y: 0 }; p[r] = { x: 40, y: 0 }; for (const [a, b] of lids) { p[a] = { x: 20, y: -h / 2 }; p[b] = { x: 20, y: h / 2 }; } };
  eye(33, 133, [[160, 144], [159, 145], [158, 153]], 12);
  eye(362, 263, [[385, 380], [386, 374], [387, 373]], 12);
  assert.ok(Math.abs(eyeOpenness(p) - 0.3) < 1e-9);
  assert.equal(eyesShut(P, 0.1), true);
  assert.equal(eyeOpenness([]), null);
  assert.equal(meanExpression([]), null);
});
