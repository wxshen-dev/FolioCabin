import { MathUtils, type PerspectiveCamera } from 'three';

export type View =
  | 'room'
  | 'computer'
  | 'cat'
  | 'person'
  | 'screen'
  | 'hills'
  | 'bird'
  | 'earth'
  | 'orrery'
  | 'feature'
  | 'vista';
export type Pose = {
  x: number;
  y: number;
  z: number;
  field: number;
  width: number;
  fov: number;
  yaw: number;
  tilt: number;
  zoom: number;
  desk: number;
  room: number;
  cat: number;
  portrait: number;
  screen: number;
  port?: number;
};
const pose = (
  x: number,
  y: number,
  z: number,
  field: number,
  width: number,
  fov: number,
  yaw: number,
  tilt: number,
  desk = 0,
  room = 0,
  cat = 0,
  portrait = 0,
  screen = 0,
): Pose => ({ x, y, z, field, width, fov, yaw, tilt, zoom: 1, desk, room, cat, portrait, screen });
export function detailPose([x, y, z]: number[], field: number, width: number, yaw = 0, tilt = 0) {
  return pose(x / 0.38, y / 0.38 + 0.09, z / 0.38, field / 0.38, width / 0.38, 59, yaw, tilt, 0, 0, 0, 1);
}
export const presets = {
  room: pose(0, 2.2, 0.315, 8.91, 11.98, 9.8, 0.476, 0.279, 0, 1),
  computer: pose(-0.015, 2.494, 0.04, 2.795, 3.08, 20, 0, 0.144, 1),
  person: pose(-0.11, 2.55, 0.34, 3.46, 2.72, 17, 0.235, 0.148),
  cat: pose(-3.024, 0.508, 2.515, 1.29, 2.12, 22, 0.286, 0.248, 0, 0, 1),
  hills: pose(-2.59, 3.65, -2.973, 2.47, 1.98, 53, 0, 0, 0, 0, 0, 1),
  bird: pose(-0.28, 3.881, -2.973, 2.265, 1.78, 56, 0, 0.008, 0, 0, 0, 1),
  // Approach over the cup-side shoulder. The far shoulder and braid obscure the mug.
  screen: pose(-0.255, 1.995, 0.977, 2.008, 2.76, 36, -2.374, 0.425, 0, 0, 0, 0, 1),
};
export function roomPresets(room: string, stickers: number): Partial<Record<View, Pose>> {
  const shared =
    stickers > 6
      ? { ...presets, computer: { ...presets.computer, field: 2.56, y: 2.45, width: 2.03 } }
      : presets;
  if (room !== 'orbital') return shared;
  const { person, computer, screen } = shared;
  return {
    person,
    computer,
    screen,
    room: pose(0, 2.283, 0.344, 8.62, 11.15, 9.8, 0.481, 0.234, 0, 1),
    cat: pose(2.646, 0.63, -0.76, 1.57, 1.85, 22, 0.074, 0.192, 0, 0, 1),
    earth: { ...pose(-3.1, 3.25, 0.321, 2.67, 4.39, 58, Math.PI / 2, 0, 0, 0, 0, 1), port: 1 },
    orrery: pose(0.642, 4.09, -1.943, 1.63, 1.67, 39, 0.051, 0.104, 0, 0, 0, 1),
  };
}
export function interpolate(a: Pose, b: Pose, t: number): Pose {
  const r = t * t * t * (10 + t * (-15 + 6 * t)),
    mix = (x: number, y: number) => MathUtils.lerp(x, y, r);
  const delta = b.yaw - a.yaw;
  // Climb over the seated figure before approaching the portrait on the back wall.
  // The same arc applies in reverse and vanishes at both endpoints.
  const rise = 4 * r * (1 - r) * Math.abs(b.portrait - a.portrait);
  return {
    x: mix(a.x, b.x),
    y: mix(a.y, b.y) + 0.68 * rise,
    z: mix(a.z, b.z),
    field: mix(a.field, b.field),
    width: mix(a.width, b.width),
    fov: mix(a.fov, b.fov),
    yaw: a.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * r,
    tilt: mix(a.tilt, b.tilt) + 0.255 * rise,
    zoom: mix(a.zoom, b.zoom),
    desk: mix(a.desk, b.desk),
    room: mix(a.room, b.room),
    cat: mix(a.cat, b.cat),
    portrait: mix(a.portrait, b.portrait),
    screen: mix(a.screen, b.screen),
    port: mix(a.port ?? 0, b.port ?? 0),
  };
}
export function applyCamera(c: PerspectiveCamera, p: Pose, aspect: number) {
  const margin = Math.min(1, Math.max(0, p.field - 7));
  const extra = Math.max(0, Math.sin(Math.abs(p.tilt)) - 0.275) * margin;
  // The shared wardrobe uses metres. Align the room's rug with y = 0.
  const scale = 0.38;
  const field = scale * Math.max(p.field + extra * 6, p.width / aspect) * p.zoom;
  // Rotating behind the typist arcs over the crown into a plan view of the keys.
  // Narrow the lens at high zoom instead of pushing the camera through the head.
  const overhead = p.screen * MathUtils.smoothstep(-Math.cos(p.yaw), 0.73, 0.985);
  const tilt = MathUtils.lerp(p.tilt, 1.46 + 0.068 * p.tilt, overhead);
  const dist = Math.max(p.screen * 0.92 + overhead * 0.55, field / (2 * Math.tan((p.fov * Math.PI) / 360))),
    r = dist * Math.cos(tilt);
  const x = p.x * scale * (1 - overhead),
    y = (p.y - 0.09) * scale,
    z = p.z * scale + overhead * 0.028;
  c.position.set(x + r * Math.sin(p.yaw), y + dist * Math.sin(tilt), z + r * Math.cos(p.yaw));
  c.lookAt(x, y, z);
  Object.assign(c.userData, { field, distance: dist });
  c.aspect = aspect;
  c.fov = p.screen ? MathUtils.radToDeg(2 * Math.atan(field / (2 * dist))) : p.fov;
  // Set the final near plane just inside the outer seal, beyond the
  // hologram and the seated figure, even on tall or zoomed-out views.
  const atGlass = MathUtils.smoothstep(p.port ?? 0, 0.72, 1);
  c.near = Math.max(0.04, dist - MathUtils.lerp(10 * scale, 0.085, atGlass));
  c.far = dist + 19 * scale;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  return dist;
}

// Limit the desk camera to angles that keep the navigation legible.
export function zoomCamera(target: Pose, view: View, amount: number) {
  target.zoom = MathUtils.clamp(
    target.zoom * amount,
    view === 'computer' ? 0.91 : 0.46,
    view === 'computer' ? 1.16 : view === 'earth' ? 1.12 : 1.65,
  );
}
export function turnCamera(target: Pose, view: View, dx: number, dy: number) {
  target.yaw -= dx * 0.007;
  target.tilt = MathUtils.clamp(target.tilt + 0.005 * dy, -0.35, 1.43);
  if (view === 'computer') {
    target.yaw = MathUtils.clamp(target.yaw, -0.22, 0.22);
    target.tilt = MathUtils.clamp(target.tilt, 0.09, 0.27);
  }
}
