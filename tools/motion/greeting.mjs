import { MathUtils } from 'three';
import { rot, X, Y, Z, v } from './skeleton.mjs';

export const greetingDuration = 3.85;
const ease = MathUtils.smoothstep;
const gate = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

// A seated greeting. Eyes lead the head; the hand waits for the viewer to
// come into focus. Both ends coincide with the shared typing rest pose.
export function greeting(t, camera) {
  const studio = camera.studio;
  const eyes = gate(t, 0.1, 0.48, 2.79, 3.23);
  const head = gate(t, 0.23, 0.94, 2.92, 3.66);
  const lift = gate(t, 0.64, 1.46, 2.53, 3.54);
  const swing = Math.sin(((t - 1.25) * Math.PI) / 0.335) * gate(t, 1.05, 1.46, 2.46, 2.85);
  const turn = MathUtils.clamp(camera.yaw, -0.7, 0.7);
  const pitch = MathUtils.clamp(camera.pitch, -0.38, 0.31);
  return {
    eyes,
    head,
    lift,
    swing,
    blink: gate(t, 0.14, 0.213, 0.232, 0.36) + gate(t, 2.82, 2.904, 2.939, 3.08),
    smile: gate(t, 0.42, 1.31, 2.6, 3.61),
    roll: gate(t, 0.52, 1.65, 2.12, 3.18) * (studio ? 0.032 : 0.086),
    yaw: turn * 0.94,
    pitch: pitch * 0.95 + 0.012 - (studio ? 0.013 : 0.028) * Math.sin(swing * 1.1),
    // The palm travels back from the laptop before rotating toward the lens.
    // Keep a relaxed elbow below the shoulder for the gathered sleeves.
    wrist: camera.gathered
      ? v(-285 + swing * 24, 936 + 6 * Math.sin(t * 8), 170 + 6 * swing)
      : v(-259 + swing * 22, 1017 + 6 * Math.sin(t * 8), 154 + 6 * swing),
    rotation: rot(Y, turn * 0.86)
      .multiply(rot(Z, -0.29 * swing - 0.05))
      .multiply(rot(X, -Math.PI + 0.046))
      .multiply(rot(Y, 1.47)),
  };
}
