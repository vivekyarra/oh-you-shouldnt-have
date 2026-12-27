// The reveal gate: shut your eyes, keep them shut, open them. The moment they
// open is the moment you saw the present, so it is time zero for the reaction.
import { eyesOpen, eyesShut } from './face.js';

export class RevealGate {
  constructor(profile, holdMs = 1800) {
    this.profile = profile;
    this.holdMs = holdMs;
    this.shutAt = null;
    this.ready = false;
    this.revealedAt = null;
    this.smiledEarly = 0;
    this.shutSamples = 0;
  }
  push(s) {
    if (this.revealedAt != null || s.eye == null) return null;
    if (eyesShut(this.profile, s.eye)) {
      if (this.shutAt == null) { this.shutAt = s.t; return 'shut'; }
      this.shutSamples++;
      if (s.delight > 0.5) this.smiledEarly++;
      if (!this.ready && s.t - this.shutAt >= this.holdMs) { this.ready = true; return 'ready'; }
    } else if (eyesOpen(this.profile, s.eye) && this.shutAt != null) {
      if (this.ready) { this.revealedAt = s.t; return 'reveal'; }
      this.shutAt = null;
      this.shutSamples = 0;
      this.smiledEarly = 0;
      return 'peeked';
    }
    return null;
  }
  get preSmiled() { return this.shutSamples > 8 && this.smiledEarly / this.shutSamples > 0.5; }
}
