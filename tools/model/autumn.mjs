// The same armholes, waist, ankles and wrist origins as the hoodie block.
// Alter the visible cut and trim, leaving the joint charts in millimetres.
import { arms, trousers } from './wardrobe.mjs';
import { part, grid, egg, seam, loft, sides, V, turn, sin, cos, soft, bell, col, interp } from './shapes.mjs';

export function pullover(cut) {
  part('Top');
  const cream = cut?.body ?? '#f7e9d1',
    rib = cut?.rib ?? '#ead4b6';
  const chest = cut?.pattern ?? [
    [470, 42, 43],
    [486, 105, 76],
    [526, 161, 96],
    [566, 174, 112],
    [611, 174, 120],
    [660, 166, 117],
    [718, 165, 115],
    [758, 170, 119],
    [789, 174, 128],
    [811, 174, 129],
    [829, 154, 114],
    [841, 127, 101],
    [855, 5, 4],
  ];
  // All seams are evaluated on the same curved cloth as the body panel.
  // The cut is loose above the ribbing, so folds return underneath the hem.
  const hem = (a) => 5.4 * sin(2 * a + 0.4) - 3.6 * cos(3 * a) + 1.9 * sin(6 * a);
  function drape(p, a) {
    const { x, y } = p,
      u = sin(a),
      f = cos(a),
      lat = Math.abs(u);
    const ax = Math.abs(x),
      side = x < 0 ? -1 : 1;
    const hang = soft((y - 511) / 83) * (1 - soft((y - 805) / 31));
    const pinch = y - 786 - 8 * sin(3 * a + 0.5) - 6 * cos(6 * a) - 9 * u;
    const line = y - 735 + 0.32 * (ax - 89) + 9 * side + 8 * sin(a * 3);
    const armhole = y - 636 + 0.64 * (ax - 98) + 7 * side;
    const tuck = (d, r) => bell(d, r) - 0.55 * bell(d + 1.5 * r, r * 0.89);
    const bias = bell(ax - 104, 64);
    const depth =
      hang *
        (2.5 * sin(7 * a + 0.012 * y) * cos(2 * a - 0.007 * y) +
          2.1 * cos(13 * a + 0.011 * y + 1.3 * sin(y * 0.017)) +
          3.8 * bell(y - 642, 121) * sin(9 * a + 0.007 * y) +
          bias * (6.7 * tuck(line, 13) + 5 * tuck(armhole, 13))) +
      (4 + 2 * lat) * tuck(pinch, 15) +
      2.7 * lat * bell(y - 782, 54) * sin(11 * a + 0.04 * y) +
      4.1 * bell(y - 535, 56) * sin(12 * a + 0.031 * y) * soft((y - 473) / 59);
    p.x += depth * u + hang * (2.9 * sin(y * 0.021 + 1.5) + 2.6 * sin(5 * a + 0.022 * y));
    p.z += depth * f;
    p.y +=
      29 * Math.max(0, f) ** 2 * (1 - soft((y - 480) / 68)) +
      hem(a) * soft((y - 692) / 140) +
      hang * (2.7 * sin(a * 5 + y * 0.028) + 3.2 * f);
    return p;
  }
  const columns = cut ? 100 : 130;
  const shell = loft(chest, cream, 'fabric', columns, cut?.striped ? 156 : 88, drape);
  shell.userData.bodice = { columns, stripes: cut?.striped && cream, finishShell: cut?.finishShell };
  const edge = (rows, n, count, fall = 0) =>
    loft(
      rows,
      (u, v) =>
        col(cut && fall && !cut.striped ? '#eedbc1' : rib).multiplyScalar(
          0.956 + 0.06 * cos(turn * n * u - 0.48 * sin(v * 3)),
        ),
      'fabric',
      n * 4,
      count,
      (p, a, t) => {
        const d = 0.99 * cos(a * n - 0.48 * sin(t * 3));
        p.z += d * cos(a);
        p.x += d * sin(a);
        p.y += fall * Math.max(0, cos(a)) ** 2 + (fall ? 1.8 * sin(4 * a) : hem(a));
        return p;
      },
    );
  if (cut?.collar) cut.collar(hem);
  else {
    edge(
      [
        [463, 43, 55],
        [461, 55, 63],
        [467, 65, 74],
        [493, 98, 85],
        [502, 96, 76],
      ],
      52,
      11,
      25,
    );
    edge(
      [
        [817, 150, 118],
        [826, 160, 126],
        [863, 156, 122],
        [871, 148, 119],
        [873, 132, 106],
      ],
      84,
      11,
    );
  }
  // Work in pattern coordinates. Stitches curve outwards over the chest and
  // gather along the lower edge rather than remaining straight when posed.
  function stitch(x, y, rise) {
    let lo = 0,
      hi = 0.928;
    for (let i = 0; i < 16; i++) {
      const t = (lo + hi) / 2;
      if (interp(chest, t)[0] < y) lo = t;
      else hi = t;
    }
    const [, w, d] = interp(chest, (lo + hi) / 2);
    if (cut?.pattern) x = Math.max(-0.98 * w, Math.min(0.98 * w, x));
    const a = Math.asin(x / w);
    const p = drape(V(x, y, d * cos(a)), a);
    return [p.x + sin(a) * rise, p.y, p.z + cos(a) * rise];
  }
  if (cut) {
    cut.trim(stitch);
    for (const s of sides) arms(s, false, true, cut);
    return;
  }
  function lineOf(x0, offset) {
    const start = 518 + 3 * (1 - Math.abs(x0) / 130),
      end = 827;
    return Array.from({ length: 81 }, (_, j) => {
      const t = j / 80,
        y = start + t * (end - start);
      const x = x0 * (0.86 + 0.158 * soft(t / 0.25) + 0.036 * sin(t * 8.2) - 0.056 * soft((t - 0.9) / 0.1));
      const [dx, rise] = offset(t);
      return stitch(x + dx, y, rise);
    });
  }
  for (const x of [-55, 0, 55]) {
    for (const s of sides) {
      const row = lineOf(x, (t) => {
        const twist = turn * (t * 4.6 + 0.032 * sin(t * 12));
        return [7.1 * s * sin(twist), 0.15 + 2.86 * s * cos(twist)];
      });
      seam(row, 4.1, '#faecd4', 'fabric', { n: 8, steps: 106 });
    }
  }
  for (const x of [-98, -81, -28, 28, 81, 98]) {
    seam(
      lineOf(x, () => [0, 0.15]),
      1.86,
      '#f3e2c6',
      'fabric',
      { steps: 80 },
    );
  }
  for (const s of sides) {
    arms(s, false, true);
    for (const j of [0, 5]) {
      seam(
        Array.from({ length: 28 }, (_, i) => {
          const t = i / 27;
          return stitch(s * (72 + 87 * (1 - (1 - t) ** 1.54) + j), 508 + 121 * t, 0.7);
        }),
        2.25,
        rib,
      );
    }
  }
}

