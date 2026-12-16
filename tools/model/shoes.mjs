import {
  grid,
  part,
  V,
  seam,
  egg,
  sweep,
  sides,
  sin,
  cos,
  turn,
  abs,
  pow,
  soft,
  bell,
  PI,
  col,
} from './shapes.mjs';
const navy = '#294462',
  leather = '#f8e7ce';
const curve = (n) => Math.sign(n) * pow(abs(n), 0.77);
export function shoes(original, canvas = false, cut) {
  part('Shoes');
  const boot = cut === 'boots',
    high = cut === 'hightops',
    run = cut === 'runners';
  const upper = boot ? '#bd773c' : high ? '#313034' : '#75818c';
  for (const s of sides) {
    function local(x, y, z) {
      const angle = (original ? 0.205 : 0.31) * s;
      return V(96 * s + cos(angle) * x + sin(angle) * z, y, z * cos(angle) - sin(angle) * x);
    }
    // Superellipse sole and an asymmetric toe spring.
    const edge = (u, y, k) => {
      const a = u * turn,
        c = curve(cos(a)),
        z = 38 + 136 * c * k;
      return local((71 + 5 * c) * curve(sin(a)) * k, y - 10 * soft((z - 125) / 50), z);
    };
    const sole = [
      [1453, 0.88],
      [1454, 1],
      [1459, 1.025],
      [1465, 1.025],
      [1468, 1.01],
      [1483, 1.01],
      [1490, 0.982],
      [1492, 0.93],
      [1492, 0.73],
      [1492, 0.002],
    ];
    grid(
      60,
      sole.length - 1,
      (u, v) => edge(u, ...sole[Math.round(v * (sole.length - 1))]),
      (u, v) =>
        col(
          cut
            ? v > 0.52
              ? boot
                ? '#4a372b'
                : run
                  ? '#404a57'
                  : '#cfbfa2'
              : boot
                ? '#603721'
                : '#f0e3ce'
            : canvas
              ? v > 0.63
                ? '#b58154'
                : '#fae9ce'
              : v > 0.52
                ? '#cfae86'
                : v > 0.33 && v < 0.46
                  ? '#dcc5a4'
                  : '#f4dfbd',
        ),
      'leather',
      true,
    );
    function top(u, v) {
      const a = u * turn,
        c = curve(cos(a));
      const f = sin(PI * 0.5 * v),
        k = 0.98 * cos(PI * 0.5 * v);
      const z = 38 - 34 * f + 135 * c * k;
      const y = 1456 - (105 - 56 * soft((z - 12) / 115)) * f - 10 * soft((z - 125) / 50);
      return local((71 + 5 * c) * curve(sin(a)) * k, y, z);
    }
    grid(
      64,
      32,
      top,
      cut
        ? upper
        : canvas
          ? '#e6c69e'
          : (u, v, p) => col(leather).lerp(col('#2d4764'), soft((-p.z - 59) / 13)),
      canvas || run ? 'fabric' : 'leather',
      true,
      true,
    );
    const line = (pts, r, color, kind = 'leather') =>
      seam(
        pts.map((pt) => local(...pt).toArray()),
        r,
        color,
        kind,
      );
    if (cut) {
      sports({ boot, high, run, upper, local, top, edge, line });
      continue;
    }
    if (canvas) {
      // Vulcanised foxing with a continuous red pinstripe and a raised rubber toe.
      for (const [y, k, r, color] of [
        [1455, 1.012, 2, '#fff1d8'],
        [1461, 1.025, 2.35, '#a63426'],
        [1482, 1.009, 1.35, '#c5a37d'],
      ])
        seam(
          Array.from({ length: 77 }, (_, i) => edge(i / 76, y, k).toArray()),
          r,
          color,
          'leather',
        );
      const cap = (u, v) => {
        const p = top((u - 0.5) * (0.285 - 0.08 * v), v * (0.345 + 0.11 * sin(PI * u)));
        return p.add(V(4 * (u - 0.5), -1.5, 2));
      };
      grid(34, 12, cap, '#fff0da', 'leather', false, true);
      seam(
        Array.from({ length: 31 }, (_, i) => cap(i / 30, 1).toArray()),
        1.8,
        '#bf9c7c',
        'leather',
      );
      egg(local(0, 1365, 34).toArray(), [40, 27, 24], '#edcfab', 'fabric', 24, 16);
      for (const side of sides) {
        for (const k of [0.27, 0.285])
          seam(
            Array.from({ length: 22 }, (_, i) => {
              const t = i / 21;
              return top(side * (k - 0.104 * t), 0.01 + 0.68 * t)
                .add(V(1.8 * side, 0, 0))
                .toArray();
            }),
            1.4,
            '#fff0d0',
            'fabric',
          );
        line(
          [
            [side * 42, 1365, 17],
            [side * 38, 1366, 48],
            [side * 31, 1394, 90],
            [side * 25, 1412, 118],
          ],
          5,
          '#d1aa83',
          'fabric',
        );
        for (let j = 1; j <= 4; j++) {
          const w = 35 - 2 * j,
            y = 1357 + 14 * j,
            z = 44 + 16 * j;
          egg(local(side * w, y, z).toArray(), [7.5, 5.7, 6.2], '#a57745', 'metal', 12, 8);
          line(
            [
              [side * w, y - 2, z],
              [side * w * 0.53, y - 9, z + 7],
              [0, y - 8, z + 9],
              [-side * w * 0.53, y - 6, z + 10],
              [-side * (w - 1), y, z + 4],
            ],
            4.1,
            '#fff4da',
            'fabric',
          );
        }
        line(
          [
            [0, 1360, 62],
            [side * 30, 1348, 59],
            [side * 50, 1351, 61],
            [side * 39, 1362, 63],
            [0, 1360, 62],
            [side * 27, 1372, 74],
            [side * 48, 1382, 65],
          ],
          3.3,
          '#fff4da',
          'fabric',
        );
      }
      egg(local(0, 1360, 62).toArray(), [8, 7, 6], '#fff4da', 'fabric', 12, 8);
      continue;
    }
    egg(local(0, 1364, original ? 45 : 36).toArray(), [43, 31, 23], leather, 'leather', 26, 16);
    for (const sign of sides) {
      const stripe = (u, v) => {
        const point = top(sign * (0.185 + 0.05 * u - 0.064 * v), v * 0.7);
        point.x += 2 * sign;
        return point;
      };
      grid(9, 16, stripe, navy, 'leather', false, sign > 0);
      const border = Array.from({ length: 15 }, (_, j) => stripe(0, j / 14).toArray());
      seam(border, 1.65, '#d7c2a3', 'leather');
      line(
        [
          [sign * 42, 1363, 19],
          [sign * 37, 1367, 52],
          [sign * 31, 1394, 89],
          [sign * 25, 1412, 117],
        ],
        4.5,
        '#dbc6aa',
      );
    }
    // Cross-laces in navy, inset perforations and welt.
    for (let j = original ? 0 : 1; j < 5; j++) {
      const w = 34 - 2 * j,
        z = 44 + 16 * j,
        y = 1349 + 14 * j;
      line(
        [
          [-w, y + 7, z],
          [-w * 0.6, y + 1, z + 5],
          [0, y + 2, z + 8],
          [w * 0.6, y + 4, z + 6],
          [w, y + 10, z + 3],
        ],
        5,
        navy,
        'fabric',
      );
      for (let a of sides) egg(local(a * w, y + 9, z).toArray(), [6.3, 3, 5.7], '#594a39', 'metal', 10, 6);
    }
    for (let j = 0; j < 3; j++)
      for (let k = -2; k <= 2; k++) {
        const p = top(0.022 * k, 0.26 + j * 0.057);
        egg(p.toArray(), [1.9, 1.85, 1.85], '#ab916e', 'leather', 8, 5);
      }
    seam(
      Array.from({ length: 41 }, (_, i) => edge(i / 40, 1453, 1.008).toArray()),
      2,
      '#fbefd9',
      'leather',
    );
  }
}
function sports({ boot, high, run, upper, local, top, edge, line }) {
  const piping = (path, r, c, kind) => seam(path, r, c, kind, { steps: path.length, n: 6 });
  const cream = '#fff0d7',
    lace = boot ? '#523423' : cream,
    trim = run ? '#445265' : boot ? '#774429' : cream;
  const chain = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n).toArray());
  for (const y of [1454, 1464, 1483])
    piping(
      chain(72, (u) => edge(u, y, y === 1464 ? 1.026 : 1.013)),
      1.7,
      boot ? '#c38a4e' : y === 1464 ? '#464551' : cream,
      'leather',
    );
  if (!run) {
    const ring = (u, v) => {
      const a = u * turn,
        r = 1 + 0.09 * cos(v * turn) - 0.05 * v;
      return local(
        53 * r * sin(a),
        1395 - 48 * v - 3 * cos(a) + 13 * v * soft((0.65 - cos(a)) * 1.5),
        -7 + 61 * r * cos(a),
      );
    };
    grid(48, 18, ring, upper, 'leather', true, true);
    for (const v of [0, 0.82, 1])
      piping(
        chain(48, (u) => ring(u, v)),
        v === 1 ? 6 : 1.7,
        v === 1 && boot ? '#633f32' : v === 1 ? upper : trim,
        'leather',
      );
    for (const d of sides) {
      line(
        [
          [48 * d, 1374, -15],
          [55 * d, 1374, 17],
          [59 * d, 1411, 42],
          [69 * d, 1454, 40],
        ],
        1.9,
        boot ? '#edb76b' : cream,
      );
      if (high) {
        egg(local(d * 53, 1372, -8).toArray(), [6, 11, 11], cream, 'leather');
        egg(local(d * 58, 1372, -8).toArray(), [4, 9, 9], '#ac5338', 'leather');
      }
    }
  }
  egg(local(0, run ? 1368 : 1370, 40).toArray(), [42, run ? 30 : 28, 23], upper, 'fabric', 24, 16);
  const toe = (u, v) =>
    top((u - 0.5) * (0.316 - 0.087 * v), v * (0.334 + 0.085 * sin(PI * u))).add(V(5 * (u - 0.5), -2, 2));
  grid(32, 16, toe, high ? cream : run ? '#a7adb2' : '#ae642e', 'leather', false, true);
  piping(
    chain(36, (u) => toe(u, 1)),
    1.9,
    trim,
    'leather',
  );
  for (const d of sides) {
    line(
      [
        [d * 36, run ? 1365 : 1349, 38],
        [d * 38, 1371, 59],
        [d * 30, 1397, 94],
        [d * 27, 1414, 115],
      ],
      5,
      boot ? '#91532d' : trim,
    );
    if (run)
      for (const k of [0, 0.062]) {
        const overlay = (u, v) =>
          top(d * (0.17 + k + 0.037 * u + 0.06 * v), 0.04 + 0.54 * v).add(V(3 * d, 0, 0));
        grid(9, 16, overlay, k ? cream : '#cf7f44', 'leather', false, d > 0);
      }
  }
  for (let i = run ? 1 : 0; i <= 4; i++) {
    const z = 44 + 16 * i,
      y = 1355 + 14 * i,
      w = 36 - 2 * i;
    for (const s of sides) {
      egg(local(s * w, y + 4, z + 3).toArray(), [6, 6, 5], boot ? '#e7b361' : '#5b5853', 'metal', 12, 8);
      line(
        [
          [s * w, y + 4, z + 3],
          [s * w * 0.57, y - 4, z + 9],
          [0, y + 1, z + 12],
          [-s * w * 0.7, y + 9, z + 14],
          [-s * (w - 1), y + 14, z + 12],
        ],
        3.4,
        lace,
        'fabric',
      );
    }
  }
}
