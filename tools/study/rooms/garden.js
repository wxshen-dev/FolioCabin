import { celadon, paperLight } from './gardenLight.js';
import {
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
  arc,
  plant,
  print,
  sphere,
  vessel,
} from './craft.js';

export function garden({ artwork, moving, dusk, p, back, m, top, shade }) {
  const center = 0.861;
  for (const x of [-1.475, -0.339, 0.233, 1.462])
    box(back, m.wood, x, 1.058, 0.236, 0.087, 2.116, 0.339, 0.006);
  for (const y of [0.18, 1.932]) {
    box(back, m.dark, center, y, 0.294, 1.234, 0.159, 0.493, 0.009);
    box(back, m.wood, center, y + 0.068, 0.304, 1.279, 0.052, 0.535, 0.005);
  }
  box(back, m.light, center, 1.846, 0.336, 1.199, 0.052, 0.127);
  box(back, '#898058', center, 1.185, 0.082, 0.562, 1.184, 0.028);
  box(back, m.chalk, center, 1.174, 0.102, 0.484, 0.867, 0.008);
  print(back, center, 1.174, 0.11, 0.455, 0.842, artwork);
  for (const y of [0.598, 1.791])
    rod(back, m.brass, [center - 0.341, y, 0.116], [center + 0.341, y, 0.116], 0.018);
  for (const x of [0.46, 1.259]) box(back, m.warm, x, 1.808, 0.394, 0.271, 0.016, 0.046, 0.004);
  const vase = group(back, 1.061, 0.275, 0.308);
  vessel(vase, celadon(), 0, 0, 0, [
    [0.001, 0.001],
    [0.074, 0.001],
    [0.112, 0.082],
    [0.11, 0.141],
    [0.056, 0.201],
    [0.045, 0.262],
    [0.052, 0.275],
    [0.035, 0.275],
    [0.033, 0.21],
  ]);
  rings(vase, m.brass, 0, 0.275, 0, 0.046, 0.007);
  const rnd = random(37);
  for (let i = 0; i < 4; i++) {
    const x = -0.497 + i * 0.242,
      y = 0.458 + rnd() * 0.243;
    arc(vase, m.dark, 0.006, [
      [0, 0.186, 0],
      [x * 0.21, 0.325, 0.023],
      [x * 0.69, 0.422, 0.012],
      [x, y, 0],
    ]);
    for (let j = 0; j < 5; j++) {
      const a = x * (1 - 0.076 * j),
        b = y - (y - 0.421) * j * 0.216;
      bead(vase, '#849047', a, b, 0.015, 0.041, 0.013, 0.012).rotation.z = i + j;
      const d = a + rnd() * 0.07 - 0.035,
        h = b + rnd() * 0.036;
      for (let k = 0; k < 5; k++)
        bead(
          vase,
          j % 2 ? '#ffe1ce' : '#fffbdf',
          d + 0.017 * Math.sin(k * 1.257),
          h + 0.017 * Math.cos(k * 1.257),
          0.026,
          0.014,
          0.014,
          0.009,
        );
      bead(vase, m.brass, d, h, 0.036, 0.009);
    }
  }
  const tansu = group(back, -0.846, 0, 0.324);
  shade(tansu, 0, 0.002, 0, 1.286, 0.734, 0.53);
  box(tansu, m.dark, 0, 0.396, 0, 1.027, 0.786, 0.462, 0.011);
  for (let j = 0; j < 4; j++)
    for (const s of [-1, 1]) {
      const x = s * 0.247,
        y = 0.121 + j * 0.183;
      box(tansu, '#633926', x, y, 0.239, 0.486, 0.174, 0.038, 0.006);
      for (const i of [-1, 1]) {
        box(tansu, m.rim, x + i * 0.212, y, 0.261, 0.043, 0.158, 0.011);
        for (const q of [-1, 1]) bead(tansu, m.brass, x + i * 0.212, y + q * 0.054, 0.272, 0.006);
      }
      box(tansu, m.rim, x, y, 0.268, 0.163, 0.079, 0.018, 0.012);
      loop(tansu, m.brass, x, y - 0.026, 0.284, 0.046, 0.007);
      bead(tansu, m.brass, x, y + 0.017, 0.286, 0.014);
    }
  plant(tansu, m, 0.098, 0.793, 0, 0.384);
  const lantern = group(tansu, -0.235, 0.795, 0);
  disk(lantern, m.dark, 0, 0.023, 0, 0.148, 0.046);
  sphere(lantern, m.warm, 0, 0.207, 0, 0.147, 0.178, 0.147);
  disk(lantern, m.dark, 0, 0.378, 0, 0.077, 0.024);
  for (let i = -5; i <= 5; i++)
    rings(lantern, m.wood, 0, 0.207 + i * 0.029, 0, 0.147 * Math.sqrt(1 - ((i * 0.029) / 0.179) ** 2), 0.004);
  const tea = group(p, -0.723, top, 0.473);
  disk(tea, m.dark, 0, 0.012, 0, 0.129, 0.024);
  sphere(tea, m.steel, 0, 0.102, 0, 0.129, 0.094, 0.122);
  for (let i = 0; i < 8; i++)
    rings(
      tea,
      m.rim,
      0,
      0.069 + i * 0.011,
      0,
      0.128 * Math.sqrt(1 - ((i * 0.011 - 0.033) / 0.098) ** 2),
      0.002,
    );
  disk(tea, m.rim, 0, 0.189, 0, 0.083, 0.024, 0.055);
  bead(tea, m.brass, 0, 0.219, 0, 0.022);
  arc(tea, m.rim, 0.011, [
    [-0.111, 0.156, 0],
    [-0.099, 0.294, 0],
    [0, 0.359, 0],
    [0.099, 0.294, 0],
    [0.111, 0.156, 0],
  ]);
  rod(tea, m.steel, [0.095, 0.111, 0], [0.194, 0.198, 0], 0.042, 0.016);
  for (let j = 0; j < 7; j++) {
    const y = 0.077 + j * 0.013;
    const r = Math.sqrt(1 - ((y - 0.102) / 0.094) ** 2);
    for (let i = 0; i < 30; i++) {
      const a = ((i + j * 0.5) * pi) / 30;
      bead(tea, m.rim, r * 0.128 * Math.cos(a), y, r * 0.122 * Math.sin(a), 0.0039);
    }
  }
  for (const s of [-1, 1]) {
    rod(tea, m.brass, [s * 0.11, 0.164, -0.019], [s * 0.11, 0.164, 0.031], 0.014);
    disk(tea, m.brass, 0, 0.196, 0, 0.057, 0.003);
  }
  const tray = group(p, 0.691, top, 0.486);
  box(tray, m.dark, 0, 0.014, 0, 0.362, 0.028, 0.229, 0.009);
  const clay = m.ceramic('#a1af8c');
  for (const s of [-1, 1]) {
    box(tray, m.wood, 0, 0.035, s * 0.108, 0.361, 0.021, 0.011, 0.003);
    box(tray, m.wood, s * 0.175, 0.035, 0, 0.012, 0.021, 0.217, 0.003);
    rings(tray, m.brass, s * 0.085, 0.107, 0, 0.049, 0.0028);
    vessel(tray, clay, s * 0.085, 0.029, 0, [
      [0.024, 0],
      [0.039, 0.031],
      [0.051, 0.084],
      [0.044, 0.084],
      [0.033, 0.04],
    ]);
    disk(tray, '#808439', s * 0.085, 0.098, 0, 0.042, 0.003);
  }
  return {
    update: paperLight(moving, dusk),
    target: [0.865, 1.017, -0.991],
    field: 1.728,
    width: 1.324,
    light: [-1.059, 1.021, -0.667],
    accent: [0.859, 1.68, -0.71],
  };
}
