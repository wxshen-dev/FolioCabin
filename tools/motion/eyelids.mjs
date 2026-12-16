import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three';
import { lidKeys } from './lid-pose.mjs';

const mix = MathUtils.lerp;
const columns = 48,
  rows = 14;

// Slice the finished portrait, after all face and head adjustments. Work
// in bind-space millimetres. The sculpt is not a symmetric ellipse.
function complexion(doc) {
  const { g, data } = doc;
  const mesh = g.meshes[g.nodes.find((n) => n.name === 'Head_skin').mesh].primitives[0];
  const p = data(mesh.attributes.POSITION),
    n = data(mesh.attributes.NORMAL),
    c = data(mesh.attributes.COLOR_0);
  const samples = [];
  for (let k = 0; k < p.length; k += 3) {
    const x = 1000 * p[k],
      y = 1000 * p[k + 1],
      z = 1000 * p[k + 2];
    if (x < 10 || x > 105 || y < 1136 || y > 1238 || z < 53) continue;
    const j = (4 * k) / 3;
    samples.push([x, y, n[k], n[k + 1], n[k + 2], c[j] / 65535, c[j + 1] / 65535, c[j + 2] / 65535]);
  }
  return (x, y) => {
    const value = [0, 0, 0, 0, 0, 0];
    let total = 0;
    for (const p of samples) {
      const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
      if (d > 196) continue;
      const w = Math.exp(-d / 27);
      for (let i = 0; i < 6; i++) value[i] += w * p[i + 2];
      total += w;
    }
    return value.map((v) => v / total);
  };
}

