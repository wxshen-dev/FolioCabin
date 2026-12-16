import * as T from 'three';
import { random } from '../paint.js';

// Grow small tapered tufts from a batched local surface. The roots follow
// the head, rib cage and tail independently during the greeting.
export function coat(root, fibres, shiba, face = false) {
  const rand = random(face ? 827 : 452),
    pos = [],
    normals = [],
    colors = [];
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    n = a.clone(),
    p = a.clone(),
    u = a.clone(),
    v = a.clone();
  const na = a.clone(),
    nb = a.clone(),
    nc = a.clone(),
    side = a.clone(),
    dir = a.clone(),
    tip = a.clone();
  for (const obj of root.children) {
    if (!fibres.includes(obj.material)) continue;
    const { position, normal } = obj.geometry.attributes;
    const col = obj.material.color;
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1);
      c.fromBufferAttribute(position, i + 2);
      const area = v.crossVectors(u.subVectors(b, a), p.subVectors(c, a)).length() * 0.5;
      const count = Math.floor(area * (innerWidth < 600 ? 13000 : 24000) + rand());
      if (!count) continue;
      na.fromBufferAttribute(normal, i);
      nb.fromBufferAttribute(normal, i + 1);
      nc.fromBufferAttribute(normal, i + 2);
      for (let j = 0; j < count; j++) {
        const s = Math.sqrt(rand()),
          w = rand() * s;
        p.copy(a)
          .multiplyScalar(1 - s)
          .addScaledVector(b, w)
          .addScaledVector(c, s - w);
        if (face && p.z > 0.087 && Math.abs(p.x) < 0.097) continue;
        n.copy(na)
          .multiplyScalar(1 - s)
          .addScaledVector(nb, w)
          .addScaledVector(nc, s - w)
          .normalize();
        dir.set(face ? p.x * 6 : -0.81, -0.63, face ? -0.51 : 0.14).addScaledVector(n, 0.11 + rand() * 0.38);
        dir.addScaledVector(n, -Math.min(0, n.dot(dir))).normalize();
        side
          .crossVectors(dir, n)
          .normalize()
          .multiplyScalar(0.00054 + rand() * 0.00079);
        tip
          .copy(p)
          .addScaledVector(n, 0.0021 + rand() * 0.0031)
          .addScaledVector(dir, (0.005 + rand() * 0.012) * (shiba ? 0.78 : 1));
        const tint = 0.814 + rand() * 0.336;
        for (let k = -1; k <= 1; k++) {
          const q = k === 0 ? tip : u.copy(p).addScaledVector(side, k).addScaledVector(n, -0.00081);
          pos.push(q.x, q.y, q.z);
          normals.push(n.x, n.y, n.z);
          const f = tint * (k === 0 ? 1.158 : 0.917);
          colors.push(col.r * f, col.g * f, col.b * f);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, list] of [
    ['position', pos],
    ['normal', normals],
    ['color', colors],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(list, 3));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  const o = new T.Mesh(geo, m);
  o.receiveShadow = true;
  root.add(o);
}
