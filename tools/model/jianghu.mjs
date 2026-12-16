// Pine and cranes. Cut in front-elevation mm. The chest, set-in sleeves and
// cuffs use the production shoulder pattern. All sewn details are geometry.
import { setYoke } from './jianghu-yoke.mjs';
import { pullover } from './autumn.mjs';
import { trousers } from './wardrobe.mjs';
import {
  part,
  grid,
  loft,
  sweep,
  egg,
  interp,
  V,
  turn,
  sides,
  sin,
  cos,
  bell,
  soft,
  mix,
  col,
  PI,
} from './shapes.mjs';
import { seat, hip, bindHip } from '../motion/seating.mjs';
const pearl = '#fff1dc',
  pine = '#455848',
  charcoal = '#41393e',
  black = '#302933',
  lilac = '#cab1c2',
  wine = '#58334f',
  mulberry = '#653e60',
  silk = '#f2decc';
const seq = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const cord = (p, r, c) => sweep(p, r, c, 'fabric', { n: 7, steps: Math.max(p.length, 12) });
const xyz = (p) => p.toArray();
const stitch = (n, fn, r, c) =>
  cord(
    seq(n, (t) => xyz(fn(t))),
    r,
    c,
  );
const fine = (c, u, v) =>
  col(c).multiplyScalar(0.985 + 0.025 * cos(111 * u + 2.8 * sin(14 * v)) + 0.012 * sin(70 * v + u * 6));

