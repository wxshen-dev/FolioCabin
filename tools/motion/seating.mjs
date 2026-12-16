import { MathUtils, Vector3 } from 'three';

// Millimetres. The seated profile is shared by both characters and all clips.
// Keep the accepted standing bind and the reach from the pelvis to the keys.
export const bindHip = 557,
  bindKnee = 319,
  seat = 346.44,
  seatFront = 104.48,
  hip = seat + 104.46,
  desk = hip + 151,
  thighAngle = MathUtils.degToRad(-82),
  kneeAdvance = 33;

const c = Math.cos(thighAngle),
  s = Math.sin(thighAngle),
  knee = hip + (bindKnee - bindHip) * c,
  forward = (bindKnee - bindHip) * s;
export const ankleDrop = knee - bindKnee;

// Author the cloth correction in the seated side view, then invert the
// weighted thigh rotation. glTF applies morphs *before* skinning.
export function seatedCloth(p, pairs) {
  const weight = (prefix) => pairs.find(([name]) => name.startsWith(prefix))?.[1] ?? 0;
  const thigh = weight('Thigh'),
    shin = weight('Shin'),
    a = 1 - thigh + thigh * c,
    b = thigh * s;
  const y = hip + a * (p.y - bindHip) - b * p.z + shin * (knee - hip + bindHip - bindKnee);
  const z = b * (p.y - bindHip) + a * p.z + shin * forward;
  const smooth = MathUtils.smoothstep;

  // Spread the load over the cushion. Leave the waistband and the front of
  // the knee free, and extend the calf above the ribbing, not the shoe.
  const back = 1 - smooth(z, 50, 169);
  const settle = (18 + 39 * (1 - smooth(z, -55, 56))) * back * (1 - smooth(y - seat, 18, 156));
  const calf = 1 - smooth(p.y, 204, 330);
  // The high tongue needs clearance at the front of either trouser cuff.
  const hem = 18 * (1 - smooth(p.z, -15, 16));
  const dy = (back > 0.03 ? Math.max(seat - y, -settle) : 0) - calf * (ankleDrop + hem);
  const band = (lo, start, end, hi) => smooth(p.y, lo, start) * (1 - smooth(p.y, end, hi));
  const kneecap = 11 * band(229, 311, 352, 437) * smooth(z, 240, 300);
  const crease = (14 * band(205, 250, 250, 282) - 15 * band(260, 302, 328, 390)) * (1 - smooth(z, 200, 250));
  const dz =
    kneecap +
    crease +
    kneeAdvance * (1 - smooth(p.y, 348, 510) - shin) -
    15 * back * (1 - smooth(y - seat, 75, 155));
  return new Vector3(0, a * dy + b * dz, a * dz - b * dy).divideScalar(a * a + b * b);
}
