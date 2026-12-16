import {
  V,
  part,
  grid,
  seam,
  egg,
  sides,
  loft,
  sweep,
  turn,
  sin,
  cos,
  abs,
  sqrt,
  bell,
  soft,
  sat,
  col,
  PI,
  taper,
  interp,
} from './shapes.mjs';
const blue = '#254367',
  dark = '#1b3353',
  edge = '#345175',
  cream = '#f5d9ae';
const pants = '#594f4c',
  hem = '#514843';
const skin = '#ffb682';
function knit(hex, count) {
  return (u, v) => col(hex).multiplyScalar(0.88 + 0.12 * cos(u * turn * count));
}
function ribbing(count, height) {
  return (p, a) => {
    const lift = cos(a * count) * height;
    p.x += sin(a) * lift;
    p.z += cos(a) * lift;
    return p;
  };
}
function torso(original) {
  part('Top');
  // Cloth folds accumulate above the elastic waistband. The front is flattened
  // slightly so the zip and double pockets can share the same pattern.
  const rows = [
    [477, 52, 46],
    [495, 115, 70],
    [523, 164, 97],
    [565, 177, 112],
    [636, 168, 119],
    [700, 164, 120],
    [763, 168, 124],
    [817, 173, 131],
    [836, 155, 123],
    [844, 141, 116],
    [855, 12, 11],
  ];
  const shell = loft(rows, blue, 'fabric', 94, 54, (p, a, v) => {
    const f = bell(p.y - 781, 65) * sin(a * 11 + v * 15) * 5 + bell(p.y - 632, 97) * cos(a * 7 - v * 7) * 3;
    p.x += sin(a) * f;
    p.z += cos(a) * f * soft(abs(p.x) / 125);
    if (!original && cos(a) > 0) {
      const opening = (1 - soft((p.y - 520) / 23)) * (1 - soft((abs(p.x) - 8) / 63));
      p.z -= 29 * opening;
    }
    return p;
  });
  if (!original) shell.userData.bodice = { columns: 94 };
  loft(
    [
      [829, 146, 119],
      [837, 152, 123],
      [868, 151, 122],
      [878, original ? 145 : 151, original ? 118 : 121],
      [881, original ? 127 : 143, original ? 100 : 107],
    ],
    knit(dark, 86),
    'fabric',
    original ? 172 : 344,
    9,
    original ? undefined : ribbing(86, 0.81),
  );
  // The new inner shirt follows the hood's drape in Blender.
  if (original) {
    loft(
      [
        [475, 51, 55],
        [482, 63, 70],
        [506, 87, 99],
        [531, 87, 110],
        [566, 90, 103],
      ],
      '#fff3dc',
      'fabric',
      40,
      18,
    );
    seam(
      [
        [-64, 477, 44],
        [-43, 491, 76],
        [0, 497, 95],
        [43, 491, 76],
        [64, 477, 44],
      ],
      3,
      '#f6e5c9',
    );
  }
  // Gathered hood, broad at the back, narrowing toward the zipper.
  loft(
    [
      [435, 1, 1, 0, -78],
      [450, 81, 39, 0, -76],
      [489, 133, 70, 0, -76],
      [545, 153, 82, 0, -85],
      [603, 123, 63, 0, -107],
      [642, 66, 38, 0, -113],
      [658, 2, 3, 0, -105],
    ],
    dark,
    'fabric',
    68,
    40,
    (p, a, v) => {
      const fold = bell(v - 0.63, 0.3) * sin(7 * a + v * 7) * 4;
      p.z += cos(a) * fold;
      return p;
    },
  );
  seam(
    [
      [0, 452, -113],
      [0, 492, -146],
      [0, 545, -168],
      [0, 583, -171],
      [0, 610, -169],
      [0, 642, -151],
      [0, 656, -115],
    ],
    2,
    blue,
  );
  for (const s of sides) {
    if (original) {
      const hood = [
        [-5, 522, -134],
        [74, 486, -111],
        [112, 478, -57],
        [103, 469, 0],
        [87, 483, 68],
        [62, 500, 98],
        [34, 518, 110],
        [4, 548, 114],
      ];
      sweep(
        hood.map(([x, y, z]) => [x * s, y, z]),
        (t) => [2 + 45 * taper(t, 0.83), 4 + 26 * taper(t, 0.84)],
        blue,
        'fabric',
        { n: 35, steps: 38, guide: (p, t) => V(s * 0.3, -1, t * 1.35).normalize() },
      );
      seam(
        [
          [93 * s, 452, -65],
          [94 * s, 441, -20],
          [77 * s, 444, 32],
          [62 * s, 466, 83],
          [38 * s, 502, 119],
          [8 * s, 546, 118],
        ],
        3.4,
        dark,
      );
      seam(
        [
          [s * 146, 534, 67],
          [s * 139, 565, 75],
          [s * 131, 602, 81],
          [s * 143, 665, 70],
        ],
        1.8,
        edge,
      );
    }
  }
  // Zip tape, teeth, pull tab.
  const zipper = [
    [0, 541, 114],
    [0, 585, 116],
    [0, 662, 122],
    [0, 720, 124],
    [0, 785, 130],
    [0, 815, 134],
    [0, 843, 125],
    [0, 876, 121],
  ];
  sweep(zipper, [9, 4], dark, 'fabric', { steps: 46 });
  if (!original) {
    for (const s of sides) {
      seam(
        zipper.map(([x, y, z]) => [s * 10, y, z - 0.7]),
        3.4,
        blue,
      );
      seam(
        zipper.map(([x, y, z]) => [s * 11, y, z + 2.3]),
        0.9,
        edge,
      );
    }
  }
  for (let s of sides)
    seam(
      zipper.map(([x, y, z]) => [s * (original ? 6 : 4), y, z + 3]),
      original ? 1.6 : 1.15,
      '#a19278',
      'metal',
    );
  for (let i = 0; i <= (original ? 53 : 101); i++) {
    const y = 548 + (original ? 6 : 3.2) * i,
      z = 116 + 9 * soft((y - 564) / 150) + 10 * bell(y - 808, 44) - 3 * soft((y - 829) / 16);
    seam(
      [
        [original ? -6 : -4.1, y, z + 3],
        [0, y + 0.5, z + 4],
        [original ? 6 : 4.1, original ? y : y + 1, z + 3],
      ],
      original ? 1.35 : 1.04,
      '#c5b497',
      'metal',
      { n: 5, steps: 4 },
    );
  }
  egg([0, 554, 122], [9, 10, 5], '#c7ac7e', 'metal');
  if (!original) {
    sweep(
      [
        [0, 555, 125],
        [0, 568, 128],
        [0, 578, 130],
      ],
      [6.4, 2.4],
      '#c6ab86',
      'metal',
    );
    egg([0, 873, 126], [5.3, 6.4, 2.5], '#b29974', 'metal', 12, 8);
  }
  seam(
    [
      [-3, 552, 125],
      [-6, 582, 131],
      [0, 584, 131],
      [6, 582, 131],
      [3, 552, 125],
    ],
    2.6,
    '#dbc79e',
    'metal',
  );
  for (const s of sides) {
    // Drawstrings pass through two metal eyelets.
    egg([s * 53, 508, 119], original ? [10, 10, 10] : [8.5, 8.5, 6], '#bc9766', 'metal', 18, 10);
    const cord = [
      [s * 53, 508, original ? 128 : 121],
      [s * 54, 543, 134],
      [s * 54, 585, 132],
      [s * 56, 628, 132],
      [s * 56, 647, 132],
    ];
    sweep(cord, 5.2, cream, 'fabric', { steps: 23, n: 12 });
    for (let k = 0; k < 2; k++)
      egg([56 * s, 629 + 5 * k, 132], [8, 5.5, 8], cream, 'fabric', 16, 9, s * 0.35);
    egg([s * 56, 648, 132], [5.2, 4, 5.2], cream, 'fabric', 12, 7);
    const pocket = (u, v) => {
      const x = 17 + u * (76 + 56 * soft(v / 0.87)),
        y = 697 + v * 135;
      const z =
        (122 + 9 * soft(v)) * sqrt(1 - (x / (164 + 9 * soft(v))) ** 2) + 4.8 + 2 * sin(v * PI) * sin(u * PI);
      return V(s * x, y, z);
    };
    grid(28, 20, pocket, '#243f60', 'fabric', false, s < 0);
    for (const edgeId of [0, 1, 2, 3]) {
      const path = Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        return (edgeId < 2 ? pocket(edgeId, t) : pocket(t, edgeId - 2)).toArray();
      });
      seam(path, edgeId === 1 ? 4.2 : 1.65, edgeId === 1 ? blue : edge);
    }
    const welt = Array.from({ length: 14 }, (_, i) => pocket(0.91, i / 13).toArray());
    seam(welt, 1.4, edge);
  }
}