function eyeSection(doc, style) {
  const { g, data } = doc;
  const mesh = g.meshes[g.nodes.find((n) => n.name === 'Head_eye').mesh].primitives[0];
  const points = data(mesh.attributes.POSITION),
    tris = data(mesh.indices);
  const edges = [];
  let min = Infinity,
    max = -Infinity;
  for (let i = 0; i < tris.length; ++i) {
    const a = 3 * tris[i],
      b = 3 * tris[i % 3 === 2 ? i - 2 : i + 1];
    const x = points[a] * 1000,
      end = points[b] * 1000;
    if (x <= 0 || end === x) continue;
    edges.push([
      x,
      end,
      points[a + 1] * 1000,
      points[b + 1] * 1000,
      points[a + 2] * 1000,
      points[b + 2] * 1000,
    ]);
    min = Math.min(min, x, end);
    max = Math.max(max, x, end);
  }
  return (i) => {
    const u = -Math.cos((Math.PI * i) / columns);
    const x = mix(min + 0.015, max - 0.015, (u + 1) / 2);
    const hits = [];
    for (const [a, b, y0, y1, z0, z1] of edges) {
      if (x < Math.min(a, b) || x > Math.max(a, b)) continue;
      const t = (x - a) / (b - a);
      hits.push([mix(y0, y1, t), mix(z0, z1, t)]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    const [lo, back] = hits[0],
      [hi, front] = hits.at(-1);
    const height = hi - lo;
    // Fit the lid to the convex front of the cornea. An overlapping
    // margin covers the catchlights as the lashes sweep past them.
    const crown = Math.max(...hits.map(([y, z]) => z - mix(back, front, (y - lo) / height)));
    const width = Math.sqrt(1 - u * u);
    const seam = MathUtils.clamp(style.contact + 2.7 * u + style.arch * u * u, lo + 0.1, hi - 0.1);
    function depth(y) {
      const t = MathUtils.clamp((y - lo) / height, 0, 1);
      const margin = 0.46 + 1.46 * width;
      const dome = mix(back, front, t) + 4 * t * (1 - t) * crown;
      // Tuck the border into the brow and cheek rather than cutting
      // the rounded pad at the rim of the eye.
      const dy = y - mix(lo, hi, t);
      return dome + margin - Math.abs(dy) * (0.43 + 0.15 * width) - dy * 0.1;
    }
    return { x, u, lo, hi, seam, width, depth };
  };
}

function sculpt(sections, liner, close, skin, style) {
  const smoothNormals = [];
  const pos = [],
    color = [],
    indices = [];
  function patch(cols, steps, reverse, point) {
    const start = pos.length / 3;
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= steps; j++) {
        const [x, y, z, r, g, b] = point(i, j / steps);
        pos.push(x * 0.001, y * 0.001, z * 0.001);
        color.push(r, g, b, 1);
        if (i && j) {
          const d = start + i * (steps + 1) + j,
            a = d - steps - 2,
            b0 = d - 1,
            c = a + 1;
          if (reverse) indices.push(a, c, b0, c, d, b0);
          else indices.push(a, b0, c, c, b0, d);
        }
      }
  }
  const upper = ({ hi, seam, width }) => mix(hi - 0.4 * width, seam - 0.4 * width, close);
  for (const s of [-1, 1]) {
    if (!liner) {
      for (const top of [true, false]) {
        patch(columns, rows, top === s > 0, (i, t) => {
          const section = sections[i],
            { x, lo, hi, depth, seam, width } = section;
          const fixed = top ? hi + 10 : lo - 10;
          const rim = top ? upper(section) : mix(lo + 1.5 * width, seam + 0.4 * width, close ** 1.4);
          const base = top ? hi + 1.0 : lo - 1.0;
          const y = t < 0.36 ? mix(fixed, base, t / 0.36) : mix(base, rim, (t - 0.36) / 0.64);
          const z = depth(y) + (top ? 0.28 : -0.15);
          const [nx, ny, nz, r, g, b] = skin(x, y);
          // Blend the pad's normals continuously back into the real face,
          // including at the corners. Avoid a second hard socket outline.
          const u = section.u,
            v = (y - 1183 - 3 * u) / 23;
          const w = MathUtils.smoothstep(1 - u * u - v * v, -0.12, 0.8);
          const dx = nx + 0.4 * w * u,
            dy = ny + 0.59 * w * v,
            dz = nz + 0.13 * w;
          const len = Math.hypot(dx, dy, dz);
          smoothNormals.push((s * dx) / len, dy / len, dz / len);
          const edge = ((top ? 0.055 : 0.025) * t ** 4 + (top ? 0 : 0.156) * t ** 16) * width;
          const fit = MathUtils.smoothstep(t, 0.32, 0.65) * width;
          const [red, green, blue] = style.tone;
          return [
            s * x,
            y,
            z,
            mix(r, red, fit) - (edge * red) / 0.74,
            mix(g, green * (top ? 1 : 0.9), fit) - (edge * green) / 0.34,
            mix(b, blue * (top ? 1 : 0.15 / 0.178), fit) - (edge * 0.54 * blue) / 0.178,
          ];
        });
      }
      continue;
    }
    // The lashes ride the upper lid. Keep the lid margin visible in
    // profile and taper the three short outer lashes as the eye closes.
    patch(columns, 8, s < 0, (i, t) => {
      const section = sections[i],
        { x, width, depth, u } = section;
      const mid = upper(section);
      // Roll the entire cross section of the lash to a point at
      // contact. Leaving depth here makes a hook in three-quarter view.
      const taper = mix(1, MathUtils.smoothstep(u, -0.948, -0.64), close);
      const radius =
        (0.02 + mix(style.liner, style.lashes ? 1.91 : 1.51, close) * width ** 0.49 * (1 + 0.07 * u)) * taper;
      const a = (t - 0.5) * Math.PI;
      const y = mid + radius * Math.sin(a);
      return [
        s * x,
        y,
        depth(mid) + 1.26 + 1.14 * taper * Math.cos(a) + 0.44 * radius * Math.max(0, -Math.sin(a)),
        0.033,
        0.0104,
        0.0168,
      ];
    });
    if (!style.lashes) continue;
    for (const [j, index] of [42, 39, 36].entries()) {
      const section = sections[index],
        { x, depth } = section,
        y = upper(section);
      const z = depth(y) + 1.26;
      patch(9, 4, s < 0, (i, t) => {
        const f = i / 9,
          w = (t - 0.5) * (1 - f * 0.985) * (3.8 - close);
        const dx = f * (9.4 - j * 0.93);
        const lift = (3.5 * f + (3.4 + j * 1.82) * f * f) * (1 - 0.2 * close);
        return [s * (x + dx - 0.48 * w), y + lift + w, z + f * 2.14, 0.033, 0.0104, 0.0168];
      });
    }
  }
  const geom = new BufferGeometry();
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geom.setIndex(indices);
  if (liner) geom.computeVertexNormals();
  else geom.setAttribute('normal', new Float32BufferAttribute(smoothNormals, 3));
  return {
    pos: geom.attributes.position.array,
    normal: geom.attributes.normal.array,
    indices: geom.index.array,
    color,
  };
}

// Match the substituted skin beneath the aperture. Keep adjacent cheek
// samples at the rim so dark complexions stay continuous through a blink.
const profiles = {
  '01': { tone: [0.87, 0.416, 0.2], contact: 1176, arch: 7.0, liner: 2.35 },
  '02': { tone: [0.343, 0.1, 0.044], contact: 1174.2, arch: 8.0, liner: 3.17, lashes: true },
  '03': { tone: [0.87, 0.415, 0.207], contact: 1174.9, arch: 7.85, liner: 3.13, lashes: true },
  '04': { tone: [0.479, 0.156, 0.058], contact: 1177.5, arch: 6.5, liner: 2.56 },
  '05': { tone: [0.853, 0.453, 0.21], contact: 1179.2, arch: 5.68, liner: 2.31 },
  '06': { tone: [0.74, 0.34, 0.178], contact: 1174.5, arch: 8.35, liner: 3.36, lashes: true },
};
export function buildLids(doc, head, id) {
  const style = profiles[id];
  const { add } = doc;
  const slice = eyeSection(doc, style);
  const sections = Array.from({ length: columns + 1 }, (_, i) => slice(i));
  return (mesh, liner) => {
    const skin = liner ? null : complexion(doc);
    const base = sculpt(sections, liner, 0, skin, style),
      count = base.pos.length / 3;
    const joints = new Uint8Array(count * 4),
      weights = new Float32Array(count * 4);
    for (let i = 0; i < count; ++i) {
      joints[i * 4] = head;
      weights[i * 4] = 1;
    }
    const vec = (a, bounds = false) => add(a, 'VEC3', bounds, 34962);
    const p = mesh.primitives[0];
    p.attributes = {
      POSITION: vec(base.pos, true),
      NORMAL: vec(base.normal),
      COLOR_0: add(base.color, 'VEC4', false, 34962),
      JOINTS_0: add(joints, 'VEC4', false, 34962),
      WEIGHTS_0: add(weights, 'VEC4', false, 34962),
    };
    p.indices = add(base.indices, 'SCALAR', false, 34963);
    mesh.extras = { targetNames: lidKeys };
    mesh.weights = lidKeys.map(() => 0);
    p.targets = lidKeys.map((_, i) => {
      const key = sculpt(sections, liner, (i + 1) / lidKeys.length, skin, style);
      return {
        POSITION: vec(
          key.pos.map((v, j) => v - base.pos[j]),
          true,
        ),
        NORMAL: vec(key.normal.map((v, j) => v - base.normal[j])),
      };
    });
  };
}
