import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sewShoulders } from './shoulder.mjs';

// Draw in front-elevation millimetres, with Y increasing down the design sheet.
// Convert to a right-handed, metre-scale Y-up mesh exactly once at collection.
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const { sin, cos, abs, exp, pow, sqrt, PI } = Math;
export const turn = PI * 2,
  sat = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const soft = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
export const bell = (x, r) => exp(-(x * x) / (r * r));
export const col = (hex) => new T.Color(hex);
const finishes = {
  skin: [0.66, 0],
  hair: [0.49, 0],
  eye: [0.38, 0],
  fabric: [0.89, 0],
  leather: [0.58, 0],
  satin: [0.43, 0],
  metal: [0.35, 0.62],
  glint: [0.3, 0],
};
const bins = new Map();
let active;
export function part(id) {
  if (!bins.has(id)) bins.set(id, new Map());
  active = bins.get(id);
}
export function collect() {
  const root = new T.Group();
  root.name = 'FC01';
  const materials = new Map();
  for (const [key, sets] of bins) {
    const node = new T.Group();
    node.name = key;
    root.add(node);
    for (const [kind, geometries] of sets) {
      const [roughness, metalness] = finishes[kind];
      if (!materials.has(kind))
        materials.set(
          kind,
          new T.MeshStandardMaterial({
            name: kind,
            roughness,
            metalness,
            vertexColors: true,
            emissive: kind === 'glint' ? 0xc8bc9e : 0x000000,
          }),
        );
      const pieces = key === 'Top' && kind === 'fabric' ? sewShoulders(geometries) : geometries;
      const mesh = new T.Mesh(mergeGeometries(pieces), materials.get(kind));
      mesh.name = key + '_' + kind;
      node.add(mesh);
    }
  }
  bins.clear();
  return root;
}

// Uniform cubic interpolation operates on profiles as well as 3D paths.
export function interp(rows, t) {
  const f = sat(t) * (rows.length - 1),
    i = Math.min(Math.floor(f), rows.length - 2),
    s = f - i;
  const a = rows[Math.max(0, i - 1)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[Math.min(rows.length - 1, i + 2)];
  return b.map(
    (v, j) =>
      v +
      0.5 * s * (c[j] - a[j] + s * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + s * (3 * (v - c[j]) + d[j] - a[j]))),
  );
}

export function grid(cols, rows, position, paint, finish = 'fabric', wrap = false, reverse = false) {
  const p = [],
    cl = [],
    idx = [],
    n = wrap ? cols : cols + 1;
  const color = typeof paint === 'string' ? col(paint) : null;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < n; i++) {
      const u = i / cols,
        v = j / rows;
      const a = position(u, v);
      p.push(a.x * 0.001, (1492 - a.y) * 0.001, a.z * 0.001);
      const c = color ?? paint(u, v, a);
      cl.push(c.r, c.g, c.b);
      if (j === rows || i === cols) continue;
      const k = j * n + i,
        l = j * n + ((i + 1) % n);
      if (reverse) idx.push(k, l, k + n, l, l + n, k + n);
      else idx.push(k, k + n, l, l, k + n, l + n);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (!active.has(finish)) active.set(finish, []);
  active.get(finish).push(geo);
  return geo;
}
export function egg(center, radii, paint, finish = 'skin', nx = 22, ny = 14, tilt = 0) {
  const [x, y, z] = center,
    [rx, ry, rz] = radii;
  return grid(
    nx,
    ny,
    (u, v) => {
      const a = u * turn,
        b = 0.001 + (PI - 0.002) * v;
      const dx = rx * sin(b) * sin(a),
        dy = -ry * cos(b);
      return V(
        x + dx * cos(tilt) - dy * sin(tilt),
        y + dx * sin(tilt) + dy * cos(tilt),
        z + rz * sin(b) * cos(a),
      );
    },
    paint,
    finish,
    true,
  );
}
// Rows: y, half width, half depth, optional centre x, centre z.
export function loft(rows, paint, finish = 'fabric', nx = 44, ny = 36, sculpt = (p) => p) {
  const profiles = Array.from({ length: ny + 1 }, (_, i) => interp(rows, i / ny));
  return grid(
    nx,
    ny,
    (u, v) => {
      const [y, rx, rz, x = 0, z = 0] = profiles[Math.round(ny * v)];
      const a = u * turn;
      return sculpt(V(x + rx * sin(a), y, z + rz * cos(a)), a, v, rx, rz);
    },
    paint,
    finish,
    true,
  );
}
export function sweep(path, width, paint, finish = 'fabric', opts = {}) {
  const { n = 10, steps = Math.max(9, path.length * 3), guide = () => V(0, 0, 1), relief = () => 1 } = opts;
  const spline = new T.CatmullRomCurve3(
    path.map((a) => V(...a)),
    false,
    'catmullrom',
    0.48,
  );
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      o = spline.getPoint(t),
      tangent = spline.getTangent(t);
    const across = tangent.clone().cross(guide(o, t));
    if (across.lengthSq() < 0.00001) across.copy(tangent).cross(V(0, 1, 0));
    across.normalize();
    if (i > 0 && across.dot(frames[i - 1].across) < 0) across.negate();
    const normal = across.clone().cross(tangent).normalize();
    const r = typeof width === 'function' ? width(t) : width;
    const [w, h] = Array.isArray(r) ? r : [r, r];
    frames.push({ o, across, normal, w, h });
  }
  function point(angle, t) {
    const { o, across, normal, w, h } = frames[Math.round(t * steps)];
    const k = relief(angle, t);
    return o
      .clone()
      .addScaledVector(across, w * sin(angle) * k)
      .addScaledVector(normal, h * cos(angle) * k);
  }
  grid(n, steps, (u, t) => point(turn * u, t), paint, finish, true);
  return point;
}
export function taper(t, p = 0.55) {
  return Math.max(0.012, sin(PI * t)) ** p;
}
export const sides = [-1, 1];
export function seam(path, r, color, kind = 'fabric', options = {}) {
  sweep(path, (t) => r * Math.min(1, 0.08 + 15 * Math.min(t, 1 - t)), color, kind, { n: 7, ...options });
}
