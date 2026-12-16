import {
  T,
  box,
  disk,
  group,
  bead,
  rod,
  arc,
  loop,
  rings,
  finish,
  pi,
  random,
  glow,
  plane,
  paper,
} from './craft.js';

export function joinery(ctx) {
  const { p, m, top, city, nordic, forest, garden } = ctx;
  const rnd = random(163);
  // End caps, plugs and fasteners on the exposed edges.
  for (const s of [-1, 1]) {
    for (const x of [s * 0.794, s * 0.852]) {
      rod(p, city ? m.steel : m.dark, [x, top - 0.019, 0.765], [x, top - 0.019, 0.767], 0.007, 0.007, 10);
    }
    if (forest) {
      for (const h of [0.067, 0.478])
        for (const z of [0.226, 0.68]) {
          const x = 0.798 * s;
          box(p, m.dark, x, h, z, 0.135, 0.053, 0.09, 0.004);
          rod(p, m.rim, [x, h, z + 0.038], [x, h, z + 0.052], 0.014, 0.014, 6);
          rod(p, m.brass, [x, h, z + 0.049], [x, h, z + 0.055], 0.007, 0.007, 6);
        }
      rod(p, m.dark, [0.786 * s, 0.244, 0.214], [0.786 * s, 0.244, 0.659], 0.021);
    } else if (nordic) {
      for (const z of [0.226, 0.68]) {
        rod(
          p,
          m.brass,
          [s * 0.76, 0.214, z > 0.5 ? 0.627 : 0.283],
          [s * 0.837, 0.214, z > 0.5 ? 0.627 : 0.283],
          0.012,
        );
        rod(
          p,
          m.dark,
          [s * 0.76, 0.485, z > 0.5 ? 0.556 : 0.35],
          [s * 0.835, 0.485, z > 0.5 ? 0.556 : 0.35],
          0.009,
        );
      }
      box(p, m.dark, 0.798 * s, top - 0.052, 0.456, 0.083, 0.015, 0.541, 0.003);
    } else if (garden || ctx.key === 'ink') {
      box(p, m.wood, s * 0.798, 0.171, 0.456, 0.036, 0.028, 0.473, 0.005);
      for (const z of [0.226, 0.68]) box(p, m.brass, s * 0.798, 0.024, z, 0.08, 0.024, 0.058, 0.003);
    } else {
      for (const z of [0.226, 0.68]) box(p, m.steel, s * 0.798, top - 0.097, z, 0.048, 0.045, 0.061, 0.005);
    }
  }
  if (city) {
    for (let i = 0; i < 73; i++)
      box(p, '#d7945e', -0.492 + 0.01235 * i, 0.6024, 0.663, 0.007, 0.0005, 0.0016);
    for (let i = 0; i < 12; i++) bead(p, m.brass, 0.412, 0.603, 0.192 + i * 0.041, 0.0012);
  }
  // Furniture glides lift the dark lower fascia just clear of the shadow.
  for (const x of [-1.457, 1.457])
    for (const z of [-1.113, 1.338]) disk(p, m.brass, x, -0.159, z, 0.064, 0.015, 0.071);
  box(p, m.brass, 0, -0.128, 1.484, 3.17, 0.004, 0.002);
  box(p, m.brass, 1.616, -0.128, 0.115, 0.002, 0.004, 2.68);
  if (nordic || forest) {
    const x = forest ? -1.09 : 0,
      z = forest ? 0.965 : 0.336,
      w = forest ? 0.469 : 1.281,
      d = forest ? 0.387 : 0.918;
    for (let j = 0; j < 4; j++) {
      const seam = group(p, x, 0.0014, z);
      const r = w - 0.009 * j;
      seam.scale.z = (d - 0.009 * j) / r;
      rings(seam, j % 2 ? m.cloth : m.silk(nordic ? '#d49844' : '#d29d62'), 0, 0, 0, r, 0.004);
    }
  }
}

