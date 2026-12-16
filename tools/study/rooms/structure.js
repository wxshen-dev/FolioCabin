import { T, pi, box, group, beam, rod, bead, plane, paper, random, finish, disk, print } from './craft.js';

import { deskPlan } from './catalog.mjs';
import { hangingBag } from '../bags.js';

function rug(key) {
  return paper(
    1024,
    640,
    (c) => {
      const city = key === 'loft',
        forest = key === 'forest';
      const [a, b, d, e] = city
        ? ['#a44528', '#e29c63', '#2c4650', '#f4d397']
        : forest
          ? ['#355044', '#d7904c', '#202e25', '#e0c48a']
          : ['#e3af53', '#fae4a2', '#c5802b', '#fff3cb'];
      c.fillStyle = a;
      c.fillRect(0, 0, 1024, 640);
      c.translate(512, 320);
      for (let i = 0; i < 11; i++) {
        c.strokeStyle = [d, b, e, d, b][i % 5];
        c.lineWidth = i % 5 === 0 ? 12 : 4;
        c.beginPath();
        if (city) c.rect(-507 + i * 9, -315 + i * 9, 1014 - 18 * i, 630 - 18 * i);
        else c.ellipse(0, 0, 506 - i * 8, 317 - i * 5, 0, 0, 2 * pi);
        c.stroke();
      }
      if (city)
        for (let i = -5; i <= 5; i++)
          for (let j = -3; j <= 3; j++) {
            c.save();
            c.translate(i * 88, j * 85);
            c.rotate(0.785);
            for (let k = 0; k < 4; k++) {
              let s = (Math.abs(i) === 5 || Math.abs(j) === 3 ? 19 : (i + j) % 2 ? 21 : 35) - k * 7;
              c.fillStyle = [d, b, a, e][k];
              if (s > 0) c.fillRect(-s, -s, 2 * s, 2 * s);
            }
            c.restore();
          }
      else
        for (let j = 0; j < 76; j++) {
          c.strokeStyle = j % 3 ? '#fffedb46' : '#2618002d';
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(0, 0, 410 - j * 5, 257 - j * 3, 0, 0, 2 * pi);
          c.stroke();
        }
      c.fillStyle = '#fff3cd24';
      for (let y = -320; y < 320; y += 3) c.fillRect(-512, y, 1024, 1);
    },
    43,
  );
}
export function base({ p, m, key, forest, garden, city, artwork }) {
  box(p, m.dark, 0, -0.085, 0.115, 3.23, 0.137, 2.737, 0.024);
  box(p, m.light, 0, -0.026, 0.115, 3.214, 0.018, 2.722, 0.004);
  const cols = city ? 5 : garden ? 3 : 1,
    rows = city ? 4 : garden ? 2 : 17;
  const list = city
    ? ['#968982', '#a49385', '#9a8980']
    : key === 'ink'
      ? ['#976e50', '#a17956', '#936a50', '#a37654']
      : garden
        ? ['#ddc27d', '#e8ce91']
        : forest
          ? ['#ac744c', '#b97b48', '#bc8152', '#ae7551']
          : ['#fbead5', '#f7dfcb', '#fff6e6'];
  const floor = list.map((v) => (garden ? m.silk(v) : city ? m.tile(v) : m.mat(v)));
  const rnd = random(75);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const w = 3.186 / cols,
        d = 2.7 / rows,
        x = (i + 0.5) * w - 1.593,
        z = (j + 0.5) * d - 1.235;
      if (forest) {
        // Stagger the butt joints and leave a narrow shadow at each join.
        const split = 0.23 + 0.54 * ((j * 0.61803399 + 0.12) % 1);
        const cuts = [0, split, 1];
        for (let a = 0; a < 2; a++) {
          const length = w * (cuts[a + 1] - cuts[a]);
          box(
            p,
            floor[Math.floor(rnd() * floor.length)],
            x + w * (cuts[a] - 0.5) + length / 2,
            -0.011,
            z,
            length - 0.002,
            0.021,
            d - 0.002,
            0.0028,
          );
        }
        continue;
      }
      box(
        p,
        floor[garden ? (i + j) % 2 : Math.floor(rnd() * floor.length)],
        x,
        -0.011,
        z,
        w - 0.003,
        0.021,
        d - 0.003,
        0.002,
      );
      if (garden)
        for (const s of [-1, 1]) box(p, '#40513d', x + s * (w / 2 - 0.016), -0.0004, z, 0.029, 0.002, d);
    }
  if (garden || key === 'ink') return;
  const map = city ? artwork : rug(key);
  if (city) {
    map.center.set(0.5, 0.5);
    map.rotation = pi / 2;
  }
  const cloth = finish(city ? '#ffd9ae' : '#fff2de', map, 0.966);
  cloth.bumpMap = m.fabric;
  cloth.bumpScale = 0.00155;
  if (city) {
    box(p, '#843529', 0, -0.003, 0.35, 2.48, 0.006, 1.657);
    plane(p, 0, 0.00009, 0.35, 2.48, 1.657, cloth).rotation.x = -pi / 2;
    for (const s of [-1, 1])
      for (let i = 0; i < 104; i++)
        box(p, '#d7b38f', s * 1.262, 0.0006, i * 0.0157 - 0.46, 0.052, 0.003, 0.007);
  } else {
    const x = forest ? -1.09 : 0,
      z = forest ? 0.965 : 0.336,
      w = forest ? 0.469 : 1.281,
      d = forest ? 0.387 : 0.918;
    const pad = disk(p, cloth, x, -0.0024, z, 1, 0.005, 1, 84);
    pad.scale.set(w, 1, d);
  }
}

