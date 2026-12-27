// Live signals from the Presage SmartSpectra SDK, flattened into one sample
// shape the game understands. No frame or picture ever leaves this file.
import presage from '@smartspectra/node-sdk/renderer';
import messages from '@smartspectra/node-sdk/messages';
import { eyeOpenness } from '../core/face.js';
import { PORTRAIT_POINTS } from '../core/portrait.js';

const { SmartSpectraSDK, MetricType, SmartSpectraErrorCode, ValidationCode } = presage;
const { decodeMetrics } = messages;
const NAMES = [null, 'angry', 'contempt', 'disgust', 'fear', 'happy', 'neutral', 'sad', 'surprise'];
const ms = (us) => Number(us) / 1000;
const errorName = (code) => Object.keys(SmartSpectraErrorCode).find((k) => SmartSpectraErrorCode[k] === code) || String(code);

export class PresageSignals {
  constructor({ apiKey, onSample, onHint, onError, onPulse }) {
    Object.assign(this, { onSample, onHint, onError, onPulse });
    this.live = true;
    this.last = { eye: null, talking: false, points: null };
    this.offset = null;
    this.sdk = new SmartSpectraSDK({
      apiKey,
      enableTelemetry: false,
      requestedMetrics: [MetricType.EXPRESSIONS, MetricType.FACE_LANDMARKS, MetricType.TALKING,
        MetricType.BLINKING, MetricType.PULSE_RATE],
    });
    this.sdk.on('metrics', (buf) => this.read(decodeMetrics(buf)));
    this.sdk.on('validationStatus', (code, _t, hint) => onHint(code === ValidationCode.kOk ? '' : hint));
    this.sdk.on('error', (code, message, retryable) => onError(errorName(code), message, retryable));
  }
  async start() { await this.sdk.start(); }
  async stop() {
    try { await this.sdk.stop(); } finally { this.sdk.destroy(); }
  }

  read(m) {
    const face = m.face || {};
    // Landmarks, talking and expressions can arrive in separate messages, so
    // merge by the SDK's own capture timestamp, never by arrival time.
    const events = [];
    for (const l of face.landmarks || []) events.push([ms(l.timestamp), 'points', l]);
    for (const k of face.talking || []) events.push([ms(k.timestamp), 'talking', k]);
    for (const x of face.expression || []) events.push([ms(x.timestamp), 'expr', x]);
    events.sort((a, b) => a[0] - b[0]);
    for (const [t, kind, v] of events) {
      const s = { t };
      if (kind === 'points') {
        this.last.eye = v.stable ? eyeOpenness(v.value) : null;
        // Keep only the few outline points the line drawing needs.
        this.last.points = v.stable && v.value.length >= 468
          ? Object.fromEntries(PORTRAIT_POINTS.map((i) => [i, { x: v.value[i].x, y: v.value[i].y }])) : null;
        s.eye = this.last.eye;
      } else if (kind === 'talking') {
        this.last.talking = !!v.detected;
      } else if (v.stable && v.scores && v.scores.length) {
        s.expr = {};
        for (const { type, confidence } of v.scores) if (NAMES[type]) s.expr[NAMES[type]] = confidence;
      }
      s.talking = this.last.talking;
      s.points = this.last.points;
      this.onSample(s);
    }
    for (const p of (m.cardio && m.cardio.pulseRate) || []) {
      if (p.stable && p.value > 0) this.onPulse({ t: ms(p.timestamp), bpm: p.value, confidence: p.confidence });
    }
  }
}