export function arms(s, original, sweater = false, cut) {
  part('Top');
  const sleeve = [
    [514, 12, 11, 150, 0],
    [533, 40, 55, 155, 0],
    [574, 55, 74, 162, 1],
    [639, 54, 74, 177, 3],
    [701, 55, 70, 187, 7],
    [759, 59, 71, 196, 12],
    [802, 62, 70, 199, 18],
    [829, 62, 67, 201, 21],
    [845, 50, 54, 202, 21],
    [852, 37, 40, 202, 21],
  ];
  const rows = sleeve.map(([y, w, d, x, z]) => [
    y,
    w * (sweater ? 1 + 0.055 * bell(y - 730, 72) : 1),
    d,
    x * s,
    z,
  ]);
  const columns = cut?.sleeveShape ? 68 : 44;
  const arm = loft(
    rows,
    cut?.sleeve ?? cut?.body ?? (sweater ? '#f5e7ce' : blue),
    'fabric',
    columns,
    cut?.striped ? 132 : original ? 43 : 68,
    (p, a, t) => {
      const y = p.y;
      if (cut?.sleeveShape && y >= 640) return cut.sleeveShape(s, p, a, t);
      const d =
        (original ? 0 : 4.1 * bell(y - 755, 78) * sin(0.1 * y + 2.6 * s * sin(a) + 1.2 * cos(a))) +
        bell(y - 804, 60) * (4 * sin(6 * a + t * 19) + 4 * cos(3 * a - t * 31)) +
        bell(y - 696, 35) * 3.5 * sin(4 * a + t * 37);
      const fold = y - 782 + 10 * s * sin(a) + 9 * cos(a * 2 - 0.7);
      const ease = sweater
        ? 4.5 * bell(fold, 13) - 3.7 * bell(fold + 16, 10) + 2.3 * sin(6 * a + 0.028 * y) * bell(y - 663, 76)
        : 0;
      // Gather the fabric inside the silk facing below its turned top edge.
      const gather = cut?.cuff ? soft((y - 798) / 43) : 0;
      p.x += sin(a) * (d + ease - 15 * gather);
      p.z += (d + ease - 18 * gather) * cos(a);
      return p;
    },
  );
  if (!original) arm.userData.sleeve = { side: s, columns };
  if (cut?.cuff) return cut.cuff(s);
  loft(
    [
      [832, 39, 44, 202 * s, 21],
      [841, 44, 49, 202 * s, 23],
      [879, 42, 46, 201 * s, 25],
      [889, 41, 44, 200 * s, 25],
      [891, 36, 40, 200 * s, 25],
    ],
    knit(cut?.rib ?? (sweater ? '#e6ceb0' : dark), 48),
    'fabric',
    original ? 96 : 192,
    11,
    original ? undefined : ribbing(48, 0.78),
  );
  if (original) legacyHand(s);
}

