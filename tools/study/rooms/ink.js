import {
  T,
  pi,
  group,
  mesh,
  box,
  plane,
  print,
  rod,
  disk,
  arc,
  loop,
  rings,
  vessel,
  bead,
  glow,
  paper,
  finish,
  random,
} from './craft.js';
import { windowScene } from './structure.js';

// The silk panels and the opening share one scroll. The paper stays indoors
// in the lamplight while the view through the moon gate fades to indigo.
export function inkWalls(ctx) {
  const { back, left, m, dusk, artwork } = ctx;
  const cx = 0.553,
    cy = 1.234,
    r = 0.754;
  const wall = new T.Shape();
  wall.moveTo(-1.555, 0);
  wall.lineTo(1.557, 0);
  wall.lineTo(1.557, 2.112);
  wall.lineTo(-1.555, 2.112);
  wall.closePath();
  const opening = new T.Path();
  opening.absarc(cx, cy, r, 0, 2 * pi, true);
  wall.holes.push(opening);
  mesh(
    back,
    m.plaster,
    0,
    0,
    -0.042,
    new T.ExtrudeGeometry(wall, { depth: 0.084, bevelEnabled: false, curveSegments: 64 }),
  );
  const scenery = windowScene(ctx, dusk);
  // Catch a few flecks of gilding on the water. Keep the brush strokes,
  // shoreline and pavilion still, even at the closest camera distance.
  const tint = scenery.onBeforeCompile;
  ctx.ripple = { value: 0 };
  scenery.onBeforeCompile = (shader) => {
    tint(shader);
    shader.uniforms.ripple = ctx.ripple;
    shader.fragmentShader =
      'uniform float ripple;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 lake=vec2(vMapUv.x*2.-1.,vMapUv.y);
   float surface=(1.-smoothstep(.151,.208,lake.y))*(1.-smoothstep(.59,.88,lake.x));
   float streak=sin(lake.y*630.+ripple*2.1+sin(lake.x*40.+lake.y*154.));
   float glint=pow(max(0.,streak),6.)*pow(max(0.,sin(lake.x*77.+lake.y*234.-ripple*1.75)),4.);
   diffuseColor.rgb+=surface*glint*mix(vec3(.25,.174,.091),vec3(.43,.365,.241),dusk);
   `,
      );
  };
  scenery.map.repeat.x = 0.5;
  scenery.map.offset.x = 0.5;
  mesh(back, scenery, cx, cy, -0.036, new T.CircleGeometry(r + 0.028, 128));
  for (const [radius, depth, t, material] of [
    [r, 0.038, 0.046, m.dark],
    [r + 0.051, 0.045, 0.012, m.wood],
    [r + 0.03, 0.074, 0.004, m.brass],
    [r - 0.044, 0.038, 0.009, m.light],
  ]) {
    mesh(back, material, cx, cy, depth, new T.TorusGeometry(radius, t, 12, 128));
  }
  ctx.vista = [[cx, cy, -1.121], 1.632, 1.677, 0];

  box(left, m.wood, 0, 1.055, 0, 2.65, 2.11, 0.094);
  artwork.repeat.x = 0.493;
  print(left, 0, 1.176, 0.054, 2.467, 1.526, artwork);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.616;
    box(left, m.dark, x, 1.176, 0.067, 0.027, 1.56, 0.035, 0.004);
    box(left, m.light, x, 1.176, 0.086, 0.007, 1.538, 0.004);
  }
  for (const y of [0.411, 1.941]) box(left, m.dark, 0, y, 0.063, 2.5, 0.044, 0.056, 0.006);
  for (const [side, w] of [
    [left, 2.643],
    [back, 3.112],
  ]) {
    box(side, m.dark, 0, 2.098, 0, w + 0.058, 0.103, 0.146, 0.009);
    box(side, m.wood, 0, 2.029, 0.034, w, 0.044, 0.088, 0.006);
    box(side, m.brass, 0, 2.054, 0.077, w, 0.005, 0.006);
    box(side, m.wood, 0, 0.188, 0.041, w, 0.368, 0.031);
    for (const y of [0.074, 0.344]) box(side, m.dark, 0, y, 0.067, w, 0.057, 0.057, 0.004);
    for (const sign of [-1, 1]) {
      const x = sign * (w / 2 - 0.024);
      box(side, m.dark, x, 1.024, 0, 0.105, 2.048, 0.159, 0.008);
      for (const y of [0.104, 1.995]) box(side, m.brass, x, y, 0, 0.108, 0.016, 0.162, 0.003);
    }
    const panes = side === left ? 4 : 5;
    for (let i = 0; i < panes; i++) {
      const x = (i - (panes - 1) * 0.5) * 0.6;
      box(side, m.dark, x, 0.21, 0.06, 0.564, 0.191, 0.021, 0.006);
      box(side, m.wood, x, 0.21, 0.071, 0.529, 0.164, 0.019, 0.009);
      box(side, m.brass, x, 0.21, 0.084, 0.041, 0.041, 0.005).rotation.z = pi / 4;
      box(side, m.dark, x, 0.21, 0.087, 0.026, 0.026, 0.005).rotation.z = pi / 4;
    }
  }
  // Carved openwork on the narrow bay next to the round opening.
  for (const x of [-1.397, -0.437]) {
    box(back, m.dark, x, 1.19, 0.069, 0.04, 1.66, 0.052, 0.005);
    box(back, m.wood, x + 0.064, 1.19, 0.066, 0.016, 1.66, 0.032, 0.002);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.637 + i * 0.541;
    for (const x of [-1.259, -0.512]) {
      box(back, m.wood, x, y, 0.07, 0.016, 0.352, 0.033);
      for (const s of [-1, 1])
        box(back, m.wood, x + (x < -1 ? -0.038 : 0.038), y + s * 0.176, 0.07, 0.09, 0.016, 0.033);
    }
    if (i > 0) box(back, m.dark, -0.9, y - 0.27, 0.077, 0.95, 0.024, 0.042);
  }
  box(back, m.dark, 0.583, 0.38, 0.077, 1.835, 0.074, 0.192, 0.008);
  box(back, m.light, 0.583, 0.418, 0.113, 1.831, 0.01, 0.082, 0.002);
}

function carpet({ p, m }) {
  const map = paper(
    1200,
    780,
    (c) => {
      c.fillStyle = '#858f7c';
      c.fillRect(0, 0, 1200, 780);
      c.strokeStyle = '#e9c595';
      for (const j of [8, 16, 48, 56]) {
        c.lineWidth = j === 16 ? 7 : 3;
        c.strokeRect(j, j, 1200 - j * 2, 780 - j * 2);
      }
      c.lineWidth = 2.7;
      for (let j = 0; j < 4; j++) {
        const len = j % 2 ? 780 : 1200;
        for (let i = 33; i < len - 36; i += 30) {
          c.beginPath();
          c.moveTo(i, 25);
          c.lineTo(i + 21, 25);
          c.lineTo(i + 21, 40);
          c.lineTo(i + 6, 40);
          c.lineTo(i + 6, 33);
          c.lineTo(i + 14, 33);
          c.stroke();
        }
        c.translate(len, 0);
        c.rotate(pi / 2);
      }
      c.beginPath();
      c.strokeStyle = '#f4dba12f';
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 12; i++) {
          const x = 90 + i * 90 + (j % 2) * 45,
            y = 109 + j * 40;
          if (x > 1099) continue;
          for (let r = 14; r < 47; r += 10) {
            c.moveTo(x - r, y);
            c.arc(x, y, r, pi, 2 * pi);
          }
        }
      c.stroke();
      c.fillStyle = '#48311a1a';
      for (let i = 2; i < 780; i += 3) c.fillRect(0, i, 1200, 1);
    },
    19,
  );
  const wool = finish('#fff', map, 0.94);
  wool.bumpMap = m.fabric;
  wool.bumpScale = 0.0015;
  plane(p, 0, 0.001, 0.387, 2.805, 1.824, wool).rotation.x = -pi / 2;
}

function lantern(parent, m, x, y, z, size) {
  const a = group(parent, x, y, z);
  a.scale.setScalar(size);
  const silk = m.silk('#ffe0ac');
  silk.emissive.set('#ffa43f');
  silk.emissiveIntensity = 1.62;
  const profile = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      r = 0.078 + 0.085 * Math.pow(Math.sin(t * pi), 0.52);
    profile.push([r, t * 0.415]);
    if (i % 2 === 1) rings(a, m.light, 0, t * 0.415, 0, r, 0.0021);
  }
  vessel(a, silk, 0, 0, 0, profile);
  for (const h of [0, 0.415]) {
    disk(a, m.dark, 0, h, 0, 0.089, 0.032);
    rings(a, m.brass, 0, h, 0, 0.089, 0.0038);
  }
}
function scroll(p, m, x, y, z, k) {
  const a = group(p, x, y, z);
  a.rotation.y = k;
  for (const [r, w, mat] of [
    [0.034, 0.414, m.pottery],
    [0.029, 0.422, m.chalk],
    [0.014, 0.469, m.dark],
    [0.009, 0.49, m.brass],
    [0.037, 0.023, m.cloth],
  ])
    rod(a, mat, [0, 0, -w / 2], [0, 0, w / 2], r, r, 28);
  for (const t of [-0.172, 0.172]) rod(a, m.light, [0, 0, t], [0, 0, t + 0.006], 0.035);
}
function brushStand({ p, m, top }) {
  const a = group(p, 0.731, top, 0.371);
  a.rotation.y = -0.36;
  for (const x of [-0.136, 0.136]) {
    box(a, m.dark, x, 0.015, 0, 0.047, 0.03, 0.146, 0.009);
    disk(a, m.dark, x, 0.191, 0, 0.014, 0.365);
    disk(a, m.brass, x, 0.316, 0, 0.016, 0.014);
    bead(a, m.brass, x, 0.377, 0, 0.017);
  }
  arc(a, m.dark, 0.014, [
    [-0.194, 0.375, 0],
    [-0.166, 0.352, 0],
    [-0.119, 0.35, 0],
    [0.119, 0.35, 0],
    [0.166, 0.352, 0],
    [0.194, 0.375, 0],
  ]);
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.059,
      y = 0.078 + 0.017 * j,
      r = 0.01 + 0.002 * (3 - j);
    rod(a, m.brass, [x, 0.351, 0], [x, 0.351, 0.038], 0.005);
    loop(a, m.cloth, x, 0.324, 0.023, 0.026, 0.0032).scale.x = 0.32;
    disk(a, j % 2 === 0 ? m.light : m.dark, x, (0.303 + y) / 2, 0.023, r, 0.303 - y);
    for (const h of [y, y + 0.013, 0.296]) disk(a, m.brass, x, h, 0.023, r + 0.001, 0.006);
    vessel(a, j % 2 ? m.chalk : m.soot, x, y, 0.023, [
      [0.0001, -r * 4],
      [r, -r * 2],
      [r * 1.11, -r],
      [r, 0],
    ]);
  }
  const stone = group(p, 0.697, top, 0.605);
  stone.rotation.y = 0.27;
  box(stone, m.soot, 0, 0.016, 0, 0.212, 0.03, 0.114, 0.014);
  box(stone, m.rim, -0.013, 0.031, 0, 0.149, 0.007, 0.088, 0.003);
  disk(stone, m.steel, 0.037, 0.036, 0, 0.032, 0.004);
  disk(stone, finish('#151315', null, 0.141), 0.037, 0.039, 0, 0.027, 0.003);
  box(p, m.cloth, 0.85, top + 0.036, 0.612, 0.055, 0.072, 0.054, 0.004);
  bead(p, m.brass, 0.85, top + 0.081, 0.612, 0.024, 0.016, 0.015);
}

function prunus({ p, m, shade }) {
  const a = group(p, 1.322, 0, -0.415),
    rnd = random(725);
  a.scale.setScalar(0.84);
  shade(p, 1.322, 0.003, -0.415, 0.727, 0.686, 0.54);
  // A three-legged stand, celadon meiping and spreading vermilion plum.
  for (let j = 0; j < 3; j++) {
    const leg = group(a, 0, 0, 0);
    leg.rotation.y = (2 * pi * j) / 3;
    arc(leg, m.dark, 0.022, [
      [0.159, 0, 0],
      [0.148, 0.065, 0],
      [0.163, 0.243, 0],
      [0.142, 0.294, 0],
    ]);
  }
  for (const h of [0.064, 0.287]) rings(a, m.wood, 0, h, 0, 0.154, 0.014);
  disk(a, m.dark, 0, 0.312, 0, 0.202, 0.039);
  rings(a, m.brass, 0, 0.317, 0, 0.202, 0.003);
  const glaze = m.ceramic('#83ada2');
  vessel(a, glaze, 0, 0.333, 0, [
    [0.074, 0],
    [0.087, 0.013],
    [0.086, 0.04],
    [0.139, 0.174],
    [0.15, 0.237],
    [0.145, 0.267],
    [0.114, 0.29],
    [0.056, 0.318],
    [0.045, 0.347],
    [0.044, 0.377],
    [0.055, 0.393],
    [0.042, 0.397],
    [0.037, 0.336],
  ]);
  for (const [r, h] of [
    [0.087, 0.023],
    [0.15, 0.24],
    [0.056, 0.391],
  ])
    rings(a, m.brass, 0, 0.333 + h, 0, r, 0.0032);
  disk(a, m.dark, 0, 0.69, 0, 0.038, 0.011);
  const tones = ['#b7301d', '#c74821', '#f08044', '#b9371a'].map((v) => finish(v));
  function twig(from, to, r, n) {
    rod(a, m.dark, from, to, r, r * 0.65, 7);
    if (n > 0) {
      for (const s of [-1, 1]) {
        const angle = rnd() * 2.3 - 1.15 + s * 0.67;
        const l = n * 0.035 + 0.03 + rnd() * 0.073;
        twig(
          to,
          [to[0] + l * Math.sin(angle), to[1] + l * Math.cos(angle), to[2] + (rnd() - 0.52) * 0.178],
          r * 0.67,
          n - 1,
        );
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const flower = group(
          a,
          to[0] + rnd() * 0.082 - 0.041,
          to[1] + rnd() * 0.067 - 0.041,
          to[2] + rnd() * 0.079 - 0.042,
        );
        flower.rotation.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * pi);
        const mat = tones[Math.floor(rnd() * 4)];
        for (let j = 0; j < 5; j++)
          bead(flower, mat, 0.013 * Math.cos(j * 1.257), 0.013 * Math.sin(j * 1.257), 0, 0.011, 0.013, 0.007);
        bead(flower, m.brass, 0, 0, 0.007, 0.007);
      }
    }
  }
  twig([0, 0.68, 0], [-0.076, 0.873, 0.041], 0.015, 3);
  twig([0, 0.683, 0], [0.128, 0.845, -0.019], 0.011, 2);
  twig([0, 0.68, 0], [0.038, 0.799, 0.089], 0.009, 2);
}

export function ink(ctx) {
  const { p, m, top, shade, moving, dusk } = ctx;
  carpet(ctx);
  brushStand(ctx);
  prunus(ctx);
  // A suspended jade bi with an interlaced red cord.
  const pendant = group(p, -0.656, 1.556, -1.055);
  const jade = m.ceramic('#79a695');
  loop(pendant, jade, 0, 0, 0, 0.067, 0.022);
  loop(pendant, m.brass, 0, 0, 0, 0.09, 0.0035);
  rod(pendant, m.cloth, [0, 0.075, 0], [0, 0.297, 0], 0.004);
  for (const s of [-1, 1]) {
    arc(pendant, m.cloth, 0.005, [
      [0, 0.099, 0.008],
      [s * 0.039, 0.14, 0],
      [0, 0.162, 0.005],
      [-s * 0.019, 0.138, 0],
      [0, 0.111, 0.003],
    ]);
  }
  for (const y of [-0.092, -0.139, 0.182]) bead(pendant, m.cloth, 0, y, 0, 0.016);
  disk(pendant, m.brass, 0, -0.117, 0, 0.01, 0.035);
  disk(pendant, m.cloth, 0, -0.232, 0, 0.027, 0.17, 0.013);
  rings(pendant, m.brass, 0, -0.165, 0, 0.015, 0.003);
  // Floor lantern, silk tassel and suspension bracket.
  const x = -0.968,
    z = -0.84;
  disk(p, m.dark, x, 0.042, z, 0.184, 0.078, 0.153);
  disk(p, m.brass, x, 0.087, z, 0.124, 0.023, 0.095);
  disk(p, m.dark, x, 0.977, z, 0.027, 1.81);
  for (const h of [0.17, 1.547, 1.827]) disk(p, m.brass, x, h, z, 0.032, 0.024);
  rod(p, m.dark, [x, 1.837, z - 0.085], [x, 1.837, z + 0.48], 0.023);
  rod(p, m.brass, [x, 1.835, z + 0.35], [x, 1.642, z + 0.35], 0.004);
  lantern(p, m, x, 1.165, z + 0.35, 1.13);
  bead(p, m.brass, x, 1.113, z + 0.35, 0.028);
  disk(p, m.cloth, x, 1.004, z + 0.35, 0.024, 0.181, 0.013);
  shade(p, x, 0.003, z, 0.812, 0.759, 0.56);

  const lx = -0.731,
    lz = 0.428;
  disk(p, m.dark, lx, top + 0.023, lz, 0.119, 0.046, 0.096);
  disk(p, m.brass, lx, top + 0.061, lz, 0.058, 0.048);
  lantern(p, m, lx, top + 0.083, lz, 0.701);
  shade(p, lx, top + 0.001, lz, 0.493, 0.465, 0.71);
  scroll(p, m, -0.56, top + 0.036, 0.48, -0.046);
  scroll(p, m, -0.877, top + 0.036, 0.474, 0.061);
  const halo = glow(moving, x, 1.386, z + 0.532, 0.88);
  const pool = glow(moving, lx, top + 0.21, lz + 0.124, 0.53);
  return {
    target: [-1.419, 1.168, 0.12],
    wallMarks: [
      ['lamp', [x, 1.39, z + 0.35], 0.34, 0.44],
      ['feature', [-1.478, 1.176, 0.12], 2.467, 1.526, { axis: 'x' }],
      ['vista', ctx.vista[0], 1.54, 1.54, { axis: 'z', round: true }],
    ],
    field: 1.787,
    width: 2.633,
    yaw: pi / 2,
    tilt: 0,
    light: [lx, top + 0.238, lz],
    accent: [x, 1.398, z + 0.361],
    update(t) {
      ctx.ripple.value = t;
      halo.material.opacity = (0.24 + 0.237 * dusk.value) * (1 + 0.037 * Math.sin(t * 2.7));
      pool.material.opacity = 0.183 + 0.222 * dusk.value;
    },
  };
}
