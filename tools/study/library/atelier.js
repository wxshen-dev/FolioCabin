// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, V, group, box, mesh, mat, lathe, rod, tube, cylinder, ball, contact, batch } from './forms.js';
export { T, V, mat, group, lathe, tube, mesh, contact, batch };
export const tau = 2 * Math.PI;
export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const surface = (c) => (typeof c === 'string' ? mat(c, { roughness: 0.74 }) : c);
export const brass = mat('#c79454', { roughness: 0.36, metalness: 0.63 });

export const B = (o, c, x, y, z, w, h, d, r = 0) => box(o, 'Cabinetry', x, y, z, w, h, d, surface(c), r);
export const C = (o, c, x, y, z, r, h, r2 = r, n = 36) =>
  cylinder(o, 'Column', x, y, z, r, r2, h, surface(c), n);
export const R = (p, c, a, b, r, t = r, n = 12) => rod(p, 'Joinery', a, b, r, t, surface(c), n);
const round = new T.SphereGeometry(1, 15, 11);
export function S(o, c, x, y, z, a, b = a, d = a) {
  const obj = mesh(o, 'Detail', round, surface(c), x, y, z);
  obj.scale.set(a, b, d);
  return obj;
}
export function G(o, name, x = 0, y = 0, z = 0, yaw = 0) {
  const g = group(o, name);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  return g;
}
export function ring(p, c, x, y, z, r, t, flat = false, n = 64) {
  const o = mesh(p, 'Rim', new T.TorusGeometry(r, t, 9, n), surface(c), x, y, z);
  if (flat) o.rotation.x = -Math.PI / 2;
  return o;
}
export function face(p, c, x, y, z, r, th = 0.04, n = 56) {
  const o = C(p, c, x, y, z, r, th, r, n);
  o.rotation.x = Math.PI / 2;
  return o;
}
export function tex(w, h, draw) {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  draw(sheet.getContext('2d'), w, h);
  const tx = new T.CanvasTexture(sheet);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
export function ink(m) {
  return new T.MeshBasicMaterial({ map: m, toneMapped: false });
}
export function plate(p, m, x, y, z, w, h, flat = false) {
  const o = mesh(p, 'Artwork', new T.PlaneGeometry(w, h), m, x, y, z);
  o.castShadow = false;
  if (flat) o.rotation.x = -Math.PI / 2;
  return o;
}
export function ext(p, c, shape, x, y, z, d, b = 0.012) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 24,
    bevelSegments: 2,
  });
  return mesh(p, 'Carved panel', geo, surface(c), x, y, z);
}
export function arch(p, c, x, y, z, w, ht, t, depth) {
  const r = w * 0.5,
    q = new T.Shape();
  q.moveTo(-r, 0);
  q.lineTo(-r, ht);
  q.absarc(0, ht, r, Math.PI, 0, true);
  q.lineTo(r, 0);
  q.lineTo(r + t, 0);
  q.lineTo(r + t, ht);
  q.absarc(0, ht, r + t, 0, Math.PI, false);
  q.lineTo(-r - t, 0);
  q.closePath();
  return ext(p, c, q, x, y, z, depth, 0.012);
}
export function ground(p, color, trim, w = 6.2, d = 5.34) {
  B(p, color, 0, -0.063, 0, w, 0.276, d, 0.055);
  B(p, trim, 0, -0.198, 0, w - 0.1, 0.066, d - 0.1, 0.022);
  B(p, color, 0, -0.236, 0, w - 0.23, 0.073, d - 0.23, 0.026);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) C(p, trim, i * (w / 2 - 0.36), -0.292, j * (d / 2 - 0.35), 0.115, 0.065, 0.098);
}
export function courtyard(p, name) {
  const root = G(p, name),
    floor = G(root, name + ' · platform'),
    back = G(root, name + ' · gallery', 0, 0, -2.54),
    left = G(root, name + ' · side', -3, 0, 0, Math.PI / 2);
  root.visible = false;
  return { root, floor, back, left };
}
export function planter(p, x, z, r, h, c, style = 0, y = 0.09) {
  const g = G(p, 'Glazed planter', x, y, z);
  lathe(
    g,
    'Thrown vessel',
    0,
    0,
    0,
    (style
      ? [
          [0.01, 0],
          [0.6, 0],
          [0.68, 0.06],
          [0.74, 0.22],
          [0.98, 0.49],
          [1, 0.66],
          [0.95, 0.78],
          [0.71, 0.89],
          [0.71, 0.98],
          [0.78, 0.98],
          [0.78, 1.04],
          [0.64, 1.04],
          [0.64, 0.85],
          [0.01, 0.81],
        ]
      : [
          [0.01, 0],
          [0.69, 0],
          [0.8, 0.035],
          [0.88, 0.38],
          [0.96, 0.84],
          [1, 0.89],
          [1, 0.99],
          [0.97, 1.02],
          [0.9, 1.02],
          [0.88, 0.92],
          [0.01, 0.88],
        ]
    ).map(([a, b]) => [r * a, h * b]),
    surface(c),
  );
  C(g, '#423023', 0, h * 0.93, 0, r * (style ? 0.64 : 0.88), 0.035);
  ring(g, style ? '#c99a6b' : '#bb935e', 0, h * 0.83, 0, r * (style ? 0.858 : 0.964), r * 0.027, true);
  contact(g, 0, 0.006, 0, 3 * r, 3 * r, 0.51);
  return g;
}
export function leaf(p, c, a, b, w, drop = 0.008) {
  const start = V(...a),
    v = V(...b).sub(start),
    mid = start.clone().addScaledVector(v, 0.5);
  const obj = S(p, c, mid.x, mid.y, mid.z, w, v.length() * 0.555, drop);
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return obj;
}
