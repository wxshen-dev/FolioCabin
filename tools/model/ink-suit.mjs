// Two short jackets, cut on the shared millimetre chest and sleeve blocks.
// Stitches sample the draped panel so the embroidery follows both folds and rig.
import { pullover } from './autumn.mjs';
import { trousers } from './wardrobe.mjs';
import {
  V,
  col,
  egg,
  loft,
  grid,
  part,
  sweep,
  seam,
  turn,
  PI,
  sides,
  cos,
  sin,
  soft,
  bell,
} from './shapes.mjs';

const sample = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const cord = (p, r, c, kind = 'fabric') => sweep(p, r, c, kind, { steps: Math.max(p.length, 12), n: 7 });
const gold = '#e2bc78',
  silk = '#ffebc7',
  jade = '#9fcabe';

export function inkSuit(member) {
  const plum = member === '06';
  const dye = plum ? '#b43d2f' : '#21494c',
    binding = plum ? '#76252a' : '#122b34',
    piping = plum ? '#ffcd8c' : '#9eb99f';
  function collar(hem) {
    // Mandarin collar with an ivory underlayer and a curved front notch.
    const edge = (a) => Math.max(0, cos(a)) ** 4;
    const rise = plum ? 459 : 447;
    const bands = [
      [rise + 16, 46, 53],
      [rise - 3, 49, 57],
      [rise - 4, 54, 61],
      [rise - 1, 56, 63],
      [rise + 4, 57, 64],
      [rise + 8, 58, 65],
      [476, 62, 70],
      [490, 76, 81],
      [506, 91, 91],
      [515, 86, 80],
    ];
    const form = (p, a, t) => {
      p.y += edge(a) * (8 + 16 * bell(sin(a) * 56, 10) * (1 - t));
      return p;
    };
    loft(bands, (u, v) => col(v < 0.26 ? silk : v < 0.49 ? binding : dye), 'fabric', 92, 32, form);
    for (const [index, c, r] of [
      [4, piping, 1.55],
      [7, binding, 2.9],
    ]) {
      const [y, w, d] = bands[index];
      cord(
        sample(86, (u) => form(V(w * sin(turn * u), y, d * cos(turn * u)), turn * u, index / 9).toArray()),
        r,
        c,
      );
    }
    // A facing with a woven contrast band instead of a sweater waistband.
    const rows = [
      [813, 163, 122],
      [827, 172, 130],
      [841, 173, 131],
      [857, 170, 129],
      [870, 167, 127],
      [872, 161, 121],
      [871, 133, 109],
    ];
    loft(
      rows,
      (_, v) => col(v > 0.66 ? binding : dye),
      'fabric',
      92,
      21,
      (p, a) => {
        p.y += hem(a);
        return p;
      },
    );
    for (const [y, w, d, c] of [
      [856, 171, 130, piping],
      [865, 169, 129, gold],
    ]) {
      cord(
        sample(98, (u) => [w * sin(turn * u), y + hem(turn * u), d * cos(turn * u)]),
        1.34,
        c,
      );
    }
  }
  function cuff(s) {
    // Returning the cuff to the shared wrist diameter keeps the palm unobstructed.
    const rows = [
      [817, 48, 49],
      [827, 55, 59],
      [838, 55, 59],
      [856, 52, 56],
      [867, 51, 55],
      [871, 47, 51],
      [873, 44, 50],
      [885, 43, 47],
      [891, 36, 40],
    ];
    loft(
      rows.map(([y, w, d]) => [y, w, d, s * 201, 24]),
      (u, v) => col(v > 0.69 ? silk : binding),
      'fabric',
      144,
      24,
    );
    for (const [y, w, d, c] of [
      [846, 54.8, 58.9, piping],
      [858, 52.3, 56.3, gold],
      [865, 51.9, 55.9, piping],
    ]) {
      cord(
        sample(56, (t) => [201 * s + w * sin(turn * t), y, 24 + d * cos(turn * t)]),
        1.65,
        c,
      );
    }
  }
  function trim(pin) {
    const route = (y) => (plum ? 122 * soft((y - 496) / 147) : 0);
    const placket = sample(81, (t) => {
      const y = 493 + 334 * t;
      return pin(route(y), y, 4.4);
    });
    placket.unshift([0, plum ? 480 : 471, 66], [0, 485, 75]);
    sweep(placket, [plum ? 9 : 10, 4], binding, 'fabric', { steps: 108, n: 12 });
    for (const s of sides) {
      cord(
        sample(69, (t) => {
          const y = 497 + 326 * t;
          return pin(route(y) + s * 7.6, y, 7);
        }),
        1.47,
        piping,
      );
    }
    // Turned silk frog buttons, each with two looped halves and a knotted core.
    function frog(x, y, angle, scale) {
      function at(a, b, h = 11) {
        return pin(
          x + scale * (a * cos(angle) - b * sin(angle)),
          y + scale * (a * sin(angle) + b * cos(angle)),
          h,
        );
      }
      for (const s of sides) {
        const stroke = [
          [3, -2],
          [14, -3],
          [24, -8],
          [31, -5],
          [33, 0],
          [28, 5],
          [23, 4],
          [23, -1],
          [26, -2],
        ];
        cord(
          stroke.map(([a, b]) => at(a * s, b)),
          2.45 * scale,
          piping,
        );
        cord(
          [
            [4, 2],
            [13, 3],
            [21, 7],
            [18, 11],
            [12, 10],
            [13, 7],
          ].map(([a, b]) => at(a * s, b)),
          1.95 * scale,
          plum ? silk : jade,
        );
        egg(at(s * 30, -1, 13), [2.8, 2.8, 2.4], gold, 'metal', 10, 7);
      }
      egg(at(0, 0, 14), [6.8, 6, 5.1], plum ? jade : '#dbbb78', 'satin', 16, 9);
    }
    if (plum) {
      for (const [y, a, k] of [
        [518, -0.34, 0.95],
        [557, -0.82, 0.84],
        [599, -0.76, 0.78],
        [652, 0, 0.74],
        [738, 0, 0.73],
      ])
        frog(route(y), y, a, k);
    } else for (const y of [519, 580, 643, 707, 776]) frog(0, y, 0, 1);
    const thread = (points, r, c) =>
      seam(
        points.map(([x, y]) => pin(x, y, 3.1)),
        r,
        c,
        'fabric',
        { n: 6, steps: points.length * 5 },
      );
    const leaf = (x, y, dx, dy, w, c) => {
      const line = sample(7, (t) => pin(x + dx * t, y + dy * t - 3 * sin(PI * t), 3.5));
      sweep(line, (t) => [0.15 + w * sin(PI * t) ** 0.77, 1.35], c, 'fabric', { n: 6, steps: 11 });
    };
    if (plum) {
      thread(
        [
          [-136, 697],
          [-112, 657],
          [-102, 613],
          [-82, 592],
          [-79, 560],
          [-52, 538],
        ],
        2.2,
        '#682631',
      );
      thread(
        [
          [-103, 619],
          [-108, 593],
          [-124, 581],
        ],
        1.7,
        gold,
      );
      thread(
        [
          [-117, 668],
          [-89, 644],
          [-50, 643],
          [-37, 624],
        ],
        1.75,
        gold,
      );
      thread(
        [
          [-80, 585],
          [-60, 570],
          [-41, 568],
        ],
        1.4,
        gold,
      );
      for (const [x, y, dx, dy] of [
        [-104, 621, 21, -8],
        [-78, 568, -12, -19],
        [-67, 642, 24, 9],
        [-109, 651, -20, -14],
        [-51, 640, 12, -21],
      ]) {
        leaf(x, y, dx, dy, 4.3, '#efb47b');
      }
      for (const [x, y, k] of [
        [-83, 588, 1.05],
        [-115, 593, 0.64],
        [-58, 545, 0.74],
        [-50, 572, 0.56],
        [-98, 644, 0.93],
        [-55, 638, 0.61],
        [-116, 674, 0.47],
      ]) {
        for (let i = 0; i < 5; i++) {
          const a = (i * turn) / 5 + 0.01 * y;
          egg(
            pin(x + 8 * k * sin(a), y - 8 * k * cos(a), 5),
            [5.6 * k, 7.8 * k, 2.25],
            i % 2 ? silk : '#ffd8b4',
            'satin',
            10,
            7,
            a,
          );
        }
        egg(pin(x, y, 7), [4 * k, 4 * k, 2.4], gold, 'metal', 10, 7);
      }
    } else {
      // A sparse sprig over the right breast and two inset welt pockets.
      thread(
        [
          [123, 684],
          [105, 648],
          [90, 604],
          [87, 576],
          [70, 541],
        ],
        1.5,
        '#90ac90',
      );
      thread(
        [
          [99, 631],
          [104, 600],
          [119, 569],
        ],
        1.2,
        '#99a988',
      );
      thread(
        [
          [90, 603],
          [75, 589],
          [55, 587],
        ],
        1.1,
        gold,
      );
      for (const [x, y, dx, dy] of [
        [87, 572, 3, -35],
        [80, 562, -26, -16],
        [105, 600, 25, -24],
        [110, 590, 1, -27],
        [72, 588, -28, 18],
        [68, 588, -24, -8],
        [92, 608, -28, 7],
        [91, 610, -14, 27],
        [99, 628, 32, -16],
        [104, 631, 27, 5],
        [95, 617, -32, 21],
      ]) {
        leaf(x, y, dx, dy, 3.8, x % 2 ? '#85a895' : '#c1bc84');
      }
      for (const s of sides) {
        const line = sample(22, (t) => pin(s * (54 + t * 79), 712 - 9 * t, 4));
        sweep(line, [7, 3], binding, 'fabric', { steps: 29 });
        cord(
          sample(22, (t) => pin(s * (54 + t * 79), 707 - 9 * t, 7)),
          1.25,
          piping,
        );
      }
    }
  }
  pullover({ body: dye, collar, cuff, trim });
  pants(plum);
  clothShoes(plum);
}

