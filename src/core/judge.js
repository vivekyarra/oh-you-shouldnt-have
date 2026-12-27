// Turns one reaction (samples after the reveal) into a verdict.
export const RULES = {
  onsetLevel: 0.5, onsetHoldMs: 120, lateMs: 2500,
  leakFromMs: 80, leakLevel: 18, leakHoldMs: 60,
  holdLevel: 0.4, talkMs: 250,
  lookBackGraceMs: 150, lookBackMs: 900, caughtLevel: 0.3,
  pulseJump: 6, minRateHz: 8, maxGapMs: 700,
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function firstSustained(samples, test, holdMs) {
  let start = null;
  for (const s of samples) {
    if (!test(s)) { start = null; continue; }
    if (start == null) start = s;
    if (s.t - start.t >= holdMs) return start;
  }
  return null;
}

export function coverage(samples, from, to) {
  const inside = samples.filter((s) => s.t >= from && s.t <= to && s.expr);
  let gap = 0;
  let last = from;
  for (const s of inside) { gap = Math.max(gap, s.t - last); last = s.t; }
  gap = Math.max(gap, to - last);
  const hz = to > from ? inside.length / ((to - from) / 1000) : 0;
  return { hz, gap, ok: hz >= RULES.minRateHz && gap <= RULES.maxGapMs };
}

export function talkedFor(samples) {
  let ms = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].talking && samples[i - 1].talking) ms += Math.min(200, samples[i].t - samples[i - 1].t);
  }
  return ms;
}

// marks: { reveal, turn, lookBack, end } in the samples' own clock.
export function judge({ samples, marks, mode, preSmiled = false, pulse = null }) {
  const from = marks.reveal;
  const all = samples.filter((s) => s.t >= from && s.t <= marks.end);
  const cover = coverage(samples, from, marks.end);
  const base = { mode, marks, coverage: cover, preSmiled, pulse: null };
  if (!cover.ok) return { ...base, judged: false, score: null, believed: null, notes: ['unseen'] };

  const faces = all.filter((s) => s.expr);
  const onset = firstSustained(faces, (s) => s.delight >= RULES.onsetLevel, RULES.onsetHoldMs);
  const leakStart = firstSustained(
    faces.filter((s) => s.t - from >= RULES.leakFromMs), (s) => s.leak >= RULES.leakLevel, RULES.leakHoldMs);
  // The leak we show is the peak of the first one, not the largest later wobble.
  let leak = null;
  if (leakStart) {
    let best = leakStart;
    for (const s of faces) {
      if (s.t < leakStart.t) continue;
      if (s.leak < RULES.leakLevel) break;
      if (s.leak > best.leak) best = s;
    }
    leak = { at: best.t - from, amount: best.leak, name: best.leakName, sample: best };
  }
  const peak = faces.reduce((a, b) => (b.delight > a.delight ? b : a), faces[0]);
  const onsetMs = onset ? onset.t - from : null;

  if (mode === 'hide') {
    const score = Math.round(100 * (1 - clamp01((peak.delight - 0.2) / 0.5)));
    return { ...base, judged: true, score, believed: score >= 60, onsetMs, leak: null,
      peak: { at: peak.t - from, amount: peak.delight, sample: peak },
      notes: score >= 60 ? ['blank'] : ['grinned'] };
  }

  const notes = [];
  const held = onset ? faces.filter((s) => s.t >= onset.t && s.t <= marks.turn) : [];
  const hold = held.length ? held.filter((s) => s.delight >= RULES.holdLevel).length / held.length : 0;
  const talkMs = talkedFor(all.filter((s) => s.t <= marks.turn));
  const back = faces.filter((s) => s.t >= marks.lookBack + RULES.lookBackGraceMs
    && s.t <= marks.lookBack + RULES.lookBackMs);
  const backLevel = back.length ? back.reduce((a, s) => a + s.delight, 0) / back.length : 0;
  const caught = backLevel < RULES.caughtLevel;

  let score = 0;
  score += onset ? 25 * (1 - clamp01((onsetMs - 700) / (RULES.lateMs - 700))) : 0;
  score += leak ? 25 * (1 - clamp01((leak.amount - RULES.leakLevel) / 45)) * 0.6 : 25;
  score += 20 * hold;
  score += talkMs >= RULES.talkMs ? 10 : 0;
  score += caught ? 0 : 20;
  if (!onset) notes.push('flat'); else if (onsetMs > 1600) notes.push('late');
  if (leak) notes.push('leak');
  if (talkMs < RULES.talkMs) notes.push('silent');
  if (caught) notes.push('caught');
  if (preSmiled) { score -= 10; notes.push('presmile'); }

  let pulseNote = null;
  if (pulse && pulse.rest != null && pulse.now != null) {
    pulseNote = { ...pulse, jump: pulse.now - pulse.rest };
    if (pulseNote.jump >= RULES.pulseJump) { score -= 10; notes.push('pulse'); }
  }
  // Without a smile nobody is fooled, however tidy the rest was.
  if (!onset) score = Math.min(score, 35);
  // Being seen without the smile undoes everything before it.
  if (caught) score = Math.min(score, 50);
  score = Math.round(Math.max(0, Math.min(100, score)));
  if (!notes.length) notes.push('perfect');
  return { ...base, judged: true, score, believed: score >= 60, onsetMs, leak, hold, talkMs,
    caught, backLevel, pulse: pulseNote,
    peak: { at: peak.t - from, amount: peak.delight, sample: peak }, notes };
}
