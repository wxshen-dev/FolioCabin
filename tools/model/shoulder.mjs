import { BufferGeometry, Float32BufferAttribute, Vector3, MathUtils } from 'three';

const point = (g, i) => new Vector3().fromBufferAttribute(g.attributes.position, i);
function row(g, cols, y, col = 0) {
  const count = g.attributes.position.count / cols;
  for (let j = 0; j < count; j++) if (g.attributes.position.getY(j * cols + col) <= y) return j;
  throw Error('Shoulder landmark outside pattern');
}

// Stitch the sleeve to an actual opening in the bodice. The cap turns from the
// slope at the neck to the vertical at the biceps. Both join rings share indices,
// so there is neither an internal cap casting a shadow nor a normal split.
export function sewShoulders(parts) {
  const body = parts.find((g) => g.userData.bodice);
  if (!body) return parts; // historical v1
  const { columns: n, stripes } = body.userData.bodice;
  const topRow = row(body, n, 0.999, Math.round(n / 4)),
    bottom = row(body, n, 0.884, Math.round(n / 4));
  const positions = [],
    colors = [],
    triangles = [],
    fade = [];
  function vertex(p, c, w = 0) {
    colors.push(c);
    fade.push(w);
    return positions.push(p) - 1;
  }
  function panel(g, keep) {
    const remap = new Map();
    function id(i) {
      if (!remap.has(i))
        remap.set(i, vertex(point(g, i), new Vector3().fromBufferAttribute(g.attributes.color, i)));
      return remap.get(i);
    }
    const indices = g.index.array;
    for (let k = 0; k < indices.length; k += 6) {
      if (!keep(indices[k])) continue;
      for (let j = k; j < k + 6; j++) triangles.push(id(indices[j]));
    }
    return id;
  }
  const holes = [-1, 1].map((side) => {
    const centre = Math.round((side === 1 ? 0.25 : 0.75) * n),
      half = Math.round(n * 0.118);
    return { side, centre, lo: centre - half, hi: centre + half };
  });
  const base = panel(
    body,
    (i) => i < topRow * n || i >= bottom * n || !holes.some((h) => i % n >= h.lo && i % n < h.hi),
  );
  for (const { side, centre, lo, hi } of holes) {
    const arm = parts.find((g) => g.userData.sleeve?.side === side);
    if (!arm) throw Error('Missing sleeve for side ' + side);
    const m = arm.userData.sleeve.columns,
      cut = row(arm, m, 0.842);
    const start = panel(arm, (i) => i >= cut * m);
    const sleeve = Array.from({ length: m }, (_, i) =>
      start(cut * m + ((i + (side === 1 ? m / 4 : m * 0.75)) % m)),
    );
    // Walk from the crown to the back, underarm and front (mirrored at left).
    const ring = [],
      turns = [];
    function edge(x, y, x1, y1, a, b) {
      const steps = Math.abs(x1 - x) + Math.abs(y1 - y);
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        ring.push(base(Math.round((y + (y1 - y) * t) * n + x + (x1 - x) * t)));
        turns.push(a + (b - a) * t);
      }
    }
    edge(centre, topRow, hi, topRow, 0, 0.118);
    edge(hi, topRow, hi, bottom, 0.118, 0.36);
    edge(hi, bottom, lo, bottom, 0.36, 0.64);
    edge(lo, bottom, lo, topRow, 0.64, 0.882);
    edge(lo, topRow, centre, topRow, 0.882, 1);
    // Ease the cloth inside each armhole, leaving the embroidery and elbow folds intact.
    const layers = stripes ? 36 : 20;
    let last = ring;
    for (let j = 1; j < layers; j++) {
      const t = j / layers,
        q = 1 - t;
      const next = ring.map((id, i) => {
        const f = turns[i] * m,
          a = sleeve[Math.floor(f)],
          b = sleeve[(Math.floor(f) + 1) % m];
        const u = f % 1,
          theta = turns[i] * 2 * Math.PI;
        const crown = Math.max(0, Math.cos(theta)),
          pit = Math.max(0, -Math.cos(theta)),
          breadth = -side * Math.sin(theta);
        const p = positions[id],
          end = positions[a].clone().lerp(positions[b], u);
        const v = p.clone().lerp(end, t);
        v.x += side * q * t * (0.04 * crown + 0.06 * q * crown + 0.036 * Math.abs(breadth) - 0.064 * pit);
        v.y += q * t * (0.112 * crown + 0.038 * Math.abs(breadth) + 0.023 * pit);
        v.z += breadth * q * t * (0.033 + 0.042 * crown - 0.048 * pit);
        const c = colors[id].clone().lerp(colors[a].clone().lerp(colors[b], u), t);
        return vertex(v, c, 1);
      });
      for (let i = 0; i < last.length; i++) {
        const k = (i + 1) % last.length;
        triangles.push(last[i], next[i], last[k], last[k], next[i], next[k]);
      }
      last = next;
    }
    // Match unequal stitch counts without splitting the original lower sleeve.
    for (let i = 0, j = 0; i < last.length || j < m;) {
      const a = last[i % last.length],
        b = sleeve[j % m];
      if (i < last.length && (j === m || (turns[i + 1] ?? 1) <= (j + 1) / m))
        triangles.push(a, b, last[++i % last.length]);
      else triangles.push(a, b, sleeve[++j % m]);
    }
  }

  // Fair the two transitions with a feathered boundary, on welded geometry.
  const near = positions.map(() => new Set());
  for (let i = 0; i < triangles.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = triangles[i + k],
        b = triangles[i + ((k + 1) % 3)];
      near[a].add(b);
      near[b].add(a);
    }
  let active = fade.flatMap((v, i) => (v ? [i] : []));
  for (let j = 1; j <= 6; j++) {
    const more = [];
    for (const i of active)
      for (const k of near[i])
        if (!fade[k]) {
          fade[k] = MathUtils.smoothstep(7 - j, 0, 6);
          more.push(k);
        }
    active.push(...more);
  }
  const temp = active.map(() => new Vector3());
  for (let pass = 0; pass < 22; pass++) {
    active.forEach((i, k) => {
      const v = temp[k].set(0, 0, 0);
      for (const j of near[i]) v.add(positions[j]);
      v.divideScalar(near[i].size);
    });
    active.forEach((i, k) => positions[i].lerp(temp[k], 0.55 * fade[i]));
  }
  if (stripes)
    for (const i of active) colors[i].fromArray(stripes(0, 0, { y: 1492 - 1000 * positions[i].y }).toArray());
  const joined = new BufferGeometry();
  for (const [key, array] of [
    ['position', positions],
    ['color', colors],
  ])
    joined.setAttribute(
      key,
      new Float32BufferAttribute(
        array.flatMap((v) => v.toArray()),
        3,
      ),
    );
  joined.setIndex(triangles);
  joined.computeVertexNormals();
  return parts.flatMap((g) =>
    g === body ? [body.userData.bodice.finishShell?.(joined) ?? joined] : g.userData.sleeve ? [] : [g],
  );
}
