// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, group, mat, lathe, ball, tube, rod, rand, mesh } from './forms.js';
export function bonsai(p, x, y, z) {
  const g = group(p, 'Twisted bonsai');
  g.position.set(x, y, z);
  const pot = mat('#978b9d', { roughness: 0.43 });
  const bowl = lathe(
    g,
    'Stoneware bonsai bowl',
    0,
    0,
    0,
    [
      [0.003, 0.01],
      [0.2, 0.01],
      [0.236, 0.03],
      [0.299, 0.139],
      [0.314, 0.187],
      [0.309, 0.208],
      [0.285, 0.211],
      [0.27, 0.18],
      [0.003, 0.12],
    ],
    pot,
  );
  bowl.scale.z = 0.74;
  const soil = ball(g, 'Moss cushion', 0, 0.178, 0, 0.284, 0.042, 0.205, mat('#557036'));
  const bark = mat('#674330'),
    dark = mat('#483028');
  tube(
    g,
    'Gnarled trunk',
    [
      [0.07, 0.19, 0],
      [0.063, 0.286, -0.014],
      [-0.026, 0.38, 0],
      [-0.014, 0.484, 0],
      [0.053, 0.542, -0.012],
      [0.025, 0.69, 0],
    ],
    0.044,
    bark,
    false,
    30,
    9,
  );
  tube(
    g,
    'Trunk ridge',
    [
      [0.093, 0.2, 0.012],
      [0.065, 0.31, 0.027],
      [-0.014, 0.39, 0.03],
      [0.002, 0.48, 0.021],
      [0.072, 0.54, 0.003],
    ],
    0.012,
    dark,
  );
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    rod(
      g,
      'Exposed root',
      [0.07, 0.25, 0],
      [0.07 + 0.12 * Math.cos(a), 0.192, 0.1 * Math.sin(a)],
      0.032,
      0.012,
      bark,
    );
  }
  const leaves = ['#376531', '#497434', '#598439', '#315d32', '#638c3e', '#466f32'].map((c) => mat(c));
  for (const [ex, ey, ez, sx] of [
    [-0.31, 0.62, 0.015, 0.19],
    [0.29, 0.57, 0.035, 0.2],
    [0.19, 0.74, -0.03, 0.176],
    [-0.11, 0.78, 0.02, 0.218],
    [0.022, 0.865, -0.07, 0.16],
  ]) {
    tube(
      g,
      'Angular branch',
      [
        [0.019, ey - 0.254, 0],
        [ex * 0.24, ey - 0.155, ez * 0.32],
        [ex * 0.7, ey - 0.12, ez * 0.8],
        [ex, ey - 0.046, ez],
      ],
      0.025,
      bark,
      false,
      14,
      7,
    );
    for (let k = 0; k < 20; k++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()),
        dy = (1 - r) * 0.055;
      const bx = ex + sx * Math.cos(a) * r,
        by = ey + dy + rand() * 0.034,
        bz = ez + sx * 0.65 * Math.sin(a) * r;
      const l = ball(
        g,
        'Canopy cluster',
        bx,
        by,
        bz,
        0.046 + rand() * 0.04,
        0.032 + rand() * 0.026,
        0.04 + rand() * 0.034,
        leaves[k % 6],
      );
      l.rotation.z = rand() * 0.8;
      for (let m = 0; m < 9; m++) {
        const la = rand() * Math.PI * 2,
          lr = 0.068 * Math.sqrt(rand()),
          lx = bx + lr * Math.cos(la),
          lz = bz + lr * Math.sin(la);
        const leaf = mesh(
          g,
          'Oval leaf',
          leaflet,
          leaves[(k + m) % 6],
          lx,
          by + 0.028 + (0.07 - lr) * 0.27 + rand() * 0.025,
          lz,
        );
        leaf.scale.set(0.021 + rand() * 0.008, 0.011, 0.031 + rand() * 0.014);
        leaf.rotation.set(rand() - 0.5, la, 0.3 + rand() * 0.4);
      }
    }
  }
  return g;
}
const leaflet = new T.IcosahedronGeometry(1, 0);
