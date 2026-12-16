import {
  part,
  egg,
  grid,
  seam,
  loft,
  sweep,
  sides,
  interp,
  V,
  cos,
  sin,
  abs,
  sqrt,
  pow,
  sat,
  soft,
  bell,
  col,
  turn,
  PI,
} from './shapes.mjs';

// y, horizontal radius, depth radius and depth offset of each facial section.
const skull = [
  [83, 1, 1, -15],
  [95, 61, 56, -15],
  [125, 104, 97, -16],
  [169, 130, 126, -18],
  [217, 144, 141, -20],
  [270, 146, 144, -19],
  [318, 139, 139, -14],
  [355, 129, 127, -5],
  [384, 114, 108, 9],
  [405, 94, 86, 24],
  [424, 67, 66, 36],
  [438, 37, 43, 49],
  [444, 16, 22, 57],
  [445, 1, 1, 58],
];
function profile(y) {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 14; i++) {
    const t = (lo + hi) * 0.5;
    if (interp(skull, t)[0] < y) lo = t;
    else hi = t;
  }
  return interp(skull, (lo + hi) * 0.5);
}
let refined = false,
  braid = false;
function features(x, y) {
  const a = abs(x);
  const g = (cx, cy, w, h) => bell(a - cx, w) * bell(y - cy, h);
  const brow = 6 * g(61, 266, 49, 23) - 8 * g(57, 316, 41, 32);
  const nose = 13 * g(0, 336, 14, 40) + 20 * g(0, 365, 19, 12) + 9 * g(16, 366, 8, 8) - 3 * g(12, 371, 4, 3);
  const cheek = 8 * g(78, 352, 38, 25) + 3 * g(30, 382, 35, 22);
  const lips = 4 * g(0, 392, 41, 9) + 3.5 * g(0, 401, 30, 5) - 2 * g(44, 388, 7, 6) + 6 * g(0, 425, 43, 14);
  if (refined) {
    if (braid) {
      const bridge =
        7.5 * g(0, 334, 13, 32) +
        20.6 * g(0, 360, 16.9, 14.8) +
        9.5 * g(13.2, 365, 6.8, 7.4) -
        3.8 * g(10.5, 368, 4, 3.2);
      const cheekbones = 8.6 * g(65, 356, 33, 23) + 4.3 * g(38, 376, 35, 24);
      const bow =
        2.1 * g(8, 388, 21, 5.5) +
        3.55 * g(0, 399, 23, 5.3) -
        0.61 * g(0, 405, 21, 4) -
        2.45 * g(36, 386, 5.7, 5) +
        0.95 * g(44, 382, 9, 9);
      return 0.86 * brow + bridge + cheekbones + bow + 4.2 * g(0, 424, 36, 14);
    }
    // The chestnut portrait has a fuller jaw and a short, rounded nose.
    // Keep the lip centre at the seated rig's cup contact.
    const sockets = 4.7 * g(59, 255, 49, 24) - 6.9 * g(58, 306, 40, 31);
    const bridge =
      9.2 * g(0, 329, 15, 35) +
      21.3 * g(0, 356, 17, 14.5) +
      10 * g(15, 361, 7.5, 8) -
      3.6 * g(11.8, 365, 4.3, 3.4);
    const cheeks = 9.2 * g(72, 348, 34, 26) + 4.1 * g(35, 376, 36, 24);
    const smile =
      1.9 * g(8, 387, 23, 5.6) +
      3.4 * g(0, 398, 26, 5.3) -
      0.66 * g(0, 405, 23, 4) -
      1.75 * g(36, 388, 6.4, 4.7) +
      0.95 * g(45, 384, 10, 10);
    return sockets + bridge + cheeks + smile + 5.1 * g(0, 424, 38, 15);
  }
  return brow + nose + cheek + lips;
}
function front(x, y) {
  const [, rx, rz, z] = profile(y);
  const c = sqrt(Math.max(0, 1 - (x / rx) ** 2));
  return z + rz * pow(c, 0.75) + features(x, y) * soft(c * 1.4);
}
function complexion(u, v, { x, y }) {
  const f = soft(cos(turn * u) * 1.4),
    a = abs(x);
  const g = (cx, cy, w, h) => bell(a - cx, w) * bell(y - cy, h) * f;
  if (refined && !braid)
    return col('#ffc18c')
      .lerp(col('#ff754d'), 0.56 * g(77, 348, 38, 27) + 0.61 * g(0, 361, 23, 15))
      .lerp(col('#bd5430'), 0.29 * g(36, 388, 7, 5) + 0.29 * g(16, 364, 6, 5))
      .lerp(col('#c76a47'), 0.34 * g(59, 289, 39, 27) + 0.2 * g(99, 389, 30, 30))
      .lerp(col('#ffdfbc'), 0.29 * g(0, 324, 10, 28) + 0.26 * g(0, 420, 37, 15))
      .lerp(col('#ee6741'), 0.5 * g(0, 397, 25, 7.3) + 0.23 * g(11, 389, 22, 3.4))
      .lerp(col('#db8159'), 0.45 * soft((y - 408) / 40));
  return col(braid ? '#ffc28d' : '#ffba88')
    .lerp(
      col(braid ? '#fa6946' : '#f67c61'),
      (braid ? 0.76 : 0.68) * g(braid ? 72 : 86, 351, braid ? 35 : 44, 31) +
        (braid ? 0.77 : 0.49) * g(0, 367, 23, 16),
    )
    .lerp(
      col('#c65c34'),
      refined ? (braid ? 0.36 : 0.32) * g(braid ? 35 : 42, 386, 8, 4) + 0.32 * g(18, 368, 6, 5) : 0,
    )
    .lerp(col('#ca7555'), (braid ? 0.28 : 0.53) * g(59, 300, 40, 32) + 0.2 * g(95, 390, 30, 30))
    .lerp(col('#ffdac1'), 0.24 * g(0, 323, 10, 30) + 0.24 * g(0, 418, 35, 14))
    .lerp(
      col(braid ? '#ec5f39' : '#d77254'),
      braid ? 0.92 * g(0, 398, 23, 8.0) + 0.25 * g(11, 390, 16, 3.5) : 0.46 * g(0, 393, 37, 6),
    )
    .lerp(col('#dc855f'), 0.48 * soft((y - 403) / 44));
}

