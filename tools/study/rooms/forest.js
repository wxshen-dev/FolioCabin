import { firebox } from './fire.js';
import { foliage } from './foliage.js';
import {
  finish,
  group,
  box,
  rod,
  bead,
  beam,
  disk,
  loop,
  rings,
  pi,
  random,
  picture,
  arc,
  plant,
  lamp,
  panel,
  print,
  sphere,
} from './craft.js';

export function forest({ artwork, p, back, m, top, shade, moving }) {
  picture(back, m, -0.872, 1.238, 0.092, 0.721, 0.894, artwork, m.dark, 0.063);
  box(back, m.dark, 0.157, 1.327, 0.21, 1.135, 0.066, 0.329, 0.009);
  for (const x of [-0.23, 0.501])
    beam(back, m.dark, [x, 1.072, 0.078], [x, 1.31, 0.308], 0.044, 0.048, 0.005);
  const f = group(back, -0.241, 1.36, 0.242);
  disk(f, m.rim, 0, 0.031, 0, 0.087, 0.062, 0.077);
  sphere(f, m.warm, 0, 0.128, 0, 0.054, 0.09, 0.055);
  disk(f, m.steel, 0, 0.217, 0, 0.094, 0.049, 0.064);
  disk(f, m.rim, 0, 0.265, 0, 0.057, 0.059, 0.036);
  for (const s of [-1, 1]) rod(f, m.steel, [0.074 * s, 0.043, 0], [0.074 * s, 0.224, 0], 0.008);
  loop(f, m.brass, 0, 0.282, 0, 0.079, 0.007);
  for (let i = 0; i < 6; i++) {
    const y = 0.173 + ((i * 3) % 5) * 0.023,
      x = -0.034 + i * 0.058;
    box(back, ['#364d3c', '#842b1c', '#ba954f'][i % 3], x, 1.361 + y / 2, 0.206, 0.055, y, 0.204, 0.004);
    for (const a of [0.04, 0.049]) box(back, m.brass, x, 1.36 + a, 0.31, 0.052, 0.005, 0.002);
  }
  foliage(back, m, 0.605, 1.36, 0.194, 'vine').scale.setScalar(0.482);
  box(back, m.dark, 0.111, 1.002, 0.099, 0.734, 0.087, 0.083, 0.006);
  for (const i of [-1, 0, 1])
    rod(back, m.brass, [0.113 + 0.27 * i, 1.002, 0.124], [0.113 + 0.27 * i, 1.02, 0.214], 0.016);
  arc(back, '#332823', 0.007, [
    [-0.265, 0.705, 0.205],
    [-0.159, 1.036, 0.162],
    [-0.082, 0.715, 0.205],
  ]);
  for (const x of [-0.237, -0.111]) {
    rod(back, m.rim, [x, 0.572, 0.202], [x, 0.794, 0.191], 0.064, 0.042);
    disk(back, m.brass, x, 0.623, 0.2, 0.059, 0.012);
  }
  rod(back, m.dark, [0.392, 0.785, 0.14], [0.392, 0.785, 0.17], 0.216, 0.216, 40);
  rod(back, '#976338', [0.392, 0.785, 0.161], [0.392, 0.785, 0.287], 0.131, 0.091, 36);
  const g = group(back, 1.04, 0, 0.434);
  box(g, m.basalt, 0, 0.025, 0, 0.827, 0.05, 0.754, 0.014);
  shade(g, 0, 0.051, 0, 0.69, 0.68, 0.5);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      rod(g, m.rim, [s * 0.181, 0.046, t * 0.147], [s * 0.139, 0.21, t * 0.101], 0.027, 0.033);
  box(g, m.soot, 0, 0.394, 0, 0.442, 0.462, 0.362, 0.028);
  for (const v of [0.166, 0.598]) box(g, m.steel, 0, v, 0, 0.486, 0.055, 0.413, 0.011);
  for (const [z, w, h, mat] of [
    [0.188, 0.38, 0.331, m.steel],
    [0.208, 0.342, 0.294, m.brass],
    [0.218, 0.327, 0.279, '#4c1a13'],
  ])
    panel(g, mat, 0, 0.393, z, w, h, 0.019, 0.054, 0.004);
  for (const s of [-1, 1]) rod(g, m.dark, [0.113 * s, 0.28, 0.247], [-0.113 * s, 0.314, 0.233], 0.027);
  for (let i = 0; i < 7; i++) box(g, m.rim, (i - 3) * 0.035, 0.213, 0.185, 0.018, 0.018, 0.009);
  rod(g, m.brass, [0.166, 0.411, 0.224], [0.227, 0.411, 0.268], 0.013);
  rod(g, m.dark, [0.214, 0.411, 0.268], [0.262, 0.411, 0.268], 0.021);
  disk(g, m.rim, 0, 1.357, -0.064, 0.084, 1.48);
  for (const h of [0.654, 0.953, 1.54, 2.061]) disk(g, m.steel, 0, h, -0.064, 0.093, 0.03);
  const fire = firebox(g, m, moving);
  const logs = group(back, 0.576, 0.084, 0.455);
  const rnd = random(14);
  for (let j = 0; j < 3; j++)
    for (let i = j; i < 4; i++) {
      const log = group(logs, (i - 1.5 - 0.5 * j) * 0.124, 0.107 * j, rnd() * 0.037);
      const rad = 0.055 + rnd() * 0.009;
      log.rotation.z = rnd() * 6.28;
      log.rotation.y = (rnd() - 0.5) * 0.091;
      rod(log, m.dark, [0, 0, -0.179], [0, 0, 0.129], rad, rad, 11);
      rod(log, m.light, [0, 0, 0.127], [0, 0, 0.134], rad - 0.007, rad - 0.007, 11);
      for (let l = 0; l < 6; l++) {
        const a = l * 1.04 + rnd() * 0.3;
        rod(
          log,
          m.wood,
          [rad * Math.sin(a), rad * Math.cos(a), -0.157],
          [rad * Math.sin(a + 0.052), rad * Math.cos(a + 0.052), 0.123],
          0.0022,
          0.0033,
          5,
        );
      }
      for (const r of [0.009, 0.018, 0.024, 0.034, 0.041])
        loop(log, m.wood, 0.003, -0.002, 0.134, r, 0.00083);
      rod(log, m.dark, [-0.04, 0.005, 0.135], [-0.012, 0.001, 0.135], 0.00178, 0.0004, 5);
    }
  lamp(p, m, -0.769, top, 0.311, 0.92);
  plant(p, m, -0.624, top, 0.555, 0.288, m.brass);
  const map = group(p, 0.65, top + 0.004, 0.489);
  map.rotation.y = -0.132;
  box(map, m.chalk, 0, 0, 0, 0.38, 0.007, 0.445, 0.003);
  print(map, 0, 0.004, 0, 0.366, 0.432, artwork).rotation.x = -pi / 2;
  disk(map, m.brass, 0.049, 0.014, 0.055, 0.056, 0.021);
  disk(map, m.chalk, 0.049, 0.026, 0.055, 0.048, 0.003);
  box(map, '#943323', 0.049, 0.029, 0.055, 0.007, 0.004, 0.079).rotation.y = 0.6;
  return {
    target: [1.039, 0.427, -0.634],
    field: 0.926,
    width: 0.911,
    tilt: 0.168,
    yaw: 0.207,
    light: [-0.624, 0.907, 0.31],
    accent: [1.033, 0.39, -0.437],
    update: fire.tick,
    dispose: fire.dispose,
  };
}