// Keep the same seat correction, vary the leg below the thigh.
function pants(plum) {
  const wool = plum ? '#efdcb5' : '#535766',
    piping = plum ? '#b78b53' : '#7d8d8c',
    dark = plum ? '#dac39c' : '#343e4c';
  trousers(false, true, plum, {
    shape(rows) {
      if (!plum)
        for (let i = 6; i <= 10; i++) {
          rows[i][1] -= [2, 6, 10, 13, 10][i - 6];
          rows[i][2] -= [0, 3, 11, 15, 12][i - 6];
        }
    },
    fold(p, s, a) {
      const t = soft((p.y - 881) / 130) * (1 - soft((p.y - 1214) / 79));
      const wave = plum ? 3.3 * cos(7 * a + 0.002 * p.y) : 1.6 * sin(6 * a - 0.005 * p.y);
      p.x += t * wave * sin(a);
      p.z += t * wave * cos(a) + 3.6 * bell(p.x - s * 87, 8) * t * soft(p.z / 40);
    },
    paint: (u, t, p) =>
      col(wool).multiplyScalar(1 + 0.048 * bell(p.y - 1030, 120) - 0.042 * bell(p.y - 1198, 56)),
    border(leg, s) {
      const k = plum ? 1 : 0.69;
      const hem = plum ? 1300 : 1317;
      const rows = [
        [-30, 78, 72],
        [-21, 82, 78],
        [-2, 82, 78],
        [3, 81, 77],
        [5, 77, 73],
        [5, 34, 39],
      ];
      loft(
        rows.map(([y, w, d]) => [hem + y, w * k, d * k, s * 96, plum ? 10 : 1]),
        (u, v) => col(v < 0.67 ? (plum ? wool : dark) : dark),
        'fabric',
        72,
        22,
      );
      for (const y of [-16, -9])
        cord(
          sample(60, (u) => [
            s * 96 + 82.6 * k * sin(turn * u),
            hem + y,
            (plum ? 10 : 1) + 78.5 * k * cos(turn * u),
          ]),
          1.25,
          piping,
        );
      for (const d of [0, 1]) {
        const crease = sample(56, (t) =>
          leg(0.5 - s * 0.013 * d, 0.07 + 0.82 * t)
            .add(V(0.8 * s, 0, 0))
            .toArray(),
        );
        cord(crease, d ? 1.1 : 1.55, d ? piping : dark);
      }
      for (const d of sides) {
        seam(
          sample(18, (t) =>
            leg(s * 0.25 + (s < 0 ? 1 : 0) + 0.039 * d, 0.062 + 0.164 * t)
              .add(V(0, 0, 0.75))
              .toArray(),
          ),
          1.5,
          dark,
        );
      }
    },
  });
}

