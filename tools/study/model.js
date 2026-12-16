import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paper } from './paint.js';

export const pi = Math.PI;
export function put(parent, obj, x, y, z) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export const group = (p, ...pos) => put(p, new T.Group(), ...pos);
export const finish = (color, map = null, roughness = 0.82, metalness = 0) =>
  new T.MeshStandardMaterial({ color, map, roughness, metalness });
function piece(p, x, y, z, geo, m) {
  const obj = put(p, new T.Mesh(geo, m.isMaterial ? m : finish(m)), x, y, z);
  obj.castShadow = !m.transparent && !m.isMeshBasicMaterial;
  obj.receiveShadow = obj.castShadow;
  return obj;
}
export const plane = (p, x, y, z, w, h, m) => piece(p, x, y, z, new T.PlaneGeometry(w, h), m);
export function shadowPainter() {
  const map = paper(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [x, color] of [
      [0, '#361907'],
      [0.42, '#381907a8'],
      [0.72, '#3819073f'],
      [1, '#38190700'],
    ])
      g.addColorStop(x, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const materials = new Map();
  return (p, x, y, z, w, d, opacity = 0.35) => {
    if (!materials.has(opacity))
      materials.set(opacity, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity }));
    const o = plane(p, x, y, z, w, d, materials.get(opacity));
    o.rotation.x = -pi / 2;
    return o;
  };
}
// Flatten static subtrees only. Moving parts, the character rig and stickers stay independent.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    batches = new Map();
  const matte = finish('white');
  matte.vertexColors = true;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    let m = o.material;
    if (
      m.isMeshStandardMaterial &&
      !m.map &&
      !m.metalness &&
      m.roughness === matte.roughness &&
      !m.bumpMap &&
      !m.normalMap &&
      !m.transparent &&
      !m.emissive.getHex() &&
      m.side === T.FrontSide
    ) {
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) m.color.toArray(colors, i);
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
      m = matte;
    }
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m).push(geometry);
  });
  root.clear();
  for (const [m, geos] of batches) piece(root, 0, 0, 0, mergeGeometries(geos), m);
}