export function deckDetails(base, m) {
  const hinges = [-0.24, 0.24];
  for (const x of hinges) {
    box(base, m.steel, x, 0.803, -0.19, 0.096, 0.039, 0.034, 0.005);
    rod(base, m.brass, [x - 0.044, 0.811, -0.19], [x + 0.044, 0.811, -0.19], 0.013);
  }
  const lid = group(base, 0, 0.819, -0.184);
  lid.rotation.x = -1.144;
  const glass = finish('#9dc4de', null, 0.116, 0.25);
  glass.transparent = true;
  glass.opacity = 0.123;
  glass.depthWrite = false;
  glass.side = T.DoubleSide;
  box(lid, glass, 0, 0, 0.183, 0.72, 0.009, 0.365, 0.004);
  for (const s of [-1, 1]) {
    box(lid, glass, s * 0.355, 0.027, 0.183, 0.005, 0.053, 0.366);
    box(lid, glass, 0, 0.027, 0.183 + s * 0.18, 0.715, 0.054, 0.005);
  }
  for (const x of [-0.308, 0.308])
    for (const z of [-0.153, 0.154]) disk(base, m.brass, x, 0.789, z, 0.007, 0.006, 0.007, 8);
  const silver = finish('#cdc6bc', null, 0.25, 0.74);
  for (let i = 0; i < 4; i++)
    disk(base, i % 2 ? m.rim : silver, 0.247, 0.815 + i * 0.011, -0.108, 0.033, 0.009);
  for (let i = 0; i < 16; i++)
    box(base, m.chalk, 0.218 + i * 0.007, 0.79, 0.162, 0.002, 0.003, i % 4 ? 0.008 : 0.014);
  box(base, m.rim, 0.262, 0.786, 0.048, 0.038, 0.007, 0.095, 0.003);
  box(base, silver, 0.262, 0.797, 0.036, 0.031, 0.014, 0.013, 0.002);
  rod(base, silver, [0.276, 0.865, -0.166], [0.222, 0.865, -0.057], 0.016);
  for (let i = 0; i < 5; i++)
    rod(
      base,
      m.rim,
      [0.274 - 0.005 * i, 0.865, -0.166 + 0.01 * i],
      [0.273 - 0.005 * i, 0.865, -0.163 + 0.01 * i],
      0.019,
    );
  arc(base, silver, 0.005, [
    [0.229, 0.793, 0.025],
    [0.229, 0.864, 0.025],
    [0.219, 0.872, 0.025],
    [0.188, 0.872, 0.025],
  ]);
  box(base, m.brass, 0.032, 0.753, 0.204, 0.14, 0.017, 0.003);
  for (const x of [-0.052, 0.116]) bead(base, m.steel, x, 0.753, 0.204, 0.006);
}
export function spotlight(p, x, y, z, w, h) {
  const texture = paper(192, 256, (c) => {
    for (let i = 0; i < 256; i++) {
      const width = 8 + i * 0.48;
      const g = c.createLinearGradient(96 - width, i, 96 + width, i);
      for (const [t, a] of [
        [0, 0],
        [0.24, 0.38],
        [0.5, 0.87],
        [0.76, 0.38],
        [1, 0],
      ])
        g.addColorStop(t, 'rgba(255,158,68,' + a * (1 - i / 256) ** 1.7 + ')');
      c.fillStyle = g;
      c.fillRect(0, i, 192, 1);
    }
  });
  const material = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.412,
  });
  return plane(p, x, y - h / 2, z, w, h, material);
}
export function luminous(ctx, info, dusk) {
  const { moving, city, forest, garden, nordic } = ctx;
  const bulbs = [];
  const light = (x, y, z, w, alpha) => {
    const g = glow(moving, x, y, z, w);
    bulbs.push({ g, alpha });
  };
  if (city || forest) {
    const [x, y, z] = info.light;
    light(x + 0.058, y + 0.021, z + 0.048, 0.256, 0.784);
    light(x + 0.068, y + 0.013, z + 0.079, 0.083, 1);
  }
  if (city) {
    spotlight(moving, -0.807, 1.57, -1.129, 1.19, 0.786);
    light(-0.803, 1.547, -0.88, 0.53, 0.871);
    light(-0.806, 1.549, -0.87, 0.141, 1);
  }
  if (forest) {
    light(-0.245, 1.497, -0.857, 0.424, 0.48);
    light(1.043, 0.394, -0.398, 0.534, 0.47);
  }
  if (garden) {
    light(-1.079, 1.017, -0.672, 0.587, 0.42);
    spotlight(moving, 0.858, 1.796, -1.063, 1.14, 1.169);
    for (const x of [0.48, 1.257]) light(x, 1.782, -0.789, 0.409, 0.387);
  }
  return (time) => {
    for (const { g, alpha } of bulbs)
      g.material.opacity = alpha * (1 + dusk.value * 0.46) * (forest ? 1 + 0.078 * Math.sin(time * 7) : 1);
  };
}
