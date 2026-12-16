// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { breeze, ridge } from './breeze.js';
import { hangingBag } from '../bags.js';
import { gamepad } from './gamepad.js';
import {
  T,
  B,
  G,
  S,
  R,
  C,
  mat,
  brass,
  mesh,
  tex,
  ink,
  plate,
  arch,
  ground,
  courtyard,
  leaf,
  planter,
  seeded,
  tau,
  ring,
  face,
} from './atelier.js';
import { binding } from './bindings.js';
import { tabby } from './tabby.js';
import { bonsai } from './bonsai.js';
const sage = '#a3b59b',
  dove = '#bfd0b4',
  ivory = '#efe2c7',
  bark = '#996d4b',
  oak = '#dab688',
  dark = '#395653',
  cream = '#f6edda';
function grain(c, w, h, seed, n = 18) {
  const rng = seeded(seed),
    b = c.getImageData(0, 0, w, h),
    p = b.data;
  for (let i = 0; i < p.length; i += 4) {
    const t = (rng() - 0.5) * n;
    for (let j = 0; j < 3; j++) p[i + j] += t;
  }
  c.putImageData(b, 0, 0);
}
function woodfloor() {
  return tex(1536, 1280, (c, w, h) => {
    const rnd = seeded(21),
      L = 256,
      U = 64;
    c.fillStyle = '#c8a179';
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    c.rotate(Math.PI / 4);
    for (let i = -6; i <= 6; i++)
      for (let j = -21; j <= 21; j++)
        for (let k = 0; k < 2; k++) {
          c.save();
          c.translate(i * L + j * U + k * (L + U), i * L - j * U);
          if (k) c.rotate(Math.PI * 0.5);
          c.fillStyle = ['#f1d8b2', '#eed2a8', '#f0d8ae', '#eed4ad', '#f2dfbb', '#e4c69e'][
            Math.floor(rnd() * 6)
          ];
          c.fillRect(1, 1, L - 1, U - 1);
          for (let n = 0; n < 24; n++) {
            c.fillStyle = n % 3 ? '#90512d10' : '#fffaeb38';
            c.fillRect(2 + rnd() * 59, 2 + (U - 4) * rnd(), 35 + rnd() * 155, 0.7 + rnd());
          }
          c.restore();
        }
    grain(c, w, h, 51, 9);
  });
}
function kilim() {
  return tex(1200, 800, (c, w, h) => {
    c.fillStyle = '#829d94';
    c.fillRect(0, 0, w, h);
    const sand = '#f4e8cb',
      pink = '#d69c79',
      green = '#416565';
    const d = (x, y, r, t, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - r, y);
      c.lineTo(x, y + t);
      c.lineTo(x + r, y);
      c.lineTo(x, y - t);
      c.closePath();
      c.fill();
    };
    for (const [v, t, col] of [
      [8, 10, sand],
      [23, 12, pink],
      [39, 5, sand],
      [55, 5, green],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = t;
      c.strokeRect(v, v, w - 2 * v, h - 2 * v);
    }
    for (let i = -2; i <= 2; i++)
      for (let j = -3; j <= 3; j++) {
        const x = 600 + j * 161,
          y = 400 + i * 132;
        d(x, y, 34, 19, sand);
        d(x, y, 25, 12, '#829d94');
      }
    for (const [s, col] of [
      [308, green],
      [257, sand],
      [241, pink],
      [202, sand],
      [188, '#73998f'],
      [108, sand],
      [95, green],
      [54, pink],
      [35, sand],
    ])
      d(600, 400, s, s * 0.71, col);
    grain(c, w, h, 49, 25);
    for (let y = 1; y < h; y += 4) {
      c.fillStyle = '#fff8d51c';
      c.fillRect(0, y, w, 1);
    }
  });
}
function landscape(trees) {
  return ink(
    tex(800, 1100, (c, w, h) => {
      const r = seeded(701),
        sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#9fbab9');
      sky.addColorStop(0.7, '#ffdfaf');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff3c7';
      c.beginPath();
      c.arc(315, 300, 91, 0, tau);
      c.fill();
      // Preserve the established seed sequence for the distant mountains.
      for (let i = 0; i < 19 * 4; i++) r();
      ['#a5b9ab', '#7e9f93', '#537f76', '#375e58'].forEach((col, i) => ridge(c, r, i, col, trees));
      grain(c, w, h, 481, 20);
    }),
  );
}
export function panel(o, w, side = false) {
  const stucco = mat('#ffffff', {
    map: tex(768, 620, (c, w, h) => {
      c.fillStyle = '#ede4d3';
      c.fillRect(0, 0, w, h);
      grain(c, w, h, 41, 14);
    }),
  });
  B(o, stucco, 0, 2.68, -0.083, w, 5.24, 0.18, 0.015);
  B(o, sage, 0, 0.828, 0.015, w, 1.505, 0.126, 0.017);
  for (let i = 0; i <= 8; i++)
    B(o, dove, (w - 0.105) * (i / 8 - 0.5), 0.83, 0.097, 0.061, 1.424, 0.046, 0.008);
  for (const [y, h, d, c] of [
    [0.161, 0.153, 0.17, '#85997d'],
    [1.532, 0.095, 0.158, '#81947e'],
    [1.602, 0.067, 0.217, '#d1d5b5'],
    [5.224, 0.091, 0.156, ivory],
    [5.329, 0.134, 0.291, oak],
  ])
    B(o, c, 0, y, 0, w + 0.075, h, d, 0.016);
  for (const i of [-1, 1]) B(o, oak, i * (w / 2 - 0.045), 2.677, -0.042, 0.135, 5.27, 0.252, 0.012);
  B(o, sage, 0, 0.806, -0.176, w - 0.16, 1.44, 0.033, 0.008);
  for (const y of [1.552, 5.22]) B(o, oak, 0, y, -0.18, w, 0.068, 0.061, 0.009);
}
function window(o) {
  const x = -0.44,
    r = 1.606,
    y = 1.674,
    h = 1.553;
  const shape = new T.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(-r, h);
  shape.absarc(0, h, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.closePath();
  const geo = new T.ShapeGeometry(shape, 48),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (0.5 * uv.getX(i)) / r, uv.getY(i) / (h + r));
  const trees = [],
    pane = mesh(o, 'Layered hills beyond the arch', geo, landscape(trees), x, y, 0.044);
  pane.castShadow = false;
  pane.userData.keep = true;
  pane.userData.weather = breeze(pane, trees);
  arch(o, bark, x, y, 0.035, r * 2, h, 0.129, 0.11);
  arch(o, oak, x, y, 0.101, r * 2, h, 0.067, 0.068);
  B(o, oak, x, y + 0.78, 0.131, 0.087, h, 0.084, 0.01);
  B(o, oak, x, y + h, 0.129, 2 * r + 0.03, 0.088, 0.082, 0.016);
  for (const a of [-0.754, 0, 0.754])
    R(o, ivory, [x, y + h, 0.129], [x + r * Math.sin(a), y + h + r * Math.cos(a), 0.129], 0.034);
  B(o, oak, x, y, 0.193, 3.72, 0.118, 0.473, 0.036);
}
export function books(o, x, y, z, n, seed = 9) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const h = 0.478 + 0.242 * r(),
      w = 0.09 + 0.064 * r();
    const ink = ['#3c6063', '#b56f47', '#83947a', '#c69e62', '#44626a', '#805d50', ivory][i % 7];
    B(o, ink, x + w / 2, y + h / 2, z, w, h, 0.321, 0.008);
    B(o, ivory, x + w / 2, y + h - 0.006, z, w - 0.024, 0.014, 0.283);
    for (const a of [0.109, 0.824]) B(o, '#ecd39a', x + w / 2, y + a * h, z + 0.162, w * 0.61, 0.012, 0.006);
    x += w + 0.014;
  }
}
export function globe(o, x, y, z) {
  const d = G(o, 'Celestial globe', x, y, z, -0.25);
  C(d, oak, 0, 0.043, 0, 0.212, 0.08, 0.23);
  C(d, brass, 0, 0.136, 0, 0.032, 0.176, 0.096);
  const g = G(d, 'Tilted axis', 0, 0.511, 0);
  g.rotation.z = -0.39;
  ring(g, brass, 0, 0, 0, 0.362, 0.016);
  R(g, brass, [0, -0.392, 0], [0, 0.403, 0], 0.016);
  const sheet = tex(768, 384, (c, w, h) => {
    c.fillStyle = '#6b9a9d';
    c.fillRect(0, 0, w, h);
    const r = seeded(35);
    for (let i = 0; i < 14; i++) {
      c.save();
      c.translate(w * r(), h * (0.24 + 0.58 * r()));
      c.fillStyle = '#d3c999';
      c.beginPath();
      for (let j = 0; j < 42; j++) {
        const a = (j * tau) / 42;
        c.lineTo((24 + r() * 56) * Math.cos(a), (24 + r() * 29) * Math.sin(a));
      }
      c.fill();
      c.restore();
    }
    c.fillStyle = '#fff6de88';
    for (let i = 0; i < 24; i++) {
      c.fillRect(i * 32, 0, 2, h);
      c.fillRect(0, i * 32, w, 2);
    }
  });
  mesh(g, 'Cartography', new T.SphereGeometry(0.304, 48, 32), mat('#fff', { map: sheet }));
  ring(g, brass, 0, 0, 0, 0.321, 0.006, true);
}
function hangBag(o, id) {
  const rack = G(o, 'Hall pegs', -2.54, 2.175, 0);
  const pegR = 0.045,
    capZ = 0.316,
    spacing = 0.31;
  B(rack, oak, 0, 0.007, 0.106, 1.594, 0.112, 0.127, 0.016);
  for (let i = -2; i <= 2; i++) {
    const x = i * spacing;
    face(rack, bark, x, 0, 0.229, pegR, 0.177);
    face(rack, bark, x, 0, capZ, 0.052, 0.033);
    ring(rack, bark, x, 0, capZ + 0.014, 0.045, 0.007);
    face(rack, brass, x, 0, capZ + 0.018, 0.015, 0.005);
  }
  const item = hangingBag(rack, id);
  item.position.set(-spacing, 0, 0.215);
  item.scale.multiplyScalar(1 / 0.38);
}
function furnishings(o, bag) {
  for (const [y, w] of [
    [3.727, 2.774],
    [2.766, 2.383],
  ]) {
    B(o, oak, 2.247, y, 0.271, w, 0.102, 0.548, 0.019);
    for (const s of [-1, 1])
      R(
        o,
        bark,
        [2.247 + s * (w * 0.39), y - 0.28, 0.055],
        [2.247 + s * (w * 0.39), y - 0.044, 0.384],
        0.026,
      );
  }
  books(o, 1.007, 3.779, 0.257, 9);
  books(o, 2.522, 2.817, 0.278, 4, 944);
  gamepad(o);
  const pot = planter(o, 3.168, 0.271, 0.177, 0.247, '#b97959', 0, 3.777);
  for (let i = 0; i < 10; i++)
    leaf(
      pot,
      i % 2 ? '#628972' : '#90ac75',
      [0, 0.192, 0],
      [Math.cos(i * 2.4) * 0.312, 0.53 + 0.169 * Math.cos(i), Math.sin(i * 2.4) * 0.262],
      0.071,
      0.033,
    );
  const bird = G(o, 'Wren', 2.605, 3.806, 0.325, -0.89);
  S(bird, '#d69c53', 0, 0.102, 0, 0.119, 0.091, 0.149);
  S(bird, '#e3b679', 0, 0.185, 0.127, 0.096);
  S(bird, bark, 0, 0.17, 0.24, 0.031, 0.032, 0.054);
  for (let i of [-1, 1]) S(bird, dark, 0.071 * i, 0.203, 0.166, 0.015);
  const g = G(o, 'Sage cabinet', 2.194, 0.088, 0.645);
  for (let i of [-1, 1])
    for (let k of [-1, 1]) R(g, bark, [1.09 * i, 0, 0.382 * k], [1.027 * i, 0.291, 0.327 * k], 0.05, 0.082);
  B(g, bark, 0, 0.682, 0, 2.474, 0.942, 0.908, 0.045);
  for (const i of [-1, 1]) {
    B(g, sage, i * 0.589, 0.685, 0.465, 1.153, 0.844, 0.066, 0.022);
    B(g, dove, i * 0.589, 0.685, 0.502, 1.019, 0.732, 0.026, 0.016);
    S(g, brass, 0.187 * i, 0.89, 0.557, 0.046);
  }
  B(g, oak, 0, 1.187, 0, 2.587, 0.108, 1.016, 0.027);
  const bons = bonsai(g, 0.598, 1.239, 0.045);
  bons.scale.setScalar(1.19);
  for (let i = 0; i < 2; i++)
    B(g, i ? dark : '#b47954', -0.603, 1.298 + i * 0.112, 0.045, 0.86, 0.108, 0.521, 0.021).rotation.y =
      0.1 - i * 0.2;
  globe(g, -0.654, 1.47, 0.045);
  if (bag) hangBag(o, bag);
}
export function studio(scene, bag, showCat = true) {
  const room = courtyard(scene, 'Sketch studio'),
    { floor, left, back } = room;
  back.position.z = -3.404;
  left.position.x = -4.025;
  ground(floor, '#494537', '#d8ac70', 8.388, 7.137);
  B(floor, oak, 0, 0.011, 0, 8.374, 0.14, 7.126, 0.048);
  plate(floor, mat('#fff', { map: woodfloor() }), 0, 0.082, 0, 8.224, 7.021, true);
  plate(floor, mat('#fff', { map: kilim() }), -0.01, 0.09, 0.371, 5.317, 3.795, true);
  for (let i = 0; i < 130; i++)
    for (const k of [-1, 1]) B(floor, ivory, i * 0.04 - 2.576, 0.087, 0.367 + 1.926 * k, 0.017, 0.008, 0.084);
  panel(left, 6.884);
  panel(back, 8.154);
  window(left);
  furnishings(back, bag);
  const outer = G(left, 'Exterior arch', -0.88, 0, -0.196, Math.PI);
  window(outer);
  B(outer, '#95ab8d', -0.44, 1.471, 0.239, 2.68, 0.366, 0.389, 0.035);
  for (let j = 0; j < 28; j++) {
    const x = -1.576 + j * 0.086,
      h = 1.725 + 0.097 * Math.sin(j * 2.566);
    leaf(
      outer,
      j % 2 ? '#5b775e' : '#82a172',
      [x, 1.609, 0.269],
      [x + 0.125 * Math.sin(j), h, 0.423 + 0.11 * Math.cos(j * 1.7)],
      0.067,
      0.032,
    );
    if (j % 3 === 0) S(outer, j % 2 ? '#dda283' : '#faf1d1', x, h, 0.453, 0.056);
  }
  binding(room);
  if (__HAS_CAT__ && showCat) room.update = tabby(floor, -3.024, 2.183);
  return room;
}