export function structure(ctx, dusk) {
  const { p, back, left, m, key, city, forest, garden, nordic } = ctx;
  const side = !nordic;
  const [x, y, w, h, cols, rows] = city
    ? [0, 1.064, 2.53, 1.99, 5, 4]
    : forest
      ? [0.01, 1.321, 2.32, 1.174, 1, 1]
      : garden
        ? [0, 1.063, 2.49, 1.968, 1, 1]
        : [0.79, 1.411, 1.323, 1.237, 3, 2];
  const trim = city ? m.rim : nordic ? m.chalk : forest ? m.dark : m.wood;
  const cedar = [m.wood, m.mat('#c58251'), m.mat('#d68e59'), m.mat('#da9e64')];
  const frame = side ? left : back;
  for (const wall of [left, back]) {
    const L = wall === left ? 1.323 : 1.565;
    const tall = 2.11;
    function section(a, b, v, u) {
      if (b - a <= 0.001 || u - v <= 0.001) return;
      if (forest) {
        const n = Math.ceil((u - v) / 0.179);
        const pick = random(189 + Math.round((v - a) * 141));
        let base = v;
        for (let i = 0; i < n; i++) {
          const next = i === n - 1 ? u : v + ((u - v) * (i + 1 + 0.119 * (pick() - 0.5))) / n;
          box(
            wall,
            cedar[Math.floor(pick() * 4)],
            (a + b) / 2,
            (base + next) / 2,
            -0.002 * pick(),
            b - a,
            next - base - 0.0013,
            0.085,
            0.0052,
          );
          base = next;
        }
      } else box(wall, m.plaster, (a + b) / 2, (v + u) / 2, 0, b - a, u - v, 0.085);
    }
    if (wall !== frame) section(-L, L, 0, tall);
    else {
      section(-L, x - w / 2, 0, tall);
      section(x + w / 2, L, 0, tall);
      section(x - w / 2, x + w / 2, 0, y - h / 2);
      section(x - w / 2, x + w / 2, y + h / 2, tall);
    }
    for (const s of [-1, 1])
      box(
        wall,
        forest ? m.dark : city ? m.steel : m.wood,
        s * (L - 0.026),
        tall / 2,
        0.01,
        0.097,
        tall + 0.03,
        0.143,
        0.009,
      );
    for (const v of [0.058, tall])
      box(wall, forest ? m.dark : city ? m.steel : m.wood, 0, v, 0.015, L * 2 + 0.076, 0.112, 0.148, 0.009);
    if (nordic) {
      box(wall, m.chalk, 0, 0.409, 0.042, 2 * L, 0.722, 0.015);
      for (let j = -L + 0.105; j < L - 0.02; j += 0.163)
        box(wall, m.light, j, 0.408, 0.051, 0.006, 0.69, 0.009);
      box(wall, m.light, 0, 0.776, 0.057, L * 2, 0.044, 0.055, 0.006);
    }
  }
  const scenery = windowScene(ctx, dusk);
  const day = scenery.map;
  const print = plane(frame, x, y, -0.031, w + 0.015, h + 0.015, scenery);
  // Keep the illustrations at their native aspect behind the frame.
  const asp = w / h,
    imageAspect = day.image.width / day.image.height;
  const v = Math.min(1, imageAspect / asp);
  day.repeat.set(Math.min(1, asp / imageAspect), v);
  day.offset.set((1 - day.repeat.x) * 0.5, (1 - v) * 0.92);
  print.castShadow = false;
  const rail = city ? 0.032 : 0.064;
  for (let i = 0; i <= cols; i++)
    box(frame, trim, x + w * (i / cols - 0.5), y, 0.04, rail, h + 0.05, 0.094, 0.005);
  for (let i = 0; i <= rows; i++)
    box(frame, trim, x, y + h * (i / rows - 0.5), 0.044, w + 0.06, rail, 0.094, 0.004);
  if (!city && !garden) box(frame, trim, x, y - h / 2, 0.063, w + 0.141, 0.063, 0.244, 0.009);
  if (garden)
    for (const s of [-1, 1]) {
      const a = s * 0.882,
        pane = finish('#ffe2ae', m.plaster.map);
      pane.emissive.set('#ffa561');
      pane.emissiveIntensity = 0.395;
      pane.transparent = true;
      pane.opacity = 0.947;
      box(left, pane, a, y, 0.091, 0.698, h, 0.02);
      for (let i = 0; i <= 4; i++)
        box(left, m.wood, a - 0.35 + i * 0.175, y, 0.12, i === 0 || i === 4 ? 0.043 : 0.015, h, 0.029);
      for (let i = 0; i <= 10; i++) box(left, m.wood, a, y - h / 2 + 0.197 * i, 0.12, 0.717, 0.018, 0.031);
    }
  // The lintel ends at the same level on both walls.
  if (forest)
    for (const [wall, L] of [
      [left, 1.323],
      [back, 1.565],
    ]) {
      box(wall, m.dark, 0, 2.078, 0.069, 2 * L, 0.135, 0.115, 0.008);
      for (const s of [-1, 1]) {
        const x = s * (L - 0.085);
        box(wall, m.rim, x, 2.077, 0.131, 0.154, 0.108, 0.014, 0.004);
        for (const side of [-1, 1])
          rod(
            wall,
            m.steel,
            [x + 0.047 * side, 2.077, 0.138],
            [x + 0.047 * side, 2.077, 0.145],
            0.013,
            0.011,
            8,
          );
      }
    }
  ctx.vista = [side ? [-1.509, y, 0.12 - x] : [x, y, -1.154], garden ? 1.261 : w, h, side ? pi / 2 : 0];
}
export function furniture(ctx, scene, contacts, bag) {
  const { p, m, city, nordic, forest, key, shade } = ctx;
  const garden = ctx.garden || key === 'ink';
  scene.getObjectByName('WritingDesk').visible = false;
  scene.getObjectByName('DeskObjects').visible = false;
  const seat = scene.getObjectByName('Seat_594856');
  seat.material.color.set(city ? '#aa4731' : forest ? '#86442b' : garden ? '#798355' : '#bd9163');
  const chair = scene.getObjectByName('Chair');
  if (!city) {
    chair.visible = false;
    for (const s of [-1, 1]) {
      for (const z of [-0.17, 0.082])
        rod(p, garden ? m.dark : m.wood, [s * 0.177, 0, z * 1.21], [s * 0.144, 0.303, z], 0.017, 0.025);
      rod(p, garden ? m.dark : m.wood, [s * 0.158, 0.27, -0.165], [s * 0.177, 0.727, -0.249], 0.021, 0.023);
    }
    for (let i = -3; i <= 3; i++)
      rod(p, m.wood, [i * 0.043, 0.316, -0.186], [i * 0.052, 0.669, -0.237], 0.009);
    box(p, garden ? m.dark : m.wood, 0, 0.68, -0.242, 0.401, 0.113, 0.05, 0.024).rotation.x = -0.15;
    if (forest) {
      const tartan = paper(
        128,
        128,
        (c) => {
          c.fillStyle = '#a13525';
          c.fillRect(0, 0, 128, 128);
          for (let i = 0; i < 2; i++) {
            for (let j = 0; j < 5; j++) {
              c.fillStyle = ['#24151ca1', '#dda739cc', '#ffe1b1', '#3424209a', '#28213072'][j];
              c.fillRect([4, 66, 72, 83, 108][j], 0, [42, 2, 3, 13, 3][j], 128);
            }
            c.translate(128, 0);
            c.rotate(pi / 2);
          }
        },
        21,
      );
      tartan.wrapS = tartan.wrapT = T.RepeatWrapping;
      tartan.repeat.set(3, 4);
      box(p, finish('#fff', tartan), 0.089, 0.56, -0.245, 0.244, 0.374, 0.104, 0.024).rotation.x = -0.15;
    }
  }
  const { top, work, pad, under } = deskPlan(key, contacts);
  ctx.top = top;
  shade(p, 0, 0.004, 0.414, 3.24, 1.663, 0.31);
  shade(p, 0, 0.0043, 0.172, 0.872, 0.986, 0.42);
  shade(p, 0, 0.0046, 0.076, 0.689, 0.445, 0.63);
  for (const s of [-1, 1]) shade(p, s * 0.786, 0.004, 0.463, 0.486, 1.157, 0.42);
  const wood = garden ? m.dark : forest ? m.light : m.wood;
  for (const x of [-0.709, 0.704]) shade(p, x, top + 0.00023, 0.473, 0.536, 0.47, 0.343);
  if (forest) {
    // Three edge-joined timbers. The top face and wrist plane stay level.
    const slabs = [wood, m.mat('#e2a96c', 0.61), m.mat('#ecb77b', 0.59)];
    for (let j = 0; j < 3; j++) {
      box(
        p,
        slabs[j],
        0,
        (under + top) / 2,
        0.146 + (0.62 * (j + 0.5)) / 3,
        1.896,
        top - under,
        0.62 / 3 - 0.0007,
        0.005,
      );
    }
  } else box(p, wood, 0, (under + top) / 2, 0.456, 1.896, top - under, 0.62, 0.008);
  box(
    p,
    key === 'ink' ? m.silk('#94a28a') : city || forest ? m.hide : nordic ? m.light : m.wood,
    -0.045,
    top + pad / 2,
    0.418,
    0.934,
    pad,
    0.51,
    0.003,
  );
  for (const s of [-1, 1]) {
    const x = 0.798 * s;
    for (const z of [0.226, 0.68]) {
      if (city || garden)
        box(p, city ? m.rim : m.dark, x, under / 2, z, garden ? 0.078 : 0.041, under, 0.056, 0.004);
      if (nordic)
        beam(
          p,
          m.wood,
          [x, 0.015, z + (z > 0.5 ? 0.048 : -0.048)],
          [x, under, z > 0.5 ? 0.53 : 0.382],
          0.06,
          0.065,
          0.004,
        );
      if (forest) beam(p, m.wood, [x, 0.03, z], [x - 0.023 * s, under, z], 0.119, 0.081, 0.009);
      shade(p, x, 0.004, z, 0.254, 0.209, 0.42);
    }
    if (!garden)
      box(
        p,
        city ? m.rim : m.wood,
        x,
        city ? 0.026 : forest ? 0.051 : 0.213,
        0.456,
        forest ? 0.148 : 0.059,
        forest ? 0.092 : 0.05,
        0.571,
        0.006,
      );
    box(p, city ? m.rim : wood, x, under - 0.031, 0.458, 0.076, 0.061, 0.566, 0.005);
  }
  box(p, city ? m.rim : wood, 0, under - 0.026, 0.668, 1.61, 0.051, 0.029, 0.004);
  if (bag) {
    const z = nordic ? 0.502 : city ? 0.49 : 0.443;
    const scale = { ink: 0.8, garden: 0.78, forest: 0.756, loft: 0.83, nordic: 0.81 }[key];
    const mount = 1.055;
    rod(p, m.brass, [0.928, top - 0.023, z], [mount + 0.028, top - 0.023, z], 0.012);
    bead(p, m.brass, mount + 0.03, top - 0.02, z, 0.019);
    const g = hangingBag(p, bag);
    g.position.set(mount, top - 0.004, z);
    g.rotation.y = 0.93;
    g.scale.multiplyScalar(Math.min(scale, (top - 0.046) / 0.68));
    shade(p, mount, 0.006, z, 0.455, 0.528, 0.29);
  }
}

export function windowScene(ctx, dusk) {
  const [day, moon] = ctx.sky.slice(0, 2).map((image) => {
    const tex = new T.Texture(image);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  });
  const scenery = new T.MeshBasicMaterial({ map: day });
  scenery.onBeforeCompile = (s) => {
    s.uniforms.moon = { value: moon };
    s.uniforms.dusk = dusk;
    s.fragmentShader =
      'uniform sampler2D moon;uniform float dusk;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= mix(texture2D(map,vMapUv)*vec4(1.27,1.18,1.08,1.),texture2D(moon,vMapUv),dusk);',
      );
  };
  ctx.moon = moon;
  return scenery;
}