function eyes(s) {
  const cx = s * 58,
    cy = 316;
  // A convex sclera patch rests on the cheek surface. The iris follows its curve.
  function surface(x, y) {
    const radial = ((x - cx) / 33) ** 2 + ((y - cy) / 27.5) ** 2;
    return front(x, y) + 1.4 + 13.5 * (1 - radial);
  }
  const rim = (a, r) => {
    const x = cx + s * 33 * r * cos(a);
    const y = cy + r * (26 * sin(a) - 2 * cos(a));
    return V(x, y, surface(x, y));
  };
  grid(
    60,
    19,
    (u, v) => rim(turn * u, 0.001 + 0.999 * v),
    (u, v, p) => col('#fff6e8').lerp(col('#bb836f'), 0.22 * v * v + 0.24 * soft((cy - p.y) / 27)),
    'eye',
    true,
    s > 0,
  );
  const eyeLine = (start, end, r, shade, offset) => {
    const path = Array.from({ length: 15 }, (_, i) => {
      const { x, y, z } = rim(start + ((end - start) * i) / 14, 1);
      return [x, y, z + offset];
    });
    sweep(path, (t) => 0.12 + r * sin(PI * t) ** 0.55, shade, 'skin', { steps: 33, n: 9 });
  };
  eyeLine(0, PI, 1.65, '#f5b085', 0.3);
  eyeLine(PI, turn, 4.1, '#d4805f', -1);
  eyeLine(PI, turn, 2.45, '#502719', 1.7);
  const ix = s * 52,
    iy = 316;
  grid(
    54,
    22,
    (u, v) => {
      const a = turn * u,
        r = 22.3 * (0.001 + v * 0.999),
        x = ix + r * cos(a),
        y = iy + r * sin(a);
      return V(x, y, surface(x, y) + 0.88 + 0.75 * (1 - v * v));
    },
    (u, v) =>
      col('#1a0c09')
        .lerp(col('#945134'), sat(0.42 + 0.38 * sin(u * turn)) * (0.88 + 0.12 * cos(u * turn * 36)))
        .lerp(col('#1e0f0d'), soft((v - 0.8) / 0.17))
        .lerp(col('#100b0c'), 1 - soft((v - 0.53) / 0.12)),
    'eye',
    true,
    true,
  );
  for (const [dx, dy, r] of [
    [-7, -8, 3.3],
    [7, -5, 1.32],
  ]) {
    egg([ix + dx, iy + dy, surface(ix + dx, iy + dy) + 2], [r, r, 1.3], '#fff8ec', 'glint', 14, 9);
  }
  // Eyebrow width and arch vary independently to avoid an extruded cylinder look.
  const browRows = [
    [18, 251, 4],
    [22, 246, 11],
    [39, 243, 13],
    [64, 244, 11],
    [85, 250, 7],
    [98, 260, 0.5],
  ];
  const samples = Array.from({ length: 37 }, (_, j) => interp(browRows, j / 36));
  grid(
    18,
    36,
    (u, v) => {
      const [a, h, w] = samples[Math.round(v * 36)];
      const x = s * a,
        y = h - w * sin(turn * u);
      return V(x, y, front(x, y) + 1 + 5 * cos(turn * u));
    },
    (u, v) => col('#44241b').multiplyScalar(0.9 + 0.12 * sin(27 * PI * v)),
    'hair',
    true,
    s < 0,
  );
}

