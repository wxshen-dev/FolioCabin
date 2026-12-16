import { foliage } from './foliage.js';
import { group, box, rod, bead, beam, disk, loop, knobs, picture, print } from './craft.js';
import { poster, view } from './art.js';

export function nordic({ artwork, p, back, left, m, top, shade }) {
  // Paper studies clipped to the rail behind the easel.
  rod(left, m.brass, [-1.132, 1.638, 0.124], [-0.063, 1.638, 0.124], 0.011);
  for (let i = 0; i < 3; i++) {
    const x = -0.935 + i * 0.291;
    const sheet = group(left, x, 1.457, 0.144);
    sheet.rotation.z = [-0.093, 0.078, -0.063][i];
    box(sheet, m.chalk, 0, 0, 0, 0.239, 0.321, 0.006);
    print(sheet, 0, 0.013, 0.006, 0.211, 0.242, poster(['scroll', 'flowers', 'drums'][i]));
    box(sheet, m.dark, 0, 0.164, 0.013, 0.026, 0.073, 0.016, 0.004);
  }
  const chest = group(back, -0.643, 0, 0.349);
  shade(chest, 0, 0.001, 0, 1.81, 0.832, 0.48);
  box(chest, m.wood, 0, 0.384, 0, 1.341, 0.75, 0.514, 0.017);
  for (let i = 0; i < 8; i++) {
    const y = 0.112 + i * 0.084;
    box(chest, m.light, 0, y, 0.265, 1.286, 0.078, 0.043, 0.004);
    for (const x of [-0.445, 0.445]) {
      for (const s of [-1, 1])
        rod(chest, m.brass, [x + s * 0.062, y, 0.287], [x + s * 0.062, y, 0.311], 0.005);
      rod(chest, m.brass, [x - 0.064, y, 0.312], [x + 0.064, y, 0.312], 0.008);
    }
    box(chest, m.brass, 0, y, 0.288, 0.146, 0.043, 0.003);
    box(chest, m.chalk, 0, y, 0.291, 0.12, 0.032, 0.004);
  }
  box(chest, m.wood, 0, 0.769, 0, 1.402, 0.046, 0.572, 0.009);
  for (let i = 0; i < 6; i++) {
    const x = 0.235 + i * 0.052;
    const h = 0.261 + ((i * 17) % 6) * 0.023;
    disk(chest, m.chalk, x, 0.79 + h / 2, -0.078, 0.032, h);
    disk(chest, m.dark, x, 0.791 + h, -0.078, 0.027, 0.003);
  }
  for (let i = 0; i < 4; i++)
    box(
      chest,
      ['#32567d', '#e7ae60', '#d1644c', '#efe5cf'][i],
      0.221,
      0.809 + i * 0.035,
      0.101,
      0.407,
      0.034,
      0.162,
      0.002,
    ).rotation.y = 0.05 * i;
  foliage(chest, m, -0.48, 0.79, 0.089, 'vine');
  rod(back, m.wood, [-1.47, 1.694, 0.129], [-0.062, 1.694, 0.129], 0.021);
  for (const [x, t] of [
    [-1.11, 'forest'],
    [-0.623, 'nordic'],
  ]) {
    picture(back, m, x, 1.435, 0.118, 0.441, 0.384, view(t, false), m.light, 0.037);
    box(back, m.dark, x, 1.649, 0.166, 0.036, 0.127, 0.02, 0.004);
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.298 + (i % 2) * 0.139,
      y = 1.61 - Math.floor(i / 2) * 0.162;
    box(back, m.chalk, x, y, 0.089, 0.139, 0.166, 0.019, 0.003);
    box(
      back,
      ['#ddad66', '#cb7047', '#6e91b4', '#84967b', '#3a5471', '#e1b788'][i],
      x,
      y + 0.021,
      0.101,
      0.113,
      0.108,
      0.008,
    );
  }
  const easel = group(p, -1.087, 0, 0.39);
  easel.rotation.y = 1.01;
  shade(easel, 0, 0.004, 0, 1.055, 0.692, 0.47);
  for (const s of [-1, 1])
    beam(easel, m.wood, [s * 0.377, 0, 0.179], [s * 0.036, 1.621, -0.058], 0.062, 0.07, 0.007);
  beam(easel, m.dark, [0, 0.018, -0.311], [0, 1.317, 0.029], 0.052, 0.058, 0.004);
  box(easel, m.wood, 0, 0.399, 0.117, 0.617, 0.062, 0.053, 0.005);
  box(easel, m.wood, 0, 0.731, 0.115, 0.837, 0.049, 0.174, 0.005);
  box(easel, m.wood, 0, 1.556, -0.047, 0.071, 0.534, 0.051, 0.007);
  const painting = picture(easel, m, 0, 1.176, 0.089, 0.694, 0.843, artwork, m.chalk, 0.026);
  painting.rotation.x = -0.159;
  box(easel, m.wood, 0, 1.615, 0.032, 0.177, 0.058, 0.062, 0.004);
  knobs(easel, m, 0, 1.615, 0.062);
  const camera = group(p, -0.699, top, 0.505);
  camera.rotation.y = 0.15;
  box(camera, m.steel, 0, 0.081, 0, 0.281, 0.16, 0.117, 0.015);
  box(camera, m.rim, 0, 0.073, 0, 0.277, 0.103, 0.127, 0.012);
  box(camera, m.chalk, 0, 0.15, 0, 0.276, 0.042, 0.126, 0.005);
  box(camera, m.steel, 0.013, 0.174, 0, 0.105, 0.057, 0.101, 0.009);
  disk(camera, m.brass, -0.086, 0.182, 0, 0.026, 0.023);
  rod(camera, m.rim, [0.013, 0.082, 0.056], [0.013, 0.082, 0.164], 0.068);
  loop(camera, m.brass, 0.013, 0.082, 0.164, 0.055, 0.004);
  bead(camera, '#395968', 0.013, 0.082, 0.167, 0.043, 0.043, 0.012);
  bead(camera, m.chalk, 0.026, 0.097, 0.179, 0.008);
  const pot = group(p, 0.708, top, 0.466);
  disk(pot, '#2d5c93', 0, 0.077, 0, 0.069, 0.154, 0.082);
  disk(pot, m.rim, 0, 0.155, 0, 0.071, 0.004);
  for (let i = 0; i < 8; i++) {
    const t = (i - 4) * 0.035,
      y = 0.234 + ((i * 23) % 7) * 0.018,
      z = 0.056 * Math.cos(i * 7);
    rod(pot, i % 2 ? m.wood : '#ad6841', [t * 0.25, 0.105, 0], [t, y, z], 0.006, 0.009);
    rod(pot, m.brass, [t, y, z], [t * 1.07, y + 0.038, z], 0.011);
    bead(pot, i % 3 ? '#68442d' : '#dc5e31', t * 1.13, y + 0.061, z, 0.01, 0.033, 0.011).rotation.z =
      -t * 2.5;
  }
  return {
    target: [-0.97, 1.18, 0.458],
    field: 1.072,
    width: 0.89,
    yaw: 1.03,
    tilt: 0.13,
    light: [0.787, 1.27, -0.742],
    accent: [-1, 1.62, -0.674],
  };
}
