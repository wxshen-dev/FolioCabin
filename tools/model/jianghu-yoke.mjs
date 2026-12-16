import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { col, soft, bell, mix } from './shapes.mjs';

// Cut inset strips into the sewn shirt itself. Every new point belongs to
// both adjoining faces, including the piping at the end of the shoulder.
// It must stay welded when weights are diffused around the armhole.
export function setYoke(shell) {
  const { position, normal, color } = shell.attributes;
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const point = new Vector3().fromBufferAttribute(position, i);
    const x = Math.abs(point.x) * 1000,
      h = 1492 - point.y * 1000,
      z = point.z * 1000;
    const back = soft((10 - z) / 53);
    const neck = 48 + 23 * soft((h - 456) / 244);
    const inner = x - neck + (neck + 30) * back;
    const armhole = 193 - 90 * soft((h - 526) / 157);
    // Roll over the cap but keep clear of the fold between arm and chest.
    const outer = Math.min(armhole - x, 708 - h, 596 - h + 1.75 * Math.abs(z) + 0.7 * Math.max(0, 152 - x));
    return {
      point,
      normal: new Vector3().fromBufferAttribute(normal, i),
      dye: new Vector3().fromBufferAttribute(color, i),
      edge: Math.min(inner, outer),
      inner,
    };
  });
  let faces = [];
  for (let i = 0; i < shell.index.count; i += 3) faces.push([...shell.index.array.subarray(i, i + 3)]);
  // Cache shared edge intersections on each pass. Keep tiny slivers out
  // of the armhole by snapping a cut very close to an existing vertex.
  function cut(field, line) {
    const cache = new Map();
    const result = [];
    const dist = (i) => vertices[i][field] - line;
    function split(a, b) {
      const key = Math.min(a, b) * 1e6 + Math.max(a, b);
      if (cache.has(key)) return cache.get(key);
      const t = dist(a) / (dist(a) - dist(b));
      if (t < 0.003) return a;
      if (t > 0.997) return b;
      const A = vertices[a],
        B = vertices[b];
      const id = vertices.length;
      vertices.push({
        point: A.point.clone().lerp(B.point, t),
        normal: A.normal.clone().lerp(B.normal, t).normalize(),
        dye: A.dye.clone().lerp(B.dye, t),
        inner: mix(A.inner, B.inner, t),
        edge: mix(A.edge, B.edge, t),
      });
      cache.set(key, id);
      return id;
    }
    for (const face of faces) {
      if (
        !face.some((i) => dist(i) > 0) ||
        !face.some((i) => dist(i) < 0) ||
        (field === 'inner' && face.every((i) => vertices[i].edge < 0))
      ) {
        result.push(face);
        continue;
      }
      const halves = [[], []];
      for (let i = 0; i < face.length; i++) {
        const a = face[i],
          b = face[(i + 1) % face.length];
        if (dist(a) <= 0) halves[0].push(a);
        if (dist(a) >= 0) halves[1].push(a);
        if (dist(a) * dist(b) < 0) for (const h of halves) h.push(split(a, b));
      }
      for (const h of halves) {
        const ids = [...new Set(h)];
        if (ids.length >= 3) result.push(ids);
      }
    }
    faces = result;
  }
  for (const k of [-1.6, 0, 1.25, 3.4, 5.1, 7.4]) cut('edge', k);
  for (const k of [14, 16, 17, 18.8, 20.5, 22.4]) cut('inner', k);
  const p = [],
    colors = [],
    indices = [];
  const map = new Map();
  function index(i) {
    if (map.has(i)) return map.get(i);
    const { point, normal, dye, edge, inner } = vertices[i];
    const id = map.size;
    map.set(i, id);
    if (edge >= -1.601) {
      const rise = soft((edge + 1.6) / 5);
      const rib = bell(inner - 17, 1.1),
        thread = bell(edge - 3.4, 0.76);
      const welt = bell(edge - 1.25, 0.62) + bell(inner - 20.5, 0.84);
      const depth =
        rise *
        (4.1 +
          3.7 * bell(inner - 8, 7) -
          1.4 * rib +
          thread * 0.86 +
          welt * 1.7 +
          1.35 * Math.sin(point.y * 77 + inner * 0.083));
      point.addScaledVector(normal, depth * 0.001);
      const green = col('#455948')
        .lerp(col('#52644e'), 1 - soft((inner - 15) / 5))
        .multiplyScalar(
          (0.61 + 0.39 * rise) *
            (1 - 0.23 * rib + 0.61 * thread + 0.55 * bell(inner - 18.8, 0.7) - 0.23 * welt),
        );
      dye.lerp(new Vector3(green.r, green.g, green.b), soft((edge + 0.9) / 1.4));
    }
    p.push(...point.toArray());
    colors.push(...dye.toArray());
    return id;
  }
  for (const f of faces)
    for (let i = 1; i < f.length - 1; i++) indices.push(index(f[0]), index(f[i]), index(f[i + 1]));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
