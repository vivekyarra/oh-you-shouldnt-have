// Pure face maths. No DOM, no SDK: everything here is unit-tested.
export const EMOTIONS = ['angry', 'contempt', 'disgust', 'fear', 'happy', 'neutral', 'sad', 'surprise'];
export const LEAKS = ['angry', 'contempt', 'disgust', 'fear', 'sad'];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Eye aspect ratio from the 478-point mesh. The SDK's blink flag only fires for
// short blinks, so eyes that are held shut have to be measured from landmarks.
const EYES = [
  { l: 33, r: 133, lids: [[160, 144], [159, 145], [158, 153]] },
  { l: 362, r: 263, lids: [[385, 380], [386, 374], [387, 373]] },
];
export function eyeOpenness(p) {
  if (!p || p.length < 400) return null;
  let sum = 0;
  for (const e of EYES) {
    const w = dist(p[e.l], p[e.r]);
    if (!w) return null;
    sum += e.lids.reduce((s, [a, b]) => s + dist(p[a], p[b]), 0) / 3 / w;
  }
  return sum / 2;
}

export function meanExpression(samples) {
  const list = samples.filter((s) => s.expr);
  if (!list.length) return null;
  const out = {};
  for (const e of EMOTIONS) out[e] = list.reduce((s, x) => s + (x.expr[e] || 0), 0) / list.length;
  return out;
}

export function median(v) {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Your face, not a universal threshold. We learn the line between your resting
// face and your own thank-you smile across all eight scores. A smile the model
// happens to call "contempt" still counts as your smile, because it lies on
// your line. Only what is left over after removing the smile can be a leak.
export const MIN_SMILE_DISTANCE = 25;
// Neutral is left out: it falls for every expression, so counting it would make
// a grimace look a little like a smile.
const ACTIVE = EMOTIONS.filter((e) => e !== 'neutral');
export function makeProfile(rest, smile, openEyes) {
  const axis = {};
  let len2 = 0;
  for (const e of ACTIVE) {
    axis[e] = smile[e] - rest[e];
    len2 += axis[e] ** 2;
  }
  return { rest, axis, len2, openEyes, usable: Math.sqrt(len2) >= MIN_SMILE_DISTANCE };
}

export function readFace(profile, expr) {
  let dot = 0;
  for (const e of ACTIVE) dot += ((expr[e] || 0) - profile.rest[e]) * profile.axis[e];
  const along = dot / (profile.len2 || 1);
  const delight = Math.max(0, Math.min(1, along));
  let leak = 0;
  let name = null;
  for (const e of LEAKS) {
    const extra = (expr[e] || 0) - profile.rest[e] - delight * profile.axis[e];
    if (extra > leak) { leak = extra; name = e; }
  }
  return { delight, leak: Math.min(100, leak), leakName: name };
}

export function eyesShut(profile, openness) {
  return openness != null && openness < profile.openEyes * 0.55;
}
export function eyesOpen(profile, openness) {
  return openness != null && openness > profile.openEyes * 0.75;
}
