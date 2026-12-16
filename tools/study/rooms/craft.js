import * as T from 'three';
import { paper, random } from '../paint.js';
import { finish, put, plane, group, pi } from '../model.js';
import { box as block, disk, mesh, sphere, arc } from '../orbital/forms.js';
export { T, pi, plane, group, disk, mesh, sphere, arc, random, paper, finish };
export { panel, loop } from '../orbital/forms.js';

export function beam(parent, m, a, b, width, depth = width, r = 0) {
  const v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    delta = u.clone().sub(v);
  const o = box(parent, m, ...v.lerp(u, 0.5).toArray(), width, delta.length(), depth, r);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  return o;
}
export function rod(p, m, a, b, r, end = r, n = 12) {
  const v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    delta = u.clone().sub(v);
  const o = disk(p, m, ...v.lerp(u, 0.5).toArray(), r, delta.length(), end, n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  return o;
}
export function bead(p, m, x, y, z, a, b = a, c = a) {
  const obj = mesh(p, m, x, y, z, new T.SphereGeometry(1, 10, 7));
  obj.scale.set(a, b, c);
  return obj;
}
export function print(p, x, y, z, w, h, texture) {
  const mat = finish('#fff', texture);
  return plane(p, x, y, z, w, h, mat);
}
export function rings(p, m, x, y, z, r, t) {
  return mesh(p, m, x, y, z, new T.TorusGeometry(r, t, 6, 40)).rotateX(pi / 2);
}
export function vessel(p, m, x, y, z, profile) {
  const geo = new T.LatheGeometry(
    profile.map(([a, b]) => new T.Vector2(a, b)),
    36,
  );
  return mesh(p, m, x, y, z, geo);
}
export { materials } from './surfaces.js';
import { mill } from './surfaces.js';
export function box(p, m, x, y, z, w, h, d, r = 0) {
  const o = block(p, m, x, y, z, w, h, d, r);
  if (m.userData?.timber) mill(o.geometry, x, y, z, w, h, d, m.userData.cedar);
  return o;
}
export function picture(p, m, x, y, z, w, h, art, trim = m.dark, border = 0.038) {
  const f = group(p, x, y, z);
  box(f, trim, 0, 0, 0, w, h, 0.042, 0.009);
  box(f, '#ffebd1', 0, 0, 0.024, w - 0.042, h - 0.042, 0.011);
  print(f, 0, 0, 0.031, w - 2 * border, h - 2 * border, art);
  for (const s of [-1, 1]) {
    box(f, trim, (s * (w - 0.023)) / 2, 0, 0.021, 0.023, h, 0.037, 0.004);
    box(f, trim, 0, (s * (h - 0.023)) / 2, 0.021, w - 0.02, 0.023, 0.037, 0.004);
  }
  return f;
}
export function lamp(p, m, x, y, z, k = 1) {
  const g = group(p, x, y, z);
  g.scale.setScalar(k);
  disk(g, m.steel, 0, 0.013, 0, 0.114, 0.026, 0.095);
  disk(g, m.brass, 0, 0.029, 0, 0.04, 0.014);
  const a = [-0.107, 0.293, 0],
    b = [0.108, 0.469, 0];
  for (const s of [-0.015, 0.015]) {
    rod(g, m.steel, [0, 0.029, s], [a[0], a[1], s], 0.009);
    rod(g, m.steel, [a[0], a[1], s], [b[0], b[1], s], 0.009);
  }
  for (const [ax, ay] of [a, b]) {
    rod(g, m.brass, [ax, ay, -0.032], [ax, ay, 0.032], 0.027);
    rod(g, m.rim, [ax, ay, 0.031], [ax, ay, 0.036], 0.012);
  }
  const cup = group(g, 0.152, 0.415, 0);
  cup.rotation.z = 0.721;
  cup.rotation.x = -0.739;
  disk(cup, m.steel, 0, 0.036, 0, 0.063, 0.084, 0.037);
  disk(cup, m.steel, 0, -0.036, 0, 0.111, 0.081, 0.061);
  disk(cup, m.warm, 0, -0.079, 0, 0.106, 0.008);
  rings(cup, m.brass, 0, -0.081, 0, 0.107, 0.006);
  sphere(cup, m.core, 0, -0.08, 0, 0.033, 0.025, 0.033);
}
export function plant(p, m, x, y, z, size = 1, clay = m.chalk) {
  const f = group(p, x, y, z);
  f.scale.setScalar(size);
  vessel(f, clay, 0, 0, 0, [
    [0.001, 0.002],
    [0.102, 0.002],
    [0.133, 0.212],
    [0.14, 0.219],
    [0.14, 0.236],
    [0.12, 0.237],
    [0.11, 0.188],
  ]);
  disk(f, '#503023', 0, 0.205, 0, 0.12, 0.012);
  const rnd = random(145);
  for (let k = 0; k < 3; k++) {
    const end = [(k - 1) * 0.124, 0.65 + 0.26 * (k === 1) + rnd() * 0.11, 0.072 * Math.sin(k * 4)];
    rod(f, '#725234', [0, 0.205, 0], end, 0.012, 0.005);
    for (let i = 1; i < 10; i++) {
      const t = 0.29 + 0.071 * i,
        a = i * 2.4 + k * 1.7,
        l = 0.115 + rnd() * 0.067;
      const branch = group(f, end[0] * t, 0.205 + (end[1] - 0.205) * t, end[2] * t);
      branch.rotation.y = a;
      rod(branch, '#60753e', [0, 0, 0], [l * 0.45, 0.045, 0], 0.004);
      const leaf = bead(
        branch,
        ['#274c36', '#416735', '#678449', '#375d43'][i % 4],
        l,
        0.052,
        0,
        l * 0.72,
        0.019,
        l * 0.372,
      );
      leaf.rotation.z = 0.26 - rnd() * 0.41 + 0.45 * t;
      leaf.rotation.x = rnd() - 0.45;
      rod(
        branch,
        '#98a05d',
        [l * 0.43, 0.066, 0],
        [1.36 * l, 0.073 + leaf.rotation.z * l * 0.36, 0],
        0.003,
        0.0006,
        5,
      );
    }
  }
  return f;
}
export function knobs(p, m, x, y, z, r = 0.015) {
  rod(p, m.brass, [x, y, z], [x, y, z + 0.019], r, 0.009);
  bead(p, m.brass, x, y, z + 0.025, r * 1.22, r * 1.22, r * 0.65);
}
export function glow(p, x, y, z, size) {
  const map = paper(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [n, v] of [
      [0, '#ffe4ac'],
      [0.28, '#ffac4366'],
      [0.66, '#ff792a18'],
      [1, '#ff791a00'],
    ])
      g.addColorStop(n, v);
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  const o = put(
    p,
    new T.Sprite(
      new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    ),
    x,
    y,
    z,
  );
  o.scale.setScalar(size);
  return o;
}