export function face(original, sideBraid = false) {
  braid = sideBraid;
  refined = !original;
  if (braid) {
    // Independent cheek and jaw profiles for the narrow face framed by the plait.
    const width = [1, 43, 82, 106, 116, 116, 110, 106, 99, 83, 56, 30, 12, 1];
    skull.forEach((row, i) => {
      row[0] = [139, 148, 161, 184][i] ?? row[0];
      row[1] = width[i];
      row[2] *= 0.92;
      row[3] += row[0] > 300 ? 7 : 3;
    });
  } else if (!original) {
    const width = [1, 56, 96, 120, 132, 132, 125, 118, 106, 88, 61, 33, 14, 1];
    skull.forEach((row, i) => {
      row[1] = width[i];
    });
  }
  part('Head');
  const rings = Array.from({ length: 135 }, (_, i) => interp(skull, i / 134));
  grid(
    168,
    134,
    (u, v) => {
      const [y, rx, rz, z] = rings[Math.round(v * 134)],
        c = cos(u * turn),
        x = rx * sin(u * turn);
      return V(x, y, z + (c > 0 ? rz * pow(c, 0.75) + features(x, y) * soft(c * 1.4) : rz * c));
    },
    complexion,
    'skin',
    true,
  );
  for (const s of sides) {
    if (original) {
      eyes(s);
      egg([138 * s, 329, -9], [34, 48, 24], '#f8a575', 'skin', 32, 24, s * 0.33);
      egg([145 * s, 327, 10], [20, 29, 7], '#df7954', 'skin', 24, 18, s * 0.32);
      const ear = [
        [132, 312, 15],
        [141, 304, 17],
        [155, 306, 17],
        [161, 322, 15],
        [153, 344, 14],
        [144, 351, 12],
      ];
      sweep(
        ear.map(([x, y, z]) => [s * x, y, z]),
        (t) => 1 + 6 * sin(t * PI) ** 0.6,
        '#ffb483',
        'skin',
      );
      egg([135 * s, 336, 16], [10, 12, 7], '#fba676');
    }
    const x = (braid ? 10 : 12) * s,
      y = braid ? 368 : original ? 370 : 365;
    egg(
      [x, y, front(x, y) + 0.45],
      braid ? [2.87, 1.46, 1] : original ? [3.45, 1.55, 1.2] : [3.15, 1.45, 1.05],
      braid ? '#b55735' : original ? '#ac553c' : '#ba5732',
      'skin',
      16,
      10,
      s * 0.09,
    );
  }
  // The refined portraits have a sculpted lower lip.
  const mouth = original
    ? [
        [395, 2.15, '#f8a47f'],
        [392.5, 1.59, '#a64b30'],
      ]
    : braid
      ? [[393.8, 1.44, '#a74622']]
      : [[392.5, 1.12, '#ac4628']];
  for (const [h, r, c] of mouth) {
    const path = Array.from({ length: 17 }, (_, i) => {
      const x = (braid ? 36 : original ? 45 : 36) * (i / 8 - 1),
        y = braid
          ? h - 5.4 * (x / 36) ** 2 - 2.1 * (x / 36) ** 6 + 0.44 * bell(x, 4.5) + (0.53 * x) / 36
          : original
            ? h - 8 * (x / 45) ** 2
            : h - 3.45 * (x / 36) ** 2 - 0.72 * (x / 36) ** 4 + 0.22 * bell(x, 6) - (0.42 * x) / 36;
      return [x, y, front(x, y) + 0.4];
    });
    sweep(path, (t) => 0.22 + r * sin(PI * t) ** 0.55, c, 'skin', { steps: 34 });
  }
  for (const s of sides)
    if (original)
      egg([44 * s, 385, front(44 * s, 385) + 0.4], [1, 1.6, 1.15], '#ad513a', 'skin', 10, 7, s * 0.52);
  part('Body');
  loft(
    [
      [braid ? 314 : 369, braid ? 46 : 54, 56, 0, -2],
      [braid ? 398 : 425, braid ? 38 : original ? 49 : 43, braid ? 41 : 50, 0, 0],
      [472, braid ? 47 : original ? 52 : 44, braid ? 51 : 58, 0, 0],
      [518, 65, 65, 0, 0],
    ],
    (u, v) => col('#ffb889').lerp(col('#ca704f'), 0.52 * bell(v - 0.4, 0.28)),
    'skin',
    40,
    20,
  );
}
