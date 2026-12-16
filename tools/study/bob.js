import { MathUtils, Quaternion } from 'three';

// Read angular motion after the mixer and after the procedural greeting.
// The model stores two head-space offsets, pinning roots and softening bangs.
export function bobDynamics(scene, head) {
  // A hair donor can differ from the face wearing it.
  const layers = [];
  scene.traverse((node) => {
    if (
      node.name.startsWith('Hair_') &&
      node.morphTargetDictionary?.Sway !== undefined &&
      node.morphTargetDictionary?.Follow !== undefined
    )
      layers.push(node);
  });
  if (!layers.length) return null;
  const past = head.getWorldQuaternion(new Quaternion()),
    now = new Quaternion(),
    delta = new Quaternion();
  const sway = { x: 0, v: 0 },
    follow = { x: 0, v: 0 };
  function step(state, drive, dt) {
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      state.v += (drive - 288 * state.x - 20 * state.v) * h;
      state.x += state.v * h;
    }
    return Math.tanh(state.x);
  }
  return (dt, reset = false) => {
    if (dt <= 0) return;
    head.getWorldQuaternion(now);
    if (reset) {
      past.copy(now);
      sway.x = sway.v = follow.x = follow.v = 0;
    }
    delta.copy(past).invert().multiply(now);
    past.copy(now);
    const scale = (delta.w < 0 ? -2 : 2) / dt;
    const x = step(sway, MathUtils.clamp((0.84 * delta.y + 0.92 * delta.z) * scale, -2, 2) * 185, dt);
    const z = step(follow, MathUtils.clamp(delta.x * scale, -2, 2) * 175, dt);
    for (const node of layers) {
      const dict = node.morphTargetDictionary;
      node.morphTargetInfluences[dict.Sway] = x;
      node.morphTargetInfluences[dict.Follow] = z;
    }
  };
}

// The wardrobe and motion player can jump arbitrarily along the timeline.
// Reset at seeks and cuts so the jump does not whip the hair across the face.
export function clipHair(scene) {
  const run = bobDynamics(scene, scene.getObjectByName('HeadPivot'));
  if (!run) return () => {};
  let take, last;
  return (clip, time, playing) => {
    const dt = time - last;
    if (playing && clip === take && dt > 0 && dt < 0.18) run(dt);
    else if (clip !== take || dt !== 0) run(1 / 60, true);
    take = clip;
    last = time;
  };
}

// Timing follows the sitter even when a different haircut is worn.
const expressions = {
  '01': [2.21, 0.068, 0.115, 0.156, 0.055],
  '02': [2.15, 0.102, 0.148, 0.189, 0.117],
  '03': [2.19, 0.103, 0.157, 0.206, 0.052],
  '04': [2.26, 0.049, 0.109, 0.154, 0.049],
  '05': [2.23, 0.086, 0.126, 0.176, 0.101],
};
export function warmGreeting(t, weights, person) {
  const ease = MathUtils.smoothstep;
  // The eyes soften once at the end of the second wave. The smile settles
  // more slowly than the blink, before the gaze returns to the screen.
  const [start, hold, land, release, settle] = expressions[person] ?? [2.19, 0.1, 0.15, 0.21, 0.24];
  const end = start + land + hold;
  const close = ease(t, start, start + land) * (1 - ease(t, end, end + release));
  weights.Blink = Math.max(close, weights.Blink * (1 - ease(t, 2.66, 2.79)));
  // Maintain the original 06 timing. Other faces briefly relax after
  // the hand rises, then the cheek lift lingers as the eyes reopen.
  const relax = expressions[person] ? ease(t, 1.38, 1.99) * (1 - ease(t, 2.62, 3.48)) : ease(t, 0.5, 1.32);
  const cheeks = expressions[person]
    ? ease(t, start - 0.18, start + 0.04) * (1 - ease(t, end, end + release + 0.13))
    : close;
  weights.Smile = weights.Smile * (1 - settle * relax) + (expressions[person] ? 0.055 : 0.09) * cheeks;
  weights.LookSide *= 1 - close;
  weights.LookDown *= 1 - close;
  weights.LookSide -= 0.032 * ease(t, 1.19, 1.28) * (1 - ease(t, 1.65, 1.78));
}