function bamboo(pt, scale, c) {
  const at = (x, y, z = 1) => pt(x * scale, y * scale, z);
  for (const [ex, ey, k] of [
    [-72, 106, 1],
    [-9, 54, 0.55],
  ]) {
    const stem = (t) => [ex * t - 9 * sin(t * PI) * k, ey * t];
    stitch(24, (t) => at(...stem(t)), 1 * k, c);
    for (const [i, dx, dy] of [
      [0.18, -26, -2],
      [0.28, -30, 15],
      [0.28, 6, 31],
      [0.5, -31, 8],
      [0.51, 2, 36],
      [0.68, 14, 27],
      [0.81, -26, 26],
      [0.83, -4, 32],
    ]) {
      if (k < 1 && i > 0.6) continue;
      const [x, y] = stem(i);
      grid(
        5,
        12,
        (u, t) => {
          const w = (u - 0.5) * 0.08 + (u - 0.5) * 7.8 * k * Math.pow(Math.max(0, sin(PI * t)), 0.92);
          return at(
            x + k * (t * dx - 4 * sin(t * PI)) + (dy * w) / 30,
            y + k * (dy * t - 4 * sin(t * PI)) - (dx * w) / 30,
            1 + 0.8 * sin(PI * u) * sin(PI * t),
          );
        },
        (u, t) => col(c).multiplyScalar(0.87 + 0.2 * u + 0.13 * t),
        'fabric',
      );
    }
  }
}
function belt(x, y, c) {
  // Folded, asymmetric knot with two loops and a turn of ribbon over the centre.
  for (const s of sides) {
    const at = (u, t) => {
      const f = sin(PI * t),
        v = (u - 0.5) * (21 + 17 * f);
      const dx = s * (37 * f + 4 * t + 9 * sin(turn * t)) - s * 0.73 * v;
      return V(
        x + dx,
        y + (s === 1 ? 45 : 51) * f + 6 * t + 0.64 * v,
        117 - 0.52 * dx + 11 * sin(turn * t) + 5 * f + 3 * sin(PI * u),
      );
    };
    grid(16, 41, at, (u, t) => fine(c, u * 0.1, t), 'fabric', false, s < 0);
    for (const u of [0.01, 0.99]) stitch(38, (t) => at(u, t), 1.05, '#8c5a7b');
  }
  egg([x, y, 112], [17, 16, 18], c, 'fabric', 24, 14, -0.34);
}
function sleeve(s, p, a, t, female) {
  const r = Math.max(0, (t - 0.336) / 0.664);
  const [y, w, d, x, z] = interp(
    [
      [642, 54, 72, 177, 3],
      [674, 55, 66, 184, 5],
      [707, 59, 61, 189, 7],
      [734, 64, 60, 193, 10],
      [756, 68, 58, 196, 12],
      [777, 70, 57, 198, 13],
      [792, 63, 53, 199, 15],
      [801, 51, 48, 199, 17],
      [806, 39, 39, 199, 17],
      [808, 32, 31, 199, 17],
    ],
    r,
  );
  // Bias-cut drape. Fan folds travel diagonally from the gathered wrist.
  // The inside of the elbow needs less ease than the outside on flexion.
  const gathered = soft((y - 672) / 126) * (1 - soft((y - 789) / 19));
  const u = s * Math.sin(a),
    held = Math.max(0, Math.cos(a) * 0.87 - u * 0.47);
  const fold = (a0, h, slant) => bell(y - h + slant * u - 6 * Math.cos(a + a0), 9);
  const ease =
    gathered *
    (2.25 * Math.cos(5 * a + 0.026 * y) +
      3.3 * Math.sin(4 * a - 0.023 * y + 0.6 * s) +
      1.15 * Math.sin(9 * a + 0.014 * y) +
      (female ? 3.2 : 1.2) -
      held * 7);
  const ripple = 4.35 * fold(0.4, 777, 12) - 3.1 * fold(0.45, 765, 12) + 2.65 * fold(1, 736, -14);
  const drape = 1.6 * Math.sin(3 * a + 0.03 * y) + 2.4 * Math.cos(a * 2 + s * 0.3);
  return V(
    x * s + (w + ease + ripple) * sin(a),
    y + gathered * (drape + 3 * u),
    z + (d + ease + ripple) * cos(a),
  );
}
// A curved silver ruyi pin follows the sweep of the straight fringe.
export function cloudPin() {
  part('Pin');
  const pt = (x, h, d = 0) => [
    x,
    1492 - h,
    114 - 0.75 * (x - 113) - 0.01 * (x - 126) ** 2 - 0.25 * (h - 1241) + d,
  ];
  const wire = (path, r = 2.2, d = 1) =>
    sweep(
      path.map(([x, y]) => pt(x, y, d)),
      r,
      '#ede0ca',
      'metal',
      { n: 10, steps: 32 },
    );
  wire(
    [
      [90, 1237],
      [104, 1237],
      [119, 1240],
      [133, 1244],
      [147, 1249],
    ],
    1.8,
    -0.9,
  );
  wire(
    [
      [101, 1237],
      [112, 1242],
      [112, 1249],
      [106, 1250],
      [105, 1246],
      [112, 1244],
      [119, 1248],
      [118, 1257],
      [123, 1264],
      [131, 1264],
      [132, 1258],
      [127, 1255],
      [125, 1259],
    ],
    2.3,
    1.6,
  );
  wire(
    [
      [112, 1238],
      [121, 1240],
      [129, 1249],
      [134, 1250],
      [137, 1245],
      [143, 1246],
      [147, 1255],
      [142, 1260],
      [137, 1256],
      [141, 1253],
    ],
    2.3,
    2.8,
  );
  egg(pt(128, 1250, 4), [3.7, 3.7, 3.7], '#ffecd8', 'metal', 16, 12);
}
export function travelCoat(female) {
  const fabric = female ? lilac : charcoal;
  const pattern = [
    [470, 42, 43],
    [487, 105, 76],
    [526, 161, 96],
    [564, 171, 111],
    [602, 161, 111],
    [654, 143, 106],
    [692, 128, 97],
    [730, 125, 94],
    ...(female
      ? [
          [769, 147, 111],
          [797, 159, 128],
          [830, 167, 138],
          [848, 170, 140],
          [851, 132, 101],
          [853, 1, 1],
        ]
      : [
          [752, 129, 97],
          [777, 129, 96],
          [798, 124, 90],
          [822, 111, 76],
          [840, 94, 67],
          [850, 58, 50],
          [852, 1, 1],
        ]),
  ];
  function trim(pin) {
    // Broad continuous cross collar. Inset lapel disappears under the overlap.
    const lapel = female ? '#bc9eb5' : '#453e42';
    const hue = (t) => col(pearl).lerp(col(lapel), soft((t - 0.575) / 0.08));
    for (const s of sides) {
      const outer = s === 1;
      const end = outer ? (female ? 724 : 671) : 548;
      const at = (u, t) => {
        const h = mix(451, end, t),
          w = female ? 48 : 65;
        const dx = w * (u - 0.5);
        const x = s * (54 - (h - 451) * 0.642 + dx * (0.14 + 0.86 * soft((h - 454) / 84)));
        const y = h + dx * (0.67 - 0.19 * soft((h - 455) / 76)) * soft((h - 450) / 59);
        const p = V(
          ...pin(
            Math.max(-134, Math.min(134, x)),
            Math.max(490, y),
            (outer ? 10 : 3) -
              12 * soft((h - 674) / 35) +
              1.5 * sin(u * PI) -
              (female ? 0 : 16 * soft((-x - 51) / 18)),
          ),
        );
        const roll = soft((h - 455) / 68);
        return V(
          mix(s * (37 + dx * 0.18), p.x, soft((h - 451) / 46)),
          mix(y + 15 * (1 - roll), p.y, roll),
          mix(17 + 1.15 * (h - 451) - dx * 0.2, p.z, roll),
        );
      };
      grid(
        40,
        75,
        at,
        (u, t) => fine(u < 0.225 ? (female ? wine : hue(t)) : lapel, u * 0.11, t),
        'fabric',
        false,
        s < 0,
      );
      for (const u of [0.005, 0.221, 0.31, 0.91, 0.991])
        stitch(52, (t) => at(u, t), u === 0.91 ? 0.72 : 1.35, u < 0.23 && female ? wine : lapel);
    }
    // Layered ivory inner collar, following the curve of the neckline.
    for (const s of sides) {
      const edge = (u, t) => {
        const [x, y, z] = interp(
          [
            [35, 467, -17],
            [43, 450, 12],
            [41, 455, 34],
            [32, 469, 55],
            [16, 486, 72],
            [2, 500, 82],
            [-11, s === 1 ? 516 : 508, s === 1 ? 88 : 71],
            [-20, 534, 75],
          ],
          t,
        );
        const w = (u - 0.5) * 17;
        return V(
          s * (x + w * 0.76 * soft(t / 0.35)),
          y + w * 0.61,
          z + 2 * sin(u * PI) + (s === 1 ? 4 : 0) + w * 0.13,
        );
      };
      grid(12, 24, edge, (u, v) => fine(pearl, u * 0.1, v), 'fabric', false, s < 0);
      for (const u of [0.05, 0.92]) stitch(38, (t) => edge(u, t), 0.63, '#dfc9b0');
    }
    // The sash is built in three actual rounded layers with crossing folds.
    const h = female ? 685 : 701;
    // Under-sash keeps the three bias strips closed on the back and sides.
    loft(
      [
        [h - 4, 135, 108],
        [h + 8, 137, 111],
        [h + 32, 137, 110],
        [h + 51, 137, 111],
        [h + 60, 134, 108],
      ],
      female ? wine : black,
      'fabric',
      88,
      10,
    );
    for (let row = 0; row < 3; row++) {
      const start = h + row * 22;
      loft(
        [
          [start - 11, -14],
          [start - 13, 0],
          [start - 10, 4],
          [start - 3, 7],
          [start + 11, 8],
          [start + 20, 6],
          [start + 22, 0],
          [start + 19, -13],
        ].map(([y, d]) => [y, (female ? 138 : 134) + d, 110 + d]),
        (u, v) => fine(female ? wine : black, u, v).multiplyScalar(0.93 + 0.13 * sin(PI * v)),
        'fabric',
        114,
        14,
        (p, a, t) => {
          p.y += sin(a) * [8, -12, 7][row] + sin(3 * a + row * 1.7) * 4 + 1.6 * sin(t * PI * 2 + a * 4);
          p.z += 1.9 * cos(2 * a + row);
          return p;
        },
      );
    }
    if (female) {
      // Pleated peplum, one soft ivory line above the folded hem.
      for (const s of sides) {
        const fold = (u, t) => {
          const x = s * (77 + u * 51) * (1 + t * 0.094);
          return V(...pin(x, 740 + 100 * t, 1.3 + (1 - u) * 2.5 + t * (2 + 2 * cos(u * PI * 4))));
        };
        grid(24, 27, fold, (u, t) => fine(fabric, u * 0.4, t), 'fabric', false, s < 0);
        for (const u of [0, 1])
          grid(
            2,
            26,
            (v, t) => fold(u, t).add(V(0, 0, -11 * v)),
            fabric,
            'fabric',
            false,
            (u === 0) !== s < 0,
          );
      }
      const top = (x, y, z) => V(...pin(115 + x, 516 + y, z + 2));
      bamboo(top, 1.05, '#67435e');
      stitch(38, (t) => V(...pin((t - 0.5) * 282, 834, 3)), 1.13, '#c6a88f');
      belt(82, 718, mulberry);
    } else {
      // The vest is cut on the continuous sleeve and torso surface.
      // The braided cord turns around the sash instead of tracing a flat arc.
      for (const s of sides) {
        const path = (t) =>
          V(
            90 + s * 8.4 * sin(turn * t),
            760 + 10.3 * cos(turn * t),
            108 + 3.1 * sin(2 * turn * t) - s * 4 * sin(turn * t),
          );
        stitch(35, path, 2.75, '#b55434');
        stitch(35, (t) => path(t).add(V(4 * s, 0, -0.5)), 1.54, '#9f3d2a');
      }
      stitch(
        56,
        (t) => {
          const a = mix(-1.24, 0.9, t);
          return V(143 * sin(a), 742 + 19 * t + 6 * sin(PI * t), 122 * cos(a) + 9 * soft((t - 0.42) / 0.49));
        },
        2.46,
        '#af4a2e',
      );
      stitch(15, (t) => V(89 + 2 * sin(t * PI), 752 + 20 * t, 90 + 22 * t), 3, '#ab462b');
    }
  }
  pullover({
    pattern,
    body: fabric,
    trim,
    finishShell: female ? undefined : setYoke,
    collar() {
      loft(
        [
          [441, 40, 42],
          [442, 46, 47],
          [447, 50, 49],
          [458, 53, 56],
          [474, 58, 67],
          [493, 60, 78],
          [517, 69, 82],
        ],
        (u, v) => col(v < 0.29 ? pearl : female ? wine : charcoal),
        'fabric',
        92,
        20,
        (p, a, v) => {
          const f = Math.max(0, cos(a));
          p.y += f ** 1.9 * (47 - 6 * soft(v));
          p.z += 4 * f * f;
          return p;
        },
      );
    },
    sleeveShape: (s, p, a, t) => sleeve(s, p, a, t, female),
    cuff(s) {
      const dark = female ? wine : '#372e34';
      const cuffRows = [
        [786, 37],
        [794, 46],
        [816, 46],
        [832, 42],
        [858, 40],
        [877, 41],
        [884, 39],
        [888, 29],
        [888, 26],
      ].map(([y, w]) => [y, w, w + 2, s * (199 + (y - 804) * 0.059), 16 + (y - 804) * 0.116]);
      // The ties follow the tapered cuff, even where they cross diagonally.
      function at(a, h, rise) {
        let lo = 0,
          hi = 0.761;
        for (let i = 0; i < 12; i++) {
          const mid = (lo + hi) / 2;
          if (interp(cuffRows, mid)[0] < h) lo = mid;
          else hi = mid;
        }
        const [, w, d, x, z] = interp(cuffRows, (lo + hi) / 2);
        return V(x + (w + rise) * sin(a), h, z + (d + rise) * cos(a));
      }
      loft(
        cuffRows,
        (u, t) => fine(female && t < 0.36 ? lilac : female && t > 0.75 ? pearl : dark, u, t),
        'fabric',
        68,
        37,
      );
      for (const [i, y] of [810, 828, 850, 869, 880].entries()) {
        const slant = i === 1 ? (female ? 6 : 11) : i === 2 ? (female ? -8 : -14) : 2;
        const a = (u, t) =>
          at(
            turn * u,
            y + slant * s * sin(turn * u) + (t - 0.5) * (i === 4 ? 5 : 11),
            -0.7 + (i === 1 ? 3.15 : 2.5) * soft(Math.min(t, 1 - t) * 6),
          );
        grid(
          68,
          6,
          a,
          (u, v) =>
            col(female && i === 0 ? lilac : female ? '#714562' : '#51474c').multiplyScalar(
              0.84 + 0.16 * sin(PI * v),
            ),
          'fabric',
          true,
        );
        if (i === 0 || i === 3)
          stitch(70, (u) => a(u, 0.78), 0.78, female ? (i === 0 ? '#d4bbc6' : '#a87890') : '#685853');
      }
    },
  });
}
// Centre box pleat and side knife pleats are drafted against the same
// horizontal sections in standing and seated coordinates. In the seated
// take the waist stays above the cushion, the skirt rests across both knees.
// Cross-sections from waistband to floor. Each row describes the width,
// depth at back / side / front and height at back / side / front, in mm.
// Pleats are compressed between thigh and seat and open below the knee.
const lap = [
  [130, -99, 0, 101, 619, 619, 619],
  [145, -109, 3, 113, 573, 574, 575],
  [156, -114, 12, 150, 519, 519, 531],
  [166, -103, 31, 224, 448, 469, 517],
  [174, -72, 73, 300, 380, 433, 508],
  [179, -27, 105, 337, seat, 404, 487],
  [180, 18, 159, 359, seat, 390, 446],
  [181, 64, 190, 368, seat, 369, 395],
  [184, 118, 219, 373, 339, 345, 341],
  [190, 133, 235, 380, 298, 295, 288],
  [197, 134, 241, 389, 250, 246, 238],
  [209, 127, 245, 398, 204, 200, 188],
  [220, 120, 249, 410, 166, 159, 143],
];
function acrossLap(a, t, offset, flat, female) {
  const u = 12 * t;
  const [width, back, side, face, low, mid, high] = interp(lap, t);
  const x = sin(a),
    c = cos(a),
    lateral = Math.abs(x);
  const front = Math.max(0, c),
    backWeight = Math.max(0, -c);
  const hipLoad = soft((u - 1) / 2) * (1 - soft((u - 6.5) / 3));
  // Flatten the lap across the knees. The fabric falls beside both knees
  // before it turns under the chair edge, instead of forming an S-tube.
  const spread = 1 + hipLoad * 0.78;
  const blend = (v) => 1 - (1 - v) ** spread;
  const faceY = blend(front);
  const pool = female ? bell(u - 7.9, 2.2) : 0;
  const axisY = mix(mix(mid - 32 * pool, low, blend(backWeight)), high, faceY);
  const axisZ = mix(mix(side - 36 * pool, back, blend(backWeight)), face, blend(front));
  const lower = soft((u - 4.9) / 6);
  const breadth = width + (female ? 0 : 5) * hipLoad + (female ? 14 * bell(u - 8.2, 3) : 0);
  const pressed = soft((u - 1.1) / 2.3) * (1 - soft((u - 6.5) / 3.1));
  // The fold crests splay out from the compressed hip, fading smoothly
  // beneath the thigh instead of marching through the seat at full depth.
  const phase = 36 * a + 1.22 * sin(5 * a + 0.32) + 0.27 * sin(9 * a) + 0.48 * lower * sin(3 * a);
  const crest = cos(phase) + 0.21 * sin(phase * 2);
  const panels = soft((lateral - 0.33) / 0.23);
  const release = soft((u - 6.4 + 0.5 * sin(3 * a)) / 3.93);
  const pleat = female && !flat ? panels * crest * (0.24 + 7.85 * release + 2.6 * (1 - soft(u / 2))) : 0;
  const weight = soft(u / 2.3);
  const bias = 1.55 * sin(8 * a + 0.46 * u) + 0.82 * cos(5 * a - 0.28 * u);
  const slack = (1.2 * sin(11 * a + u * 0.22) + bias) * weight;
  const pull = axisY - 0.26 * axisZ + 7 * x;
  const tuck = (h, r) => bell(pull - h, r) - 0.69 * bell(pull - h + 1.32 * r, r * 0.85);
  const ease =
    pressed * bell(lateral - 0.93, 0.21) * (3.8 * tuck(389, 14) + 2.55 * tuck(435, 21)) +
    (female ? 1 : 0) *
      panels *
      (4.2 * sin(12 * a + u * 0.26) + 1.3 * sin(16 * a + u * 0.53)) *
      bell(u - 7.2, 2.13);
  const drape = pleat + slack + ease;
  // Stand-off for embroidery, belt ends and the central panel rotates from
  // forward at the waist to upward on the lap and forward again on the shin.
  const tilt = soft((u - 0.7) / 1.9) * (1 - soft((u - 4.1) / 2.4)) * 1.41 * front;
  const D = drape + offset;
  const X = (breadth + D) * x;
  const Z = axisZ + D * c * cos(tilt);
  const offsetY = D * sin(tilt) * front;
  const hem = lower * (4.2 * sin(4 * a + 0.4) + 1.8 * sin(10 * a + 1.3) + pleat * 0.24);
  let Y = axisY + offsetY + hem - (female ? 19 : 0) * (1 - soft(u / 1.8));
  if (Z < 110) Y = Math.max(Y, seat);
  if (u >= 4.9 && u < 7.5 && c < -0.975) Y = seat;
  if (Z > 150) Y = Math.min(Y, 550);
  return V(X, 1492 - (Y + bindHip - hip), Z);
}
function cranes(pt) {
  const stitchColor = '#e1c7b9';
  for (const [x, y, r, s] of [
    [-49, 1117, 1.5, 1],
    [47, 1182, 1.37, -1],
  ]) {
    const map = (u, v, d = 2) => pt(x + u * r * s, y + v * r, d);
    const path = (p, w, c) =>
      cord(
        p.map(([u, v]) => xyz(map(u, v))),
        w,
        c,
      );
    path(
      [
        [-17, 5],
        [-7, 2],
        [1, -1],
        [6, -1],
        [13, -8],
        [21, -7],
      ],
      (t) => [0.8 + 4.3 * bell(t - 0.33, 0.201), 1],
      silk,
    );
    path(
      [
        [20, -7],
        [29, -6],
      ],
      0.76,
      '#c09970',
    );
    for (const sign of sides) {
      path(
        [
          [-10, 3],
          [-28, 9 + 2 * sign],
        ],
        0.58,
        stitchColor,
      );
      for (let i = 0; i < 6; i++) {
        const u = -6 + 2 * i;
        path(
          [
            [u, 0],
            [u - 1, -5],
            [u + 6 * sign, -11],
            [u + (12 + 1.2 * i) * sign, -17 - 1.8 * i + sign * 6],
          ],
          (t) => [0.12 + 1.72 * sin(t * PI), 0.85],
          i % 2 ? silk : '#d0b9b1',
        );
      }
    }
  }
  grid(
    45,
    8,
    (u, v) => pt(21 + v * 19 * cos(u * turn), 1070 + v * 15 * sin(u * turn), 2),
    '#debeae',
    'fabric',
    true,
  );
  for (const [x, h, s, r] of [
    [-107, 1240, 1, 1.19],
    [101, 1277, -1, 1.16],
    [-102, 1293, 1, 0.66],
    [-57, 1314, 1, 0.85],
    [55, 1315, -1, 0.61],
  ]) {
    const curl = [
      [0, 0],
      [14, -2],
      [26, -10],
      [37, -20],
      [58, -26],
      [76, -25],
      [88, -18],
      [90, -10],
      [84, -7],
      [73, -9],
      [72, -15],
      [79, -16],
      [81, -13],
    ];
    for (const d of [0, 4])
      cord(
        curl.map(([u, v]) => xyz(pt(x + s * r * u, h + r * v + d, 2))),
        d ? 0.64 : 1.16,
        stitchColor,
      );
  }
  for (const i of [0, 1, 2])
    stitch(
      62,
      (t) => pt(-97 + 194 * t, 1322 - i * 5 + 3 * sin(t * 19 + i) + i * 2 * cos(t * 17), 2),
      0.86,
      stitchColor,
    );
}
export function travelDrape(female, sit) {
  part('Bottom');
  const start = female ? 787 : 768,
    end = 1340;
  function cloth(a, t, d = 0, flat = false) {
    const x = sin(a),
      z = cos(a);
    const easing = soft((t + 0.05) / 0.26);
    const f =
      female && !flat
        ? (7.9 * cos(36 * a) + 2.6 * sin(72 * a)) * soft((Math.abs(x) - 0.3) / 0.14)
        : 3 * cos(13 * a + t * 0.8) + 1.6 * sin(19 * a - t * 1.3);
    const crease = f * (0.47 + 0.53 * easing);
    const fall = 2 * sin(4 * a + 0.4) + 2.7 * sin(10 * a);
    if (!sit) {
      const w = 137 + 25 * soft(t / 0.44) + (female ? 105 : 88) * Math.max(t, 0) ** (female ? 1.45 : 1.05);
      const depth = (female ? 98 : 106) + 19 * soft(t / 0.37) + 43 * t;
      return V(
        (w + crease + d) * x,
        mix(start, end, t) + fall * easing - (female ? 16 : 0) * x * x * t ** 2,
        (depth + crease + d) * z,
      );
    }
    return acrossLap(a, t, d, flat, female);
  }
  if (female) {
    grid(
      252,
      88,
      (u, t) => cloth(u * turn, t),
      (u, t) => {
        const a = u * turn;
        const stripe = soft((Math.abs(sin(a)) - 0.32) / 0.096) * soft((0.7 - Math.abs(sin(a))) / 0.12);
        return col('#603753').lerp(col('#c99cbb'), stripe * (0.7 + 0.28 * cos(a * 36)));
      },
      'fabric',
      true,
    );
    const at = (u, t, d = 0) => cloth(0.389 * u, t, (sit ? 4.8 : 10) + d, true);
    grid(
      50,
      84,
      (u, t) => at(2 * u - 1, t * 1.002),
      (u, t) => fine('#683e5c', u, t),
      'fabric',
    );
    for (const u of [-0.984, 0.984]) stitch(72, (t) => at(u, t * 0.985, 1), 1.22, '#825672');
    for (const t of [0.957, 0.97]) stitch(46, (u) => at(2 * u - 1, t, 1.5), 1.22, '#8c5e77');
    cranes((x, h, d) => at(x / 119, (h - start) / (end - start), d));
  } else {
    // Each half of the overcoat has a turned facing. Leave the centre
    // unsewn below the knee to expose the two trouser legs.
    for (const s of sides) {
      const panel = (u, t, d = 0) => {
        const a = s * (0.15 + 0.242 * t + u * (PI - 0.15 - 0.242 * t));
        const span = sit
          ? 0.696 + 0.058 * bell(u, 0.12) - 0.115 * soft((u - 0.5) / 0.5)
          : 0.696 + 0.075 * bell(u, 0.115) - 0.072 * u;
        return cloth(a, span * t, 8 + d + 8 * soft((1 - cos(a)) / 0.6) * soft(t / 0.42), true);
      };
      grid(88, 62, panel, (u, v) => fine(u < 0.048 ? '#485b4c' : pine, u, v), 'fabric', false, s < 0);
      for (const u of [0.002, 0.04]) stitch(71, (t) => panel(u, t, 1.35), 1.48, '#62735d');
      for (const t of [0.952, 0.99]) stitch(94, (u) => panel(u, t, 1.45), 1.2, '#6f795d');
      for (let i = 0; i < 2; i++) {
        const flap = (u, v) =>
          panel(0.32 + 0.27 * u, 0.105 + i * 0.108 + 0.062 * v + 0.064 * u * u, 1 + 5 * v);
        grid(24, 7, flap, (u, v) => fine('#52644f', u, v), 'fabric', false, s < 0);
        stitch(27, (u) => flap(u, 0.88), 0.93, '#73826a');
      }
      if (s > 0) bamboo((x, y, d) => panel(0.242 + x / 452, 0.47 + y / 321, d + 2), 1.15, '#839073');
    }
    grid(48, 48, (u, t) => cloth(mix(-0.59, 0.29, u), t * (0.62 - 0.12 * u), 5, true), charcoal, 'fabric');
    const pad = (x, y, d = 0) =>
      cloth(0.583 + x / 130, (y - start) / 570, (sit ? 10 + 20 * (1 - soft((y - 768) / 92)) : 29) + d, true);
    stitch(18, (t) => pad(0, 766 + 112 * t, 2), 3.2, '#a44b2e');
    egg(xyz(pad(0, 816, 5)), [18, 16, 14], '#adc29f', 'fabric', 22, 14);
    for (const y of [793, 842, 851]) egg(xyz(pad(0, y, 4)), [6, 6, 6], '#ba5739', 'fabric', 14, 8);
    for (let i = -9; i <= 9; i++)
      stitch(
        21,
        (t) => pad(i * (0.81 + t * 0.94), 849 + 85 * t, 4 + 2 * cos(i * 0.33)),
        1.6,
        i % 2 ? '#a7482e' : '#b75b39',
      );
  }
  // Loose sash tails bend onto the lap with the outer panel.
  for (const s of sides) {
    const at = (u, t) => {
      const x = female ? 0.578 - (sit ? 0.008 : 0.055) * soft(t / 0.38) : -0.46;
      const a = x + s * (0.063 + 0.067 * t + 0.03 * sin(t * 4 + s)) + (u - 0.5) * 0.224;
      const h = mix(female ? 721 : 742, female ? (s > 0 ? 1098 : 1050) : s > 0 ? 920 : 966, t);
      const v = (h - start) / (end - start);
      const d =
        (sit ? mix(22, 11, soft(t / 0.55)) : female ? 51 - 23 * soft((t - 0.3) / 0.31) : 26) +
        1.3 * sin(u * PI) +
        1.4 * sin(5 * t);
      if (female) {
        // Tuck the ribbon into the knot, follow the flare of the blouse,
        // then turn it onto the lap with the same slope as the skirt.
        const below = cloth(
          a,
          Math.max(0, v),
          sit ? 5.8 + 3 * bell(v - 0.32, 0.125) + 1.6 * sin(PI * u) : d,
          true,
        );
        if (h > 885) return below;
        const off = (u - 0.5) * 32;
        const [cx, cz] = interp(
          [
            [82, 107],
            [86, 109],
            [88, 116],
            [89, 127],
            [90, 142],
            [90, 153],
          ],
          (h - 720) / 127,
        );
        const dx = s * (7 + 12 * soft(t / 0.34)) + off;
        const waist = V(
          cx + dx,
          h,
          cz - 0.53 * dx + 2.3 * sin(PI * u) + s * 2 - 9 * (sit ? 0 : 1) * soft((h - 784) / 52),
        );
        return waist.lerp(below, soft((h - (sit ? 844 : 837)) / (sit ? 41 : 48)));
      }
      if (v < 0) {
        const p = cloth(a, 0, d, true);
        p.y += v * (end - start);
        p.z -= 21 * (-v / 0.1);
        return p;
      }
      return cloth(a, v, d, true);
    };
    grid(12, 59, at, (u, t) => fine(female ? mulberry : charcoal, u * 0.084, t), 'fabric');
    for (const u of [0.07, 0.93]) stitch(57, (t) => at(u, t), 0.95, female ? '#77485e' : '#423c40');
  }
}
export function travelPants() {
  trousers(false, false, false, {
    shape(leg) {
      for (const row of leg) if (row[0] > 1040) row[1] += bell(row[0] - 1215, 85) * 10;
    },
    paint: (u, t) => fine('#40393e', u, t),
    border(surface, s) {
      loft(
        [
          [1273, 54, 59],
          [1287, 52, 57],
          [1300, 50, 54],
          [1321, 46, 51],
          [1323, 33, 39],
        ].map(([y, w, d]) => [y, w, d, 96 * s, -5]),
        charcoal,
        'fabric',
        52,
        20,
      );
      for (const h of [1279, 1289, 1302])
        stitch(
          60,
          (u) => V(s * 96 + 52 * sin(turn * u), h + 1.3 * cos(turn * u), -5 + 57 * cos(turn * u)),
          2.7,
          '#54464b',
        );
      egg([s * 146, 1299, 12], [8, 8, 9], black, 'fabric', 14, 9);
    },
  });
}
