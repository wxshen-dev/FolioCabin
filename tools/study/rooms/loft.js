import { deckDetails } from './details.js';
import { foliage } from './foliage.js';
import { group, box, rod, bead, disk, loop, rings, pi, random, picture, arc, lamp } from './craft.js';
import { poster } from './art.js';

export function loft({ p, back, m, top, shade, moving }) {
  const rnd = random(19);
  picture(back, m, 0.083, 1.48, 0.077, 0.648, 0.813, poster('jazz'), m.dark, 0.031);
  picture(back, m, 0.882, 1.48, 0.077, 0.643, 0.81, poster('drums'), m.dark, 0.031);
  arc(back, m.rim, 0.017, [
    [1.535, 1.957, 0.068],
    [-0.616, 1.957, 0.068],
    [-0.804, 1.92, 0.068],
    [-0.804, 1.734, 0.068],
  ]);
  for (const x of [1.21, 0.37, -0.49]) box(back, m.steel, x, 1.96, 0.073, 0.035, 0.063, 0.072, 0.007);
  rod(back, m.rim, [-0.807, 1.746, 0.062], [-0.807, 1.746, 0.243], 0.033);
  disk(back, m.rim, -0.807, 1.654, 0.243, 0.165, 0.15, 0.043);
  disk(back, m.brass, -0.807, 1.581, 0.243, 0.166, 0.016);
  bead(back, m.core, -0.807, 1.569, 0.243, 0.061, 0.044, 0.061);
  foliage(p, m, -1.182, 0, 0.487, 'rubber');
  shade(p, -1.151, 0.004, 0.467, 0.58, 0.56, 0.49);
  const base = group(back, 0.415, 0, 0.329);
  shade(base, 0, 0.001, 0, 2.414, 0.947, 0.41);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      rod(base, m.dark, [s * 0.82, 0.009, t * 0.18], [s * 0.777, 0.182, t * 0.147], 0.015, 0.037);
    box(base, m.wood, s * 0.892, 0.408, 0, 0.049, 0.541, 0.45, 0.007);
    box(base, m.wood, s * 0.362, 0.408, 0, 0.027, 0.526, 0.45, 0.005);
  }
  for (const y of [0.167, 0.657]) box(base, m.wood, 0, y, 0, 1.86, 0.049, 0.462, 0.011);
  box(base, m.dark, 0, 0.413, -0.211, 1.801, 0.479, 0.028);
  const colors = ['#f6e1c2', '#ba5a3c', '#193943', '#231918', '#dfab56', '#868e7e'];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const a = s * (0.398 + i * 0.024);
      const g = group(base, a, 0.392, 0.006 - rnd() * 0.035);
      if (i > 15) g.rotation.z = -s * 0.078;
      box(g, colors[Math.floor(rnd() * 6)], 0, 0, 0, 0.021, 0.401, 0.374);
      box(g, i % 2 ? m.brass : '#f6dec9', 0, 0.117, 0.188, 0.012, 0.103, 0.003);
    }
    const speaker = group(base, s * 0.663, 0.683, 0);
    box(speaker, m.dark, 0, 0.184, 0, 0.251, 0.373, 0.286, 0.014);
    box(speaker, m.rim, 0, 0.185, 0.143, 0.226, 0.343, 0.016, 0.007);
    for (const [h, r] of [
      [0.118, 0.087],
      [0.276, 0.043],
    ]) {
      rod(speaker, m.steel, [0, h, 0.153], [0, h, 0.164], r);
      loop(speaker, m.brass, 0, h, 0.167, r * 0.891, 0.004);
      rod(speaker, '#15161c', [0, h, 0.168], [0, h, 0.183], r * 0.831, r * 0.58, 36);
      bead(speaker, m.brass, 0, h, 0.184, 0.021, 0.021, 0.013);
    }
  }
  for (let i = 0; i < 3; i++) {
    box(base, i === 1 ? m.steel : m.rim, 0, 0.278 + i * 0.126, 0, 0.628, 0.115, 0.389, 0.007);
    for (let j = 0; j < 9; j++)
      rod(
        base,
        j < 7 ? m.brass : m.steel,
        [-0.046 + j * 0.039, 0.279 + i * 0.126, 0.19],
        [-0.046 + j * 0.039, 0.279 + i * 0.126, 0.21],
        j < 7 ? 0.009 : 0.017,
      );
    box(base, m.warm, -0.188, 0.283 + i * 0.126, 0.194, 0.129, 0.023, 0.009);
  }
  box(base, m.dark, 0, 0.732, 0, 0.728, 0.096, 0.405, 0.013);
  box(base, m.steel, 0, 0.78, 0, 0.692, 0.015, 0.385, 0.006);
  disk(base, m.brass, -0.067, 0.795, 0, 0.178, 0.022);
  deckDetails(base, m);
  const record = group(moving, 0.348, 0.813, -0.861);
  disk(record, '#14131b', 0, 0, 0, 0.181, 0.015, 0.181, 64);
  for (let i = 0; i < 12; i++)
    rings(record, i % 3 ? m.rim : m.steel, 0, 0.008, 0, 0.067 + i * 0.0097, 0.0013);
  disk(record, '#c7462a', 0, 0.01, 0, 0.061, 0.007);
  disk(record, m.brass, 0, 0.016, 0, 0.006, 0.015);
  for (let i = 0; i < 3; i++) box(record, '#f7e9c0', 0.028, 0.0141, -0.009 + i * 0.008, 0.027, 0.001, 0.004);
  disk(base, m.brass, 0.247, 0.82, -0.108, 0.035, 0.067);
  arc(base, m.steel, 0.011, [
    [0.264, 0.851, -0.143],
    [0.23, 0.851, -0.062],
    [0.153, 0.851, 0.086],
    [0.072, 0.842, 0.099],
  ]);
  box(base, m.brass, 0.069, 0.836, 0.101, 0.062, 0.024, 0.032, 0.004).rotation.y = 0.27;
  for (let i = 0; i < 3; i++) disk(base, i ? m.brass : m.warm, 0.307, 0.802, i * 0.046 + 0.05, 0.014, 0.028);
  lamp(p, m, -0.792, top, 0.284, 0.908);
  const midi = group(p, -0.68, top, 0.564);
  midi.rotation.y = -0.11;
  box(midi, m.rim, 0, 0.02, 0, 0.343, 0.042, 0.168, 0.007);
  for (let i = 0; i < 15; i++) {
    box(midi, m.chalk, (i - 7) * 0.021, 0.046, 0.018, 0.019, 0.012, 0.116, 0.001);
    if (i < 14 && ![2, 6].includes(i % 7))
      box(midi, m.rim, (i - 6.5) * 0.021, 0.058, -0.006, 0.01, 0.016, 0.067);
    if (i % 2 === 0) disk(midi, i === 0 ? '#ff5542' : m.steel, (i - 7) * 0.021, 0.051, -0.062, 0.012, 0.021);
  }
  return {
    target: [0.419, 0.836, -0.833],
    field: 0.56,
    width: 1.28,
    tilt: 0.49,
    light: [-0.662, 0.887, 0.29],
    accent: [-0.808, 1.5, -0.869],
    update(t) {
      record.rotation.y = -t * 3.47;
    },
  };
}