// Low cloth uppers on layered soles. Work on the same turned-out foot as the rig.
export function clothShoes(plum, travel = false) {
  part('Shoes');
  const dye = plum ? (travel ? '#56344a' : '#973334') : travel ? '#3a3335' : '#202529',
    rim = plum ? (travel ? '#362034' : '#df935f') : '#101921';
  const curve = (t) => Math.sign(t) * Math.abs(t) ** 0.82;
  for (const s of sides) {
    const a = 0.27 * s;
    const pt = (x, y, z) => V(96 * s + cos(a) * x + sin(a) * z, y, z * cos(a) - x * sin(a));
    const edge = (u, y, w) => {
      const c = curve(cos(turn * u)),
        z = 35 + 130 * c * w;
      return pt((68 + 4 * c) * curve(sin(turn * u)) * w, y - 9 * soft((z - 108) / 54), z);
    };
    const stack = [
      [1462, 0.9],
      [1463, 1],
      [1466, 1.014],
      [1472, 1.02],
      [1484, 1.02],
      [1487, 1.014],
      [1491, 1.006],
      [1492, 0.961],
      [1492, 0.002],
    ];
    grid(
      78,
      stack.length - 1,
      (u, v) => edge(u, ...stack[Math.round(v * (stack.length - 1))]),
      (u, v) => col(v < 0.16 ? rim : v < 0.62 ? '#f4e4c3' : '#73543c'),
      'leather',
      true,
    );
    for (const [y, c] of [
      [1466, silk],
      [1473, '#ccaf89'],
      [1479, '#c2a281'],
      [1484, '#ead6af'],
    ]) {
      cord(
        sample(70, (u) => edge(u, y, 1.021).toArray()),
        1.05,
        c,
        'leather',
      );
    }
    const upper = (u, v, d = 0) => {
      const f = sin((v * PI) / 2),
        k = cos((v * PI) / 2),
        c = curve(cos(turn * u));
      const z = 35 - 41 * f + 129 * c * k;
      const y = 1466 - (100 - 52 * soft((z - 5) / 128)) * f - 10 * soft((z - 121) / 48);
      return pt((68 + 4 * c) * curve(sin(turn * u)) * k, y - d, z + d * Math.max(0, c));
    };
    grid(76, 44, upper, dye, 'fabric', true, true);
    // Rolled edge around the instep. A darker slipper lining disappears into the ankle.
    loft(
      [
        [1361, 35, 42],
        [1365, 43, 48],
        [1378, 49, 54],
        [1401, 57, 64],
      ].map(([y, w, d]) => [y, w, d, 96 * s, -6]),
      (u, v) => col(v < 0.15 ? rim : dye),
      'fabric',
      66,
      19,
    );
    cord(
      sample(68, (u) => [96 * s + 43 * sin(turn * u), 1365, -6 + 48 * cos(turn * u)]),
      2.4,
      rim,
    );
    if (travel) {
      part('Gaiter');
      const boot = plum ? '#53314a' : '#393438';
      loft(
        [
          [1325, 37, 44],
          [1329, 46, 51],
          [1336, 49, 53],
          [1367, 45, 50],
          [1390, 56, 65],
          [1403, 57, 66],
        ].map(([y, w, d]) => [y, w, d, 96 * s, -6]),
        boot,
        'fabric',
        70,
        18,
      );
      for (const y of plum ? [1330, 1337] : [1330, 1339, 1358, 1367, 1375])
        cord(
          sample(60, (t) => [s * 96 + 48 * sin(turn * t), y + 3 * cos(turn * t), -6 + 53 * cos(turn * t)]),
          2.8,
          plum ? '#764968' : '#504549',
        );
      part('Shoes');
      if (plum)
        for (const sign of sides) {
          const path = [
            [0.01, 0.36],
            [0.052, 0.3],
            [0.09, 0.35],
            [0.085, 0.385],
            [0.048, 0.382],
            [0.056, 0.335],
            [0.069, 0.344],
            [0.092, 0.32],
            [0.138, 0.3],
          ];
          cord(
            path.map(([u, v]) => upper(sign * u, v + (sign * s > 0 ? 0.055 : 0), 4.3).toArray()),
            2.0,
            '#c4a58c',
            'satin',
          );
        }
      else {
        for (const t of [0.57, 0.63])
          cord(
            sample(30, (v) => upper((v - 0.5) * 0.47, t + 0.06 * cos(v * PI), 2).toArray()),
            2.9,
            '#514648',
            'satin',
          );
        part('Gaiter');
        for (const j of [-1, 1])
          cord(
            sample(24, (t) => [s * (146 + 8 * sin(PI * t) + 4 * j * t), 1338 + 35 * t, 7 + 11 * j * t]),
            3.3,
            '#4e4244',
            'fabric',
          );
        egg([s * 143, 1339, 10], [7, 6, 8], '#443935', 'fabric', 12, 9);
        part('Shoes');
      }
    } else if (plum) {
      const stem = sample(15, (t) => upper(s * (-0.096 + 0.178 * t), 0.17 + 0.177 * t, 2).toArray());
      cord(stem, 1.65, gold);
      for (const [x, t, k] of [
        [-0.051, 0.208, 1.23],
        [0.049, 0.31, 0.94],
      ]) {
        for (let i = 0; i < 5; i++) {
          const a = (i * turn) / 5;
          egg(
            upper(s * (x + 0.018 * k * sin(a)), t + 0.035 * k * cos(a), 3.8).toArray(),
            [4.3 * k, 3.3 * k, 4.6 * k],
            silk,
            'fabric',
            9,
            6,
          );
        }
        egg(upper(s * x, t, 5).toArray(), [4, 3, 4], gold, 'metal', 10, 7);
      }
      cord(
        sample(30, (t) => upper((t - 0.5) * 0.36, 0.49 - 0.07 * cos(turn * t), 1.8).toArray()),
        2.45,
        rim,
      );
    } else {
      for (const sign of sides) {
        cord(
          sample(17, (t) => upper(sign * (0.01 + 0.17 * t), 0.35 + 0.128 * t, 1.7).toArray()),
          2.25,
          '#475051',
        );
      }
      cord(
        sample(16, (t) => upper(0, 0.35 + 0.41 * t, 1.7).toArray()),
        2.7,
        '#111718',
      );
      for (const t of [0.465, 0.558]) {
        cord(
          sample(15, (v) => upper(0.146 * (v - 0.5), t, 3).toArray()),
          2.6,
          '#677672',
        );
        egg(upper(0, t, 6).toArray(), [4, 4, 4], jade, 'satin', 10, 6);
      }
    }
  }
}
