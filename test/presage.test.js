// Feeds real, SDK-encoded messages through the live adapter.
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '@smartspectra/node-sdk/messages';
import { PresageSignals } from '../src/signals/presage.js';

const { Metrics, decodeMetrics } = messages;
const T0 = 1798372627480000; // microseconds, the scale the SDK really uses
const mesh = (stable = true) => ({ stable, timestamp: T0, value: Array.from({ length: 478 }, (_, i) => ({ x: i, y: (i * 7) % 50 })) });

function adapter() {
  const a = Object.create(PresageSignals.prototype);
  const got = { samples: [], pulses: [] };
  Object.assign(a, { last: { eye: null, talking: false, points: null }, onSample: (s) => got.samples.push(s), onPulse: (p) => got.pulses.push(p) });
  return { got, send: (m) => a.read(decodeMetrics(Metrics.encode(Metrics.create(m)).finish())) };
}

test('expressions, landmarks and talking arrive with exact capture times', () => {
  const { got, send } = adapter();
  send({ face: { landmarks: [mesh()], talking: [{ detected: true, stable: true, timestamp: T0 + 10000 }],
    expression: [{ stable: true, timestamp: T0 + 33000, scores: [{ type: 5, confidence: 80 }, { type: 3, confidence: 12 }] }] } });
  const s = got.samples.at(-1);
  assert.equal(got.samples.length, 3);
  assert.equal(s.t, (T0 + 33000) / 1000);
  assert.equal(s.expr.happy, 80);
  assert.equal(s.expr.disgust, 12);
  assert.equal(s.talking, true);
  assert.ok(Number.isFinite(got.samples[0].eye));
  assert.ok(s.points[33] && !s.points[2000]);
});
test('unstable faces are ignored rather than guessed', () => {
  const { got, send } = adapter();
  send({ face: { landmarks: [mesh(false)], expression: [{ stable: false, timestamp: T0, scores: [{ type: 5, confidence: 99 }] }] } });
  assert.ok(got.samples.every((s) => s.expr === undefined && !s.eye && !s.points));
});
test('only stable pulse readings are used', () => {
  const { got, send } = adapter();
  send({ cardio: { pulseRate: [{ value: 71.5, stable: true, confidence: 90, timestamp: T0 }, { value: 150, stable: false, confidence: 5, timestamp: T0 }] } });
  assert.equal(got.pulses.length, 1);
  assert.equal(got.pulses[0].bpm, 71.5);
});
