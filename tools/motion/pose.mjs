import { greeting } from './greeting.mjs';
import { MathUtils } from 'three';
import { ankleDrop, desk, hip, kneeAdvance, thighAngle } from './seating.mjs';
import { braidElevation, v, q, rot, X, Y, Z, side, fingers } from './skeleton.mjs';

export const fps = 30,
  durations = { Seated: 2, Idle: 6, Typing: 5, Drink: 7 };
export const keysTop = desk + 23;
export const cup = { home: v(-229, desk + 57, 278), rim: v(0, 57, -53), grip: v(-121, 0, -80.65) };
export const lip = v(0, 1099.5, 120);
export const taps = [
  'IndexR',
  'MiddleL',
  'IndexL',
  'MiddleR',
  'RingR',
  'IndexL',
  'IndexR',
  'MiddleL',
  'RingL',
  'MiddleR',
  'IndexR',
  'IndexL',
  'MiddleR',
  'IndexL',
  'IndexR',
  'MiddleL',
  'IndexL',
];
export const tapTime = (i) => (13 + i * 7 + (i % 3 === 2 ? 1 : 0)) / fps;
const smooth = (t, a, b) => MathUtils.smoothstep(t, a, b);
const gate = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d));
const wave = (t, a, b, c) => gate(t, a, b, b, c);
const mix = (a, b, t) => a.clone().lerp(b, t);
const between = (a, b) => q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
const local = (obj, p) => p.clone().applyQuaternion(obj.r).add(obj.p);
const axis = (a, b, c) => rot(Y, b).multiply(rot(X, a)).multiply(rot(Z, c));
// Both eyes follow one ray in head space. Independent per-eye tracking
// exaggerates convergence on the large doll eyes. Units can be mm or m.
export function gazeAt(eyes, orientation, target) {
  const d = target.clone().sub(eyes).applyQuaternion(orientation.clone().invert());
  return {
    LookSide: MathUtils.clamp(-Math.atan2(d.x, d.z) / 0.24, -1, 1),
    LookDown: MathUtils.clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)) / 0.44, -0.12, 1),
  };
}

// Offset the wrists to keep the fingertips over the home row as the palms turn in.
export const home = (s) => v(s * 131, desk + 64, 247);
const spread = { Thumb: 0.47, Index: 0.26, Middle: 0.19, Ring: 0.15, Little: 0.09 };

