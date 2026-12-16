import * as T from 'three';
import { finish } from '../model.js';
import { paper, random } from '../paint.js';

// Generate a continuous sheet of stock. Cut each rail at a different place
// on the sheet, with the fibres running along the length of the part.
export function mill(geo, x, y, z, w, h, d, cedar = false) {
  const { position: p, normal: n, uv } = geo.attributes;
  const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  const offset = Math.sin(98 * x + 13 * y + 8 * z);
  // Select a strip from the eight sawn cuts. Keep a safe gutter at all
  // four edges, even on the bevel. Flip boards, never tile a mirror seam.
  const size = [w, h, d];
  const seed = Math.abs(Math.sin(1543 * x + 893 * y + 694 * z + 13.71 * w + 51.7 * h) * 63714);
  const strip = Math.floor(seed) % 8;
  const along = seed % 1,
    across = (seed * 23.71) % 1;
  const run = Math.min(0.94, size[L] / (3.6 + 0.94 * across));
  const dir = strip % 2 === 0 ? 1 : -1;
  const u0 = 0.5 + (along - 0.5) * (0.96 - run);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i)),
      nz = Math.abs(n.getZ(i));
    const face = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
    const a = face === L ? (L + 1) % 3 : L,
      b = 3 - face - a;
    if (cedar) {
      const depth = Math.min(0.825, size[b] / 0.215);
      const v0 = strip + 0.5 + (across - 0.5) * (0.85 - depth);
      uv.setXY(
        i,
        u0 + (dir * p.getComponent(i, a) * run) / size[L],
        v0 + ((along > 0.53 ? 1 : -1) * p.getComponent(i, b) * depth) / size[b],
      );
      continue;
    }
    uv.setXY(
      i,
      0.5 + offset * 0.449 + p.getComponent(i, a) / 1.78,
      0.5 + offset * 0.734 + p.getComponent(i, b) / 0.477,
    );
  }
}
function stock(c) {
  const w = 1024,
    h = 512;
  c.fillStyle = '#fffbf1';
  c.fillRect(0, 0, w, h);
  const rnd = random(2491);
  const knots = [
    [202, 308, 74, 27],
    [744, 129, 99, 28],
    [539, 442, 46, 13],
  ];
  function warp(x, y) {
    let u =
      y +
      4 * Math.sin(0.009 * x + y * 0.026) +
      1.4 * Math.sin(0.021 * x - y * 0.024) +
      0.57 * Math.sin(0.044 * x + 0.17 * y);
    for (const [kx, ky, a, b] of knots) {
      const q = (y - ky) / b;
      u += b * 0.66 * q * Math.exp(-(((x - kx) / a) ** 2 + q * q));
    }
    return u;
  }
  for (let i = 0; i < 1100; i++) {
    const y = rnd() * h,
      bold = i % 9 === 0;
    c.beginPath();
    c.strokeStyle = bold ? '#5c261014' : i % 4 ? '#782b0e25' : '#fff9ecf0';
    c.lineWidth = bold ? 3 + rnd() * 9 : 0.24 + rnd() * 1.37;
    for (let x = 0; x <= w; x += 4) c.lineTo(x, warp(x, y) + rnd() * 0.46);
    c.stroke();
  }
  for (const [x, y, a, b] of knots) {
    for (let i = 1; i < 12; i++) {
      c.strokeStyle = i % 3 ? '#6327083f' : '#ffedb9a1';
      c.beginPath();
      c.ellipse(x, y, a * i * 0.034, b * i * 0.022, -0.025, 0, 6.284);
      c.stroke();
    }
  }
  for (let i = 0; i < 4800; i++) {
    c.fillStyle = i % 2 ? '#73321c29' : '#fff6e7a8';
    c.fillRect(w * rnd(), h * rnd(), 2 + 18 * rnd(), 0.2 + rnd());
  }
}
function patina(c, seed) {
  const r = random(seed);
  c.fillStyle = '#fdfbf7';
  c.fillRect(0, 0, 512, 512);
  for (const [count, max, alpha] of [
    [440, 62, '08'],
    [3700, 9, '0b'],
    [2700, 1.73, '2d'],
  ]) {
    for (let i = 0; i < count; i++) {
      c.fillStyle = (i % 3 ? '#815f47' : '#ffffff') + alpha;
      c.beginPath();
      c.arc(512 * r(), 512 * r(), max * r(), 0, 6.284);
      c.fill();
    }
  }
}
function weave(c) {
  const r = random(7445);
  c.fillStyle = '#e8dfcf';
  c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 128; i++) {
      const x = i * 4,
        y = j * 8 + (i % 2) * 4;
      c.fillStyle = '#87624779';
      c.fillRect(x, y, 4, 8);
      c.fillStyle = '#fff9ef';
      c.fillRect(x + 0.4, y + r(), 3.3, 6);
      c.fillStyle = '#65544239';
      c.fillRect(x + 0.5, y + 2, 1, 5);
    }
}
export function materials(key, environment, boards = []) {
  const cedar = key === 'forest';
  const stockMap = (image, srgb = false) => {
    const t = new T.Texture(image);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.repeat.set(1, 1 / 8);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  const wood = cedar ? stockMap(boards[0], true) : paper(1024, 512, stock, 16);
  const relief = cedar ? stockMap(boards[1]) : null;
  if (!cedar) wood.wrapS = wood.wrapT = T.MirroredRepeatWrapping;
  const plaster = paper(
    512,
    512,
    (c) => {
      patina(c, 219);
      c.fillStyle = key === 'nordic' ? '#fffcf4bb' : key === 'garden' ? '#fff6e384' : '#fffcfa09';
      c.fillRect(0, 0, 512, 512);
    },
    key === 'loft' ? 32 : 19,
  );
  const pore = paper(512, 512, (c) => patina(c, 51), 42);
  const woven = paper(512, 512, weave, 31);
  function surface(color, map, roughness, metal = 0, bump = 0.0, reflection = 0.51) {
    const s = finish(color, map, roughness, metal);
    if (bump) {
      s.bumpMap = map;
      s.bumpScale = bump;
    }
    if (roughness < 0.7) {
      s.envMap = environment;
      s.envMapIntensity = reflection;
    }
    return s;
  }
  const [a, b, c, d, e] = {
    loft: ['#995d44', '#5d3326', '#ca946b', '#b59c8f', '#9d4837'],
    nordic: ['#ffdfa9', '#d7a46d', '#fff5e1', '#fffdf8', '#648da0'],
    forest: ['#d69059', '#785035', '#e8ab67', '#e2b886', '#8d3c28'],
    ink: ['#8d5433', '#583226', '#c28b58', '#ffeaca', '#b5442c'],
    garden: ['#e3a366', '#885038', '#eec99f', '#ffeed1', '#858347'],
  }[key];
  const mat = (v, r = 0.48) => {
    if (cedar) {
      // A dry matte finish. The colour texture is sRGB, the two surface
      // channels are linear data and don't inherit the darkness of a knot.
      const m = finish(v, wood, Math.max(0.89, Math.min(1, 1.17 - r * 0.48)));
      m.bumpMap = relief;
      m.bumpScale = 0.00143;
      m.roughnessMap = relief;
      m.envMapIntensity = 0.127;
      m.userData = { timber: true, cedar: true };
      return m;
    }
    const m = surface(v, wood, r, 0, 0.00113, 0.33);
    m.userData.timber = true;
    m.roughnessMap = wood;
    return m;
  };
  const warm = finish('#ffe68a', null, 0.35, 0.02);
  warm.emissive.set('#ff982d');
  warm.emissiveIntensity = 2.35;
  const silk = (v) => surface(v, woven, 0.98, 0, 0.00106);
  const ceramic = (v) => surface(v, pore, 0.24, 0.018, 0.00039, 0.86);
  const brass = surface('#efb65d', null, 0.249, 0.74, 0, 1.29),
    steel = surface('#454345', pore, 0.329, 0.66, 0.0003, 1.06);
  return {
    wood: mat(a),
    dark: mat(b, 0.405),
    light: mat(c, 0.517),
    plaster: surface(d, plaster, 0.926, 0, 0.003),
    cloth: silk(e),
    mat,
    silk,
    brass,
    steel,
    warm,
    ceramic,
    basalt: surface('#78716b', pore, 0.725, 0, 0.0029),
    pottery: surface('#eed9bc', pore, 0.671, 0.01, 0.0016),
    chalk: ceramic('#fff4d8'),
    rim: surface('#29272a', pore, 0.396, 0.34, 0.00043, 0.79),
    core: new T.MeshBasicMaterial({ color: '#fff3c4' }),
    tile: (v) => surface(v, plaster, 0.35, 0.095, 0.0012, 0.415),
    soot: surface('#393339', pore, 0.62, 0.21, 0.0014, 0.65),
    fabric: woven,
    hide: surface('#623d2a', pore, 0.616, 0, 0.0013, 0.26),
  };
}