// A low-cut suede moccasin. The rolled apron seam wraps the raised toe box.
function loafers() {
  part('Shoes');
  for (const s of sides) {
    const a = 0.27 * s,
      pt = (x, y, z) => V(96 * s + cos(a) * x + sin(a) * z, y, z * cos(a) - sin(a) * x);
    const squash = (t) => Math.sign(t) * Math.abs(t) ** 0.79;
    const edge = (u, y, w) => {
      const c = squash(cos(turn * u)),
        z = 35 + 130 * c * w;
      return pt((70 + 5 * c) * squash(sin(turn * u)) * w, y - 7 * soft((z - 112) / 50), z);
    };
    const sole = [
      [1457, 0.95],
      [1459, 1.015],
      [1464, 1.02],
      [1467, 1.014],
      [1480, 1.014],
      [1481, 1],
      [1489, 1.005],
      [1492, 0.985],
      [1492, 0.003],
    ];
    grid(
      80,
      8,
      (u, t) => edge(u, ...sole[Math.round(t * 8)]),
      (u, t) => col(t > 0.59 ? '#653826' : t > 0.28 ? '#d89d5e' : '#753d26'),
      'leather',
      true,
    );
    const top = (u, t) => {
      const f = sin((Math.PI * t) / 2),
        k = Math.cos((Math.PI * t) / 2),
        c = squash(cos(turn * u)),
        z = 35 - 35 * f + 130 * c * k;
      const h = 104 - 46 * soft((z - 15) / 95);
      return pt((70 + 5 * c) * squash(sin(turn * u)) * k, 1462 - h * f - 9 * soft((z - 110) / 45), z);
    };
    grid(
      76,
      34,
      top,
      (u, t, p) => col('#ba6937').lerp(col('#e59955'), 0.42 * bell(p.y - 1406, 38)),
      'leather',
      true,
      true,
    );
    const line = (fn, r, c, n = 56) =>
      seam(
        Array.from({ length: n + 1 }, (_, i) => fn(i / n).toArray()),
        r,
        c,
        'leather',
        { guide: () => V(0, -1, 0), steps: n * 2 },
      );
    line((t) => edge(t, 1462, 1.015), 1.9, '#f3c28c');
    line((t) => top(0.53 * (t - 0.5), 0.44 + 0.29 * Math.abs(2 * t - 1) ** 2), 4, '#884428');
    line((t) => top(0.52 * (t - 0.5), 0.469 + 0.29 * Math.abs(2 * t - 1) ** 2), 2.6, '#f4c685');
    line((t) => top(t, 0.728), 4.7, '#8f492e');
    // Saddle band and brass keeper
    const band = (u, t) => {
      const th = (u - 0.5) * 0.54,
        w = 0.627 + 0.13 * t - 0.214 * Math.abs(2 * u - 1) ** 2;
      const p = top(th, w);
      p.y -= 4;
      return p;
    };
    grid(34, 9, band, '#9e512d', 'leather', false, true);
    for (const v of [0, 1]) line((t) => band(t, v), 1.65, '#e6a96c');
    const bridge = Array.from({ length: 11 }, (_, i) => {
      const p = band(0.35 + 0.03 * i, 0.49);
      p.y -= 5;
      return p.toArray();
    });
    seam(bridge, 3.7, '#ffcc7c', 'metal');
    for (const i of [0, 10]) egg(bridge[i], [5, 4, 5], '#e9b76e', 'metal', 12, 8);
  }
}
export function autumn() {
  pullover();
  trousers(false, true);
  loafers();
}
