// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import * as T from 'three';
import { vertexNormals } from './normals.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { T };
export const V = (x, y, z) => new T.Vector3(x, y, z);
const cache = new Map();
export function mat(color, opts = {}) {
  const key = JSON.stringify([color, Object.entries(opts).map(([k, v]) => [k, v?.isTexture ? v.uuid : v])]);
  if (!cache.has(key)) cache.set(key, new T.MeshStandardMaterial({ color, roughness: 0.62, ...opts }));
  return cache.get(key);
}
export function group(p, name) {
  const g = new T.Group();
  g.name = name;
  p.add(g);
  return g;
}
export function mesh(p, name, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.name = name;
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  p.add(o);
  return o;
}
export function box(p, n, x, y, z, w, h, d, m, r = 0) {
  return mesh(
    p,
    n,
    r
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.48, h * 0.48, d * 0.48))
      : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
const orb = new T.SphereGeometry(1, 28, 20);
export function ball(p, n, x, y, z, rx, ry, rz, m) {
  const o = mesh(p, n, orb, m, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
export function cylinder(p, n, x, y, z, top, bottom, h, m, segs = 32) {
  return mesh(p, n, new T.CylinderGeometry(top, bottom, h, segs), m, x, y, z);
}
export function rod(p, n, a, b, r1, r2, m, seg = 14) {
  const l = V(...a),
    h = V(...b),
    v = h.clone().sub(l);
  const o = cylinder(p, n, 0, 0, 0, r2, r1, v.length(), m, seg);
  o.position.copy(l).lerp(h, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return o;
}
export function tube(p, n, pts, r, m, closed = false, sections = 32, edges = 9) {
  const curve = new T.CatmullRomCurve3(
    pts.map((v) => V(...v)),
    closed,
    'centripetal',
  );
  return mesh(p, n, new T.TubeGeometry(curve, sections, r, edges, closed), m);
}
export function lathe(p, n, x, y, z, profile, m, seg = 48) {
  return mesh(
    p,
    n,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      seg,
    ),
    m,
    x,
    y,
    z,
  );
}
export function geom(p, n, position, index, uv, m, color) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv || Array((position.length / 3) * 2).fill(0), 2));
  geo.setIndex(index);
  if (color) geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  vertexNormals(geo);
  return mesh(p, n, geo, m);
}
let seed = 965421;
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 63);
  for (const [x, a] of [
    [0, 1],
    [0.18, 0.86],
    [0.42, 0.5],
    [0.73, 0.13],
    [1, 0],
  ])
    grad.addColorStop(x, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
let blob;
export function contact(p, x, y, z, w, d, opacity = 0.28) {
  blob ??= blobTexture();
  const m = new T.MeshBasicMaterial({
    map: blob,
    color: 0x25152c,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const o = mesh(p, 'Soft contact shadow', new T.PlaneGeometry(w, d), m, x, y, z);
  o.rotation.x = -Math.PI / 2;
  o.castShadow = o.receiveShadow = false;
  o.renderOrder = 1;
  return o;
}
// Batch repeated details within each named object while keeping the object hierarchy editable.
export function batch(p) {
  for (const c of [...p.children]) if (c.isGroup) batch(c);
  const buckets = new Map();
  for (const o of p.children) {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent || o.userData.keep) continue;
    const k = o.material.uuid + !!o.geometry.attributes.color + o.castShadow + o.receiveShadow;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  }
  for (const os of buckets.values()) {
    if (os.length < 2) continue;
    const gs = os.map((o) => {
      o.updateMatrix();
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrix);
      for (const name of Object.keys(g.attributes))
        if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
      return g;
    });
    const g = mergeGeometries(gs);
    if (!g) continue;
    const first = os[0];
    const o = new T.Mesh(g, first.material);
    o.name = first.name;
    o.castShadow = first.castShadow;
    o.receiveShadow = first.receiveShadow;
    p.remove(...os);
    p.add(o);
    gs.forEach((v) => v.dispose());
  }
}