// Kept only for the historical --v1 build. Current hands are body components.
function legacyHand(s) {
  part('Body');
  loft(
    [
      [866, 26, 29, 201 * s, 23],
      [899, 33, 36, 201 * s, 26],
      [937, 38, 44, 202 * s, 28],
      [957, 34, 41, 204 * s, 26],
      [969, 22, 34, 206 * s, 25],
      [974, 4, 10, 208 * s, 24],
    ],
    skin,
    'skin',
    32,
    25,
  );
  const fingerLengths = [1006, 1020, 1026, 1018];
  for (let i = 0; i < 4; i++) {
    const z = -4 + i * 20,
      y = fingerLengths[i],
      dx = 227 - i * 6;
    const path = [
      [209 * s, 924, z + 3],
      [dx * s, 951, z],
      [(dx - 1) * s, 973, z],
      [(dx - 5) * s, y - 21, z + 1],
      [(dx - 11) * s, y - 10, z + 3],
      [(dx - 19) * s, y - 4, z + 7],
      [(dx - 27) * s, y, z + 9],
    ];
    sweep(
      path,
      (t) =>
        (i ? 14.2 : 11.9) *
        (1 - 0.21 * t) *
        (0.26 + 0.74 * soft(t / 0.23)) *
        sqrt(1 - 0.999 * sat((t - 0.8) / 0.2) ** 2),
      skin,
      'skin',
      { steps: 26, n: 15 },
    );
  }
  sweep(
    [
      [s * 192, 908, 26],
      [s * 181, 929, 44],
      [s * 170, 949, 56],
      [s * 165, 973, 63],
      [s * 169, 988, 61],
    ],
    (t) => 19 * (1 - 0.41 * t) * sqrt(1 - 0.999 * sat((t - 0.78) / 0.22) ** 2),
    skin,
    'skin',
    { n: 20, steps: 26 },
  );
  egg([s * 166, 971, 74], [5.8, 8.2, 2], '#ffc5a4', 'skin', 16, 10, s * 0.1);
}
export function trousers(original, denim = false, wide = false, cut) {
  part('Bottom');
  for (const s of sides) {
    const leg = [
      [841, 68, 87, s * 68, 0],
      [886, 76, 103, s * 76, 0],
      [950, 78, 101, s * 78, 0],
      [999, 75, 94, s * 86, -3],
      [1065, 67, 84, s * 89, -2],
      [1100, 69, 82, s * 91, 1],
      [1156, 65, 77, s * 92, -4],
      [1231, 62, 74, s * 93, -9],
      [1272, 67, 69, s * 95, -5],
      [1287, 54, 59, s * 96, -4],
      [1298, 42, 51, s * 96, -4],
    ];
    if (denim)
      leg.splice(
        5,
        6,
        [1107, 67, 82, s * 91, 0],
        [1173, 67, 78, s * 92, -4],
        [1237, 66, 78, s * 93, -5],
        [1285, 67, 75, s * 95, -5],
        [1310, 65, 73, s * 96, -5],
        [1317, 61, 69, s * 96, -5],
      );
    if (wide)
      leg.splice(
        5,
        6,
        [1108, 72, 83, s * 91, 1],
        [1167, 76, 82, s * 92, 0],
        [1220, 78, 82, s * 94, 1],
        [1250, 79, 83, s * 95, 1],
        [1280, 80, 83, s * 96, 1],
        [1300, 80, 84, s * 96, 1],
      );
    if (cut?.shape) cut.shape(leg, s);
    if (cut === 'pleats') {
      for (let j = 5; j < leg.length; j++) leg[j][1] -= 5 * bell(leg[j][0] - 1190, 90);
    }
    // Each half wraps from inseam to inseam. Above the split the two
    // circular sections blend into a single continuous oval waist.
    const legSurface = (u, t) => {
      const [y, rx, rz, x, z] = interp(leg, t);
      const a = (u - 0.25 * s) * turn;
      const mid = Math.max(0, -sin(a) * s);
      const bridge = 1 - soft((y - 882) / 68);
      const depth = rz * Math.hypot(cos(a), mid * bridge);
      const p = V((y <= 950 ? s * rx : x) + rx * sin(a), y, z + depth * (u < 0.5 ? s : -s));
      if (!original) {
        p.x *= 0.911 + 0.089 * soft((y - 854) / 75);
        p.z *= 0.78 + 0.22 * soft((y - 860) / 54);
      }
      const k = wide
        ? bell(y - 1101, 55) * (3.2 * sin(a * 3 + 29 * t) + 3.5 * cos(a * 2 + 39 * t)) +
          soft((y - 968) / 90) * (1 - soft((y - 1230) / 48)) * (2.6 * cos(6 * a + t) + 2 * sin(3 * a - 2 * t))
        : bell(p.y - 1115, 52) * (3.7 * sin(a * 4 + 46 * t) + 3.4 * cos(a * 2 + 37 * t)) +
          bell(p.y - 1246, 62) * (5 * sin(a * 4 + 29 * t) + 3.5 * cos(a * 2 + 64 * t));
      p.x += sin(a) * k;
      p.z += cos(a) * k;
      if (denim || wide) {
        // Room for the rear pocket seams on the seat and the chair piping behind the calf.
        p.z += 3.35 * soft((-p.z - 45) / 40) * soft((p.y - 902) / 65) * (1 - soft((p.y - 1060) / 65));
        p.z += (wide ? 18 : 13) * soft((p.y - 1180) / 94) * soft(-p.z / 60);
      }
      if (cut?.fold) cut.fold(p, s, a);
      if (cut === 'pleats')
        p.z +=
          5.3 * bell(p.x - s * 87, 9) * soft((p.y - 857) / 40) * soft((1299 - p.y) / 50) * soft(p.z / 50);
      return p;
    };
    const swatch = {
      cargo: ['#899069', '#8d956c', '#636c4b', '#ced398'],
      indigo: ['#364664', '#354360', '#233045', '#c79862'],
      pleats: ['#988679', '#9c897a', '#675646', '#b6a092'],
    }[cut];
    grid(
      56,
      72,
      legSurface,
      cut?.paint ??
        (wide
          ? (u, v, p) =>
              col('#ac8e59').multiplyScalar(1 + 0.09 * bell(p.y - 1035, 86) - 0.06 * bell(p.y - 1140, 40))
          : denim
            ? (u, v, p) =>
                col(swatch?.[0] ?? '#84a7bf').multiplyScalar(
                  1 + 0.14 * bell(p.y - 1040, 130) - 0.11 * bell(p.y - 1170, 45),
                )
            : pants),
      'fabric',
    );
    if (cut?.border) cut.border(legSurface, s);
    else if (wide) {
      // The inset underside hides the shared ankle join in seated and standing poses.
      loft(
        [
          [1267, 79, 75, s * 96, 10],
          [1269, 83, 77, s * 96, 10],
          [1300, 83, 77, s * 96, 10],
          [1307, 81, 75, s * 96, 10],
          [1305, 76, 70, s * 96, 10],
          [1302, 32, 35, s * 96, -4],
        ],
        (u, t) => col(t < 0.67 ? '#b49861' : '#614d31'),
        'fabric',
        80,
        18,
      );
      for (const y of [1274, 1301])
        seam(
          Array.from({ length: 57 }, (_, i) => [
            s * 96 + 83.5 * cos((turn * i) / 56),
            y,
            10 + 77.6 * sin((turn * i) / 56),
          ]),
          1.05,
          '#debe87',
          'fabric',
        );
      for (const d of [0, 1, 2])
        seam(
          Array.from({ length: 45 }, (_, i) => {
            const t = i / 44;
            return (
              d === 2
                ? legSurface(0.5 - s * (0.18 - 0.13 * t), 0.055 + 0.136 * t).add(V(s, 0, 1))
                : legSurface(0.5 - d * s * 0.012, 0.072 + 0.772 * t).add(V(s, 0, 0))
            ).toArray();
          }),
          d === 1 ? 0.95 : 1.8,
          d === 1 ? '#dab67d' : '#896834',
          'fabric',
        );
    } else if (denim) {
      loft(
        [
          [1284, 66, 70, s * 95, 3],
          [1288, 70, 74, s * 95, 5],
          [1322, 69, 73, s * 96, 5],
          [1327, 66, 70, s * 96, 5],
          [1327, 35, 38, s * 96, 5],
        ],
        (u, t) => col(t < 0.7 ? (swatch?.[1] ?? '#abc8d9') : (swatch?.[2] ?? '#6787a2')),
        'fabric',
        80,
        14,
      );
      for (const y of [1293, 1321])
        seam(
          Array.from({ length: 45 }, (_, i) => [
            96 * s + 70.6 * cos((turn * i) / 44),
            y,
            5 + 74 * sin((turn * i) / 44),
          ]),
          1.2,
          swatch?.[3] ?? '#efc38c',
        );
      const path = (sample, color, r = 1.5) =>
        seam(
          Array.from({ length: 37 }, (_, i) => sample(i / 36).toArray()),
          r,
          color,
          'fabric',
          { steps: 48 },
        );
      for (const d of [0, 1])
        path(
          (t) => legSurface(0.5 - d * s * 0.011, 0.085 + 0.71 * t).add(V(0.6 * s, 0, 0)),
          d ? (swatch?.[3] ?? '#edbf83') : (swatch?.[2] ?? '#517493'),
          d ? 0.85 : 1.65,
        );
      path(
        (t) => legSurface(0.5 - s * (0.165 - 0.119 * t), 0.04 + 0.144 * t).add(V(0.5 * s, 0, 1.2)),
        swatch?.[2] ?? '#4e748c',
        2.45,
      );
      if (cut === 'cargo') {
        for (const flap of [false, true]) {
          const patch = (u, v) =>
            legSurface(
              0.5 - s * (0.18 - 0.15 * u),
              0.219 + (flap ? 0.048 : 0.143) * v + 0.01 * Math.abs(2 * u - 1),
            ).add(V(s * (flap ? 9 : 5), 0, flap ? 7 : 4));
          grid(18, 14, patch, flap ? '#979c76' : '#81855e', 'fabric', false, s < 0);
          path((t) => patch(t, 1), swatch[3], 1.1);
          for (const d of [0, 1]) path((t) => patch(d, t), swatch[2], 1.5);
          if (flap) egg(patch(0.5, 0.61).toArray(), [4, 5, 4], '#7f6c48', 'fabric', 10, 8);
        }
      }
      if (cut === 'pleats')
        for (const d of [-1, 1])
          path(
            (t) => legSurface(0.25 * s + (s < 0 ? 1 : 0) + d * 0.034, 0.061 + 0.153 * t).add(V(0, 0, 1)),
            swatch[2],
            1.3,
          );
      const pocket = (u, t) =>
        legSurface(
          0.5 + s * (0.154 + 0.175 * u),
          0.15 + 0.143 * t + 0.037 * (1 - Math.abs(u * 2 - 1)) * t,
        ).add(V(0, 0, -3.0));
      grid(15, 16, pocket, swatch?.[0] ?? '#799bb4', 'fabric', false, s < 0);
      for (const e of [0, 1]) {
        path((t) => pocket(t, e), swatch?.[3] ?? '#f2c78a', 1.2);
        path((t) => pocket(e, t), swatch?.[3] ?? '#e3b783', 1.2);
      }
      path((t) => pocket(t, 0.28 + 0.21 * sin(PI * t)), swatch?.[3] ?? '#e9ba7a', 1.1);
    } else
      loft(
        [
          [1277, 42, 46, s * 96, -4],
          [1286, 48, 58, s * 96, -4],
          [1320, 46, 53, s * 96, -4],
          [1329, 44, 50, s * 96, -4],
          [1333, 36, 44, s * 96, -4],
        ],
        knit(hem, 43),
        'fabric',
        original ? 86 : 172,
        10,
        original ? undefined : ribbing(43, 0.84),
      );
    part('Body');
    loft(
      [
        [1299, 34, 38, s * 96, -5],
        [1346, 35, 42, s * 96, -7],
        [1410, 37, 43, s * 96, -7],
      ],
      skin,
      'skin',
      26,
      10,
    );
    part('Bottom');
  }
}
export function clothes(original, wide = false) {
  torso(original);
  for (const s of sides) arms(s, original);
  trousers(original, false, wide);
}