// Shared chart in millimetres. Global rotations are solved in the same rest
// axes; export converts to relative glTF rotations and metres just once.
export function pose(bones, clip, t, vessel = cup, braid = false, camera = null) {
  const out = new Map(),
    m = { Blink: 0, LookSide: 0, LookDown: 0, Sip: 0 },
    hits = {};
  const typing = clip === 'Typing',
    drink = clip === 'Drink',
    idle = clip === 'Idle';
  const hello = camera ? greeting(t, camera) : null;
  const lift = hello?.lift ?? 0,
    attention = hello?.head ?? 0;
  const fade = clip === 'Seated' ? 0 : gate(t, 0, 0.44, durations[clip] - 0.5, durations[clip]);
  const breath = fade * Math.sin(t * 2.28),
    look = idle ? wave(t, 0.28, 2.3, 5.38) : 0;
  const reach = drink ? gate(t, 0.25, 1.52, 5.33, 6.65) : 0;
  const hold = drink ? gate(t, 1.48, 1.88, 5.05, 5.46) : 0;
  const up = drink ? gate(t, 1.91, 3.32, 3.86, 5.02) : 0;
  const tilt = drink ? gate(t, 3.07, 3.64, 3.72, 4.16) : 0;
  const glance = drink ? gate(t, 0, 0.64, 1.48, 2.51) + gate(t, 4.36, 4.99, 5.5, 6.8) : 0;
  const tiltDown = typing ? wave(t, 1.22, 2.1, 2.95) : 0;
  for (const center of idle ? [1.04, 4.11] : typing ? [1.4, 3.9] : drink ? [0.33, 5.54] : []) {
    m.Blink = Math.max(m.Blink, gate(t, center - 0.105, center - 0.014, center + 0.03, center + 0.174));
  }
  m.Blink = Math.max(m.Blink, drink ? gate(t, 3.19, 3.34, 3.89, 4.09) : 0);
  m.Sip = drink ? gate(t, 2.7, 3.16, 3.99, 4.31) : 0;
  m.LookSide = (0.91 * glance + 0.68 * look + 0.17 * Math.sin(t * 3) * fade) * (1 - m.Blink);
  // Let the eyes lead the head, then let the smile settle after the turn.
  const greet = idle ? gate(t, 0.45, 1.5, 3.48, 5.23) : 0;
  const relaxed = 1 - Math.min(1, glance + up);
  m.Smile = (0.18 + 0.67 * greet + 0.09 * breath) * (1 - m.Sip);
  m.LookDown = (0.62 + 0.34 * Math.max(tiltDown, glance) - 0.49 * greet) * (1 - m.Blink);
  if (idle) m.LookSide = 0.49 * wave(t, 0.1, 1.15, 4.85) * (1 - m.Blink);
  if (hello) {
    m.Blink = hello.blink;
    m.LookDown = (m.LookDown * (1 - hello.eyes) - 0.07 * attention) * (1 - m.Blink);
    m.LookSide = -Math.sin(hello.yaw) * (0.7 * hello.eyes - 0.54 * attention) * (1 - m.Blink);
    // Blender standing portraits use Smile 0.595. Leave a little room
    // for each character's settling motion and cheek lift.
    m.Smile += (camera.studio ? 0.45 : 0.82) * hello.smile;
  }
  if (typing)
    for (const [i, f] of taps.entries()) {
      const c = tapTime(i);
      hits[f] = Math.max(hits[f] || 0, wave(t, c - 0.105, c, c + 0.14));
    }
  const rest = (name) => bones.get(name).point;
  function put(name, r = q(), position) {
    const { parent, point } = bones.get(name),
      a = out.get(parent);
    const p = position ?? local(a, point.clone().sub(rest(parent)));
    const l = a ? a.r.clone().invert().multiply(r).normalize() : r;
    out.set(name, { p, r, l });
  }
  put('Pelvis', q(), v(0, hip, 0));
  const lean = 0.066 + 0.01 * breath + 0.052 * up + 0.015 * glance - 0.082 * attention;
  put('Spine', rot(X, lean * 0.57));
  put('Chest', axis(lean, -0.048 * glance - 0.049 * up + 0.057 * attention, -0.021 * lift));
  let yaw =
    0.105 - 0.076 * relaxed - 0.54 * glance - 0.415 * up - 0.41 * look + 0.026 * fade * Math.sin(t * 1.7);
  let pitch =
    0.218 -
    0.135 * relaxed -
    0.065 * greet +
    0.105 * glance +
    0.057 * tiltDown -
    0.16 * up -
    0.13 * tilt -
    0.078 * look +
    0.013 * breath;
  const reading = relaxed * (1 - look);
  yaw += 0.087 * reading;
  pitch += 0.181 * reading;
  if (hello) {
    yaw = MathUtils.lerp(yaw, hello.yaw, attention);
    pitch = MathUtils.lerp(pitch, hello.pitch, attention) + 0.028 * wave(t, 0.13, 0.24, 0.45);
  }
  put('Neck', axis(pitch * 0.42, yaw * 0.37, 0));
  put(
    'HeadPivot',
    axis(pitch, yaw, 0.034 * relaxed - 0.052 * look + 0.02 * breath + 0.031 * up - (hello?.roll ?? 0)),
  );
  if (reading > 0) {
    const head = out.get('HeadPivot');
    const eyes = local(head, v(0, (braid ? 1176 + braidElevation : 1186) - rest('HeadPivot').y, 120));
    // Target the active band of text on the wardrobe monitor. The laptop
    // replaces this target with its moving line of code at runtime.
    const target = v(69 + 19 * fade * Math.sin(t * 3), desk + 201 - 28 * tiltDown, 524);
    const aim = gazeAt(eyes, head.r, target);
    const weight = reading * (1 - (hello?.eyes ?? 0));
    for (const key of ['LookDown', 'LookSide'])
      m[key] = MathUtils.lerp(m[key], aim[key] * (1 - m.Blink), weight);
  }
  const mouth = local(
    out.get('HeadPivot'),
    lip
      .clone()
      .sub(rest('HeadPivot'))
      .add(v(0, -m.Sip, 3 * m.Sip)),
  );
  // Compensate the remaining mouth height difference at the shared
  // rim target, keeping the cup and the other wardrobe items interchangeable.
  if (braid && up) {
    const pivot = out.get('HeadPivot');
    pivot.p.add(v(0, -braidElevation * up, 0).applyQuaternion(pivot.r));
  }
  // The near rim is the pivot through the sip. Approach and retract on a
  // curved path so the bowl clears the table, chin and computer.
  const mugR = axis(-0.06 * up - 0.39 * tilt, (vessel.yaw ?? 0) * (1 - up) - 0.23 * up, 0);
  const sip = mouth
    .clone()
    .add(v(0, -0.8, 0.95))
    .sub(vessel.rim.clone().applyQuaternion(mugR));
  const mugP = mix(vessel.home, sip, up).add(v(-29, 41, 45).multiplyScalar(Math.sin(Math.PI * up)));
  const mug = { p: mugP, r: mugR };
  for (const s of [-1, 1]) {
    const k = side(s),
      right = s < 0,
      a = right ? reach : 0,
      g = right ? hold : 0;
    put('Thigh' + k, rot(X, thighAngle));
    const thigh = out.get('Thigh' + k);
    const knee = local(
      thigh,
      rest('Shin' + k)
        .clone()
        .sub(rest('Thigh' + k)),
    );
    knee.z += kneeAdvance;
    put('Shin' + k, q(), knee);
    const ankle = knee
      .clone()
      .add(rest('Foot' + k))
      .sub(rest('Shin' + k));
    ankle.y -= ankleDrop;
    put('Foot' + k, q(), ankle);
    put('Toe' + k);
    const shoulderR = out.get('Chest').r.clone();
    if (right && lift) shoulderR.multiply(rot(Z, -0.097 * lift));
    put('Clavicle' + k, shoulderR);
    const palm = home(s);
    const busy = typing ? fade : 0;
    palm.add(
      v(
        2.7 * busy * Math.sin(7 * t + s),
        0.7 * breath + 1.25 * busy + 0.35 * busy * Math.sin(10 * t + s),
        1.2 * busy * Math.sin(5 * t + s),
      ),
    );
    const grip = local(mug, vessel.grip),
      swing = Math.sin(Math.PI * a);
    const wrist = mix(palm, grip, a).add(
      v(
        -89 * swing * smooth(a, 0, 0.3) - 18 * wave(a, 0.65, 0.92, 1),
        132 * gate(a, 0, 0.15, 0.56, 0.9) + 9 * smooth(a, 0.8, 0.93) * (1 - g),
        -88 * swing,
      ),
    );
    const gripR = mug.r.clone().multiply(rot(X, -Math.PI / 2));
    const palmR = rot(Z, (s * Math.PI) / 2).multiply(rot(X, -Math.PI / 2));
    // Pitch down towards the keys, then turn each hand in along its forearm.
    palmR.premultiply(rot(X, 0.109));
    palmR.premultiply(rot(Y, -s * 0.13));
    const wristR = palmR.slerp(gripR, a).multiply(rot(Y, s * 0.14));
    if (right && lift) {
      const arc = Math.sin(Math.PI * lift);
      wrist.lerp(hello.wrist, lift).add(v(-35 * arc, 23 * arc, -16 * arc));
      wristR.slerp(hello.rotation, smooth(lift, 0.06, 0.93));
    }
    const arm = 'Arm' + k,
      fore = 'Forearm' + k,
      hand = 'Wrist' + k;
    const clav = out.get('Clavicle' + k);
    const shoulder = local(
      clav,
      rest(arm)
        .clone()
        .sub(rest('Clavicle' + k)),
    );
    const ab = rest(fore).clone().sub(rest(arm)),
      bc = rest(hand).clone().sub(rest(fore));
    const l = ab.length(),
      r = bc.length(),
      delta = wrist.clone().sub(shoulder),
      d = delta.length();
    if (d > l + r || d < Math.abs(l - r)) throw Error('Unreachable wrist ' + [clip, t, k, d]);
    const n = delta.normalize(),
      along = (l * l + d * d - r * r) / (2 * d);
    const pole = v(s * (0.65 + 0.28 * g), -1, -0.6);
    if (right && lift) pole.lerp(v(-0.31, -1, -0.16), lift);
    pole.addScaledVector(n, -pole.dot(n)).normalize();
    const elbow = shoulder
      .clone()
      .addScaledVector(n, along)
      .addScaledVector(pole, Math.sqrt(l * l - along * along));
    const upper = between(ab, elbow.clone().sub(shoulder));
    const lower = between(bc.clone().applyQuaternion(upper), wrist.clone().sub(elbow)).multiply(upper);
    put(arm, upper);
    put(fore, lower);
    put('Elbow' + k, upper.clone().slerp(lower, 0.5));
    put('Cuff' + k, lower.clone().slerp(wristR, 0.32));
    put(hand, wristR);
    // Release the typing spread as the right hand reaches for the cup or waves.
    const atKeys = right ? (1 - reach) * (1 - lift) : 1;
    for (const f of Object.keys(fingers)) {
      const tap = hits[f + k] || 0;
      const curl =
        f === 'Thumb'
          ? [-0.04, 0.035, 0.01]
          : [f === 'Index' ? 0.225 : f === 'Middle' ? 0.122 : 0.055, 0.19, 0.15];
      const grab =
        f === 'Thumb'
          ? [0.02, 0.06, 0.02]
          : [f === 'Little' ? -0.073 : f === 'Ring' ? 0.21 : f === 'Middle' ? 0.43 : 0.36, 0.52, 0.18];
      const relax = f === 'Thumb' ? [-0.15, 0.04, 0.05] : [-0.055, 0.02, 0];
      const turn = spread[f] * atKeys + (f === 'Thumb' ? 0.218 * g : 0);
      let fingerR = wristR
        .clone()
        .multiply(rot(Y, -s * 0.14))
        .multiply(rot(X, -turn))
        .multiply(rot(Y, s * 0.14));
      for (let i = 0; i < 3; i++) {
        let angle = relax[i] * (1 - g) + grab[i] * g + curl[i] * tap;
        if (right && lift) {
          angle = MathUtils.lerp(angle, f === 'Thumb' ? -0.045 : 0.003 + Math.sin(t * 8 + i) * 0.01, lift);
          if (i === 0)
            fingerR.multiply(
              rot(X, { Index: -0.126, Middle: -0.048, Ring: 0.055, Little: 0.163, Thumb: -0.26 }[f] * lift),
            );
        }
        const bend = rot(Z, -s * angle);
        // Conjugate in the palm axes (the mesh includes a 0.14 rad rest turn).
        fingerR = fingerR
          .clone()
          .multiply(rot(Y, -s * 0.14))
          .multiply(bend)
          .multiply(rot(Y, s * 0.14));
        put(f + i + k, fingerR);
      }
    }
  }
  // The free surface stays horizontal while the bowl tilts around its rim.
  const level = 0.06 * up + 0.39 * tilt;
  const tea = {
    r: rot(X, level),
    p: v(0, 31, -4.25 * Math.tan(level)),
    scale: [1, 1, 1 / Math.cos(level)],
  };
  return { joints: out, mug, tea, mouth, m, hits };
}
