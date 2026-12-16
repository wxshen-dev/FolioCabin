// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, G, S, R, C, tau, seeded, mat, tex, mesh, tube, contact } from './atelier.js';
const pi = Math.PI,
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (f, a = 0, b = 1) => Math.min(b, Math.max(a, f)),
  sq = (x) => x * x;
const gauss = (x, y, w, h) => Math.exp(-sq(x / w) - sq(y / h));
const triangle = new T.Vector3();
function grid(parent, name, material, columns, rows, point, flip = false, wrap = 0) {
  const positions = [],
    uv = [],
    index = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns,
        v = j / rows,
        a = j * (columns + 1) + i;
      positions.push(...point(u, v));
      uv.push(u, v);
      if (i < columns && j < rows) {
        const b = a + 1,
          d = a + columns + 1,
          c = d + 1;
        if (flip) index.push(a, d, b, b, d, c);
        else index.push(a, b, d, b, c, d);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  if (wrap) {
    const normals = g.attributes.normal;
    for (let k = 0; k <= (wrap === 1 ? rows : columns); k++) {
      const i = wrap === 1 ? k * (columns + 1) : k,
        j = i + (wrap === 1 ? columns : rows * (columns + 1));
      triangle
        .set(
          normals.getX(i) + normals.getX(j),
          normals.getY(i) + normals.getY(j),
          normals.getZ(i) + normals.getZ(j),
        )
        .normalize();
      for (const a of [i, j]) normals.setXYZ(a, triangle.x, triangle.y, triangle.z);
    }
  }
  return mesh(parent, name, g, material);
}
// Work in the coat's own coordinates. Warped pigment edges and short grain follow the fur.
function hairs(c, w, h, along, seed) {
  const rand = seeded(seed),
    im = c.getImageData(0, 0, w, h),
    p = im.data,
    source = new Uint8ClampedArray(p);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = 4 * (y * w + x),
        r = rand() + rand() - 1,
        s = Math.sin(0.041 * x + 0.033 * y) * 0.6 + 0.6 * Math.sin(0.095 * y - 0.02 * x);
      const col = clamp(x + Math.round(s + 2.6 * r), 0, w - 1),
        row = clamp(y + Math.floor(0.5 + 2.4 * (rand() - 0.5) + s), 0, h - 1);
      const b = 4 * (row * w + col);
      for (let j = 0; j < 3; j++) p[a + j] = source[b + j] + r * 15;
    }
  c.putImageData(im, 0, 0);
  for (let i = 0; i < w * h * 0.12; i++) {
    const x = rand() * w,
      y = rand() * h;
    const f = along
      ? 0.31 * Math.sin((y / h - 0.5) * tau)
      : y < h * 0.54
        ? -0.8 * Math.sin((x / w - 0.5) * tau)
        : 1.06 * Math.sin((x / w - 0.5) * tau);
    const a = (along ? 0 : pi / 2) + (rand() - 0.5) * 0.54 - f,
      len = rand() * 7 + 2;
    c.strokeStyle = rand() > 0.57 ? '#fff5d333' : '#240f0732';
    c.lineWidth = 0.44 + rand() * 0.76;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len * Math.cos(a), y + len * Math.sin(a));
    c.stroke();
  }
}
function paint(c) {
  return {
    wash(x, y, rx, ry, shade) {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const gr = c.createRadialGradient(0, 0, 0.12, 0, 0, 1);
      gr.addColorStop(0, shade);
      gr.addColorStop(1, shade.slice(0, 7) + '00');
      c.fillStyle = gr;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    },
    mark(col, ...p) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(...p.slice(i, i + 6));
      c.closePath();
      c.fill();
    },
  };
}
export function headFur(c, w, h) {
  const { wash, mark } = paint(c);
  c.fillStyle = '#6b5846';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(w / tau, -h / pi);
  wash(0, -0.01, 1.94, 1.4, '#b29c7b');
  wash(0, 0.96, 2.25, 0.83, '#352e27');
  wash(-0.95, 0.19, 0.66, 0.75, '#a8875a');
  wash(1.12, 0.06, 0.6, 0.8, '#987348');
  wash(0, -0.87, 1.74, 0.67, '#fff1ce');
  wash(0, -0.59, 0.81, 0.42, '#f6d4a0');
  wash(0, -0.11, 0.225, 0.63, '#bf8f61');
  for (let s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    // A continuous tawny cheek, with the light fur confined to the muzzle.
    wash(0.51, 0.112, 0.475, 0.349, '#c6a67e');
    wash(0.47, -0.151, 0.553, 0.353, '#897256dc');
    wash(0.73, -0.45, 0.46, 0.19, '#bf9e74');
    wash(0.194, -0.51, 0.272, 0.241, '#ffeac0');
    wash(0.22, 0.515, 0.22, 0.6, '#ddb077');
    mark(
      '#35271f',
      0.04,
      0.123,
      0.034,
      0.405,
      -0.047,
      0.636,
      0.014,
      1.51,
      0.107,
      1.3,
      0.089,
      0.911,
      0.095,
      0.752,
      0.11,
      0.54,
      0.066,
      0.492,
      0.04,
      0.123,
    );
    mark(
      '#3a2a22',
      0.09,
      0.103,
      0.12,
      0.385,
      0.29,
      0.48,
      0.25,
      0.659,
      0.233,
      0.86,
      0.172,
      0.91,
      0.311,
      1.51,
      0.423,
      1.093,
      0.262,
      0.906,
      0.361,
      0.732,
      0.365,
      0.513,
      0.134,
      0.491,
      0.09,
      0.103,
    );
    mark(
      '#463327',
      0.38,
      0.268,
      0.625,
      0.56,
      0.45,
      0.809,
      0.72,
      1.37,
      0.824,
      0.997,
      0.624,
      0.697,
      0.663,
      0.637,
      0.6,
      0.454,
      0.624,
      0.38,
      0.38,
      0.268,
    );
    mark(
      '#31231b',
      0.626,
      0.254,
      0.83,
      0.448,
      1.24,
      0.434,
      1.602,
      0.831,
      1.25,
      0.252,
      1.016,
      0.407,
      0.626,
      0.254,
    );
    mark(
      '#3c3025',
      0.514,
      0.128,
      0.835,
      0.158,
      1.035,
      0.252,
      1.582,
      0.22,
      1.326,
      0.133,
      0.894,
      0.005,
      0.514,
      0.128,
    );
    mark(
      '#29211b',
      0.559,
      -0.054,
      0.813,
      0.018,
      0.823,
      -0.194,
      1.52,
      -0.035,
      1.19,
      -0.399,
      0.865,
      -0.184,
      0.559,
      -0.054,
    );
    mark(
      '#473124',
      0.456,
      -0.319,
      0.858,
      -0.193,
      1.012,
      -0.538,
      1.414,
      -0.34,
      0.949,
      -0.722,
      0.892,
      -0.329,
      0.456,
      -0.319,
    );
    mark(
      '#513626',
      0.529,
      -0.54,
      0.678,
      -0.438,
      0.976,
      -0.679,
      1.37,
      -0.571,
      0.963,
      -0.869,
      0.888,
      -0.514,
      0.529,
      -0.54,
    );
    mark(
      '#4e3929bf',
      0.156,
      -0.008,
      0.16,
      -0.123,
      0.249,
      -0.179,
      0.369,
      -0.236,
      0.176,
      -0.194,
      0.14,
      -0.122,
      0.156,
      -0.008,
    );
    for (let j = 0; j < 5; j++) {
      const x = 1.39 + j * 0.354;
      mark(
        '#4a382a',
        x,
        -0.66,
        x + 0.255,
        0.069,
        x - 0.006,
        0.85,
        x + 0.39,
        1.454,
        x + 0.141,
        0.87,
        x + 0.45,
        0.004,
        x,
        -0.66,
      );
    }
    c.restore();
  }
  c.restore();
  hairs(c, w, h, false, 29);
}
function headCoat(prepared) {
  const map = tex(1536, 768, prepared ? (c) => c.drawImage(prepared, 0, 0) : headFur);
  return mat('#fff9ef', { map, roughness: 0.95 });
}
export function bodyFur(c, w, h) {
  const { wash, mark } = paint(c),
    rnd = seeded(364);
  const grad = c.createLinearGradient(0, 0, 0, h);
  for (let [p, col] of [
    [0, '#d4aa76'],
    [0.18, '#73604a'],
    [0.34, '#6b5c49'],
    [0.5, '#35322a'],
    [0.69, '#6e5e4b'],
    [0.85, '#92795c'],
    [1, '#dbb786'],
  ])
    grad.addColorStop(p, col);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  wash(775, 355, 296, 235, '#95602d');
  wash(674, 547, 242, 162, '#b58150');
  wash(312, 346, 182, 213, '#8c693c');
  wash(78, 528, 206, 436, '#433327');
  c.save();
  c.translate(0, h / 2);
  for (let s of [-1, 1]) {
    c.save();
    c.scale(1, s);
    for (let i = 0; i < 15; i++) {
      const x = i * 66 + 18 * rnd(),
        t = 21 + rnd() * 39,
        bend = x < 430 ? -45 - rnd() * 30 : 32 + rnd() * 113,
        y = i % 3 === 0 ? 231 + rnd() * 194 : 154 + rnd() * 138;
      mark(
        rnd() < 0.34 ? '#483425' : '#322820',
        x - t,
        -4,
        x - 42,
        104,
        x + bend + 42,
        y * 0.58,
        x + bend,
        y,
        x + bend - 41,
        y * 0.53,
        x - 72,
        147,
        x - t,
        -4,
      );
      if (i % 3 !== 1) {
        mark(
          '#453329',
          x + 10,
          23,
          x + 8,
          96,
          x + bend * 0.59 + 64,
          231,
          x + bend,
          373,
          x + bend * 0.86 + 35,
          217,
          x + 3,
          159,
          x + 10,
          23,
        );
      }
      if (i > 3)
        mark('#593d2e', x, 206, x - 67, 251, x + 61, 294, x + 68, 379, x + 44, 285, x - 20, 252, x, 206);
    }
    c.restore();
  }
  c.restore();
  wash(664, 461, 242, 136, '#b77b3380');
  wash(771, 319, 140, 154, '#9b6a3482');
  for (let i = 0; i < 89; i++) {
    const x = rnd() * w,
      y = 207 + 602 * rnd();
    wash(x, y, 14 + rnd() * 62, 10 + rnd() * 38, i % 3 ? '#241b1935' : '#ae764a46');
  }
  wash(75, 509, 184, 485, '#4c4339e0');
  wash(985, 490, 129, 415, '#684932d0');
  for (let j = 0; j < 4; j++) {
    const d = 46 * j;
    mark(
      '#352e28',
      490 + d,
      161,
      545 + d,
      215,
      489 + d,
      252,
      564 + d,
      325,
      517 + d,
      267,
      589 + d,
      220,
      490 + d,
      161,
    );
  }
  hairs(c, w, h, true, 756);
}
function bodyCoat(prepared) {
  const map = tex(1024, 1024, prepared ? (c) => c.drawImage(prepared, 0, 0) : bodyFur);
  return mat('#edefed', { map, roughness: 0.92 });
}

const rx = 0.329,
  ry = 0.266,
  rz = 0.269;
function faceDepth(x, y) {
  const xx = Math.abs(x);
  return (
    0.051 * gauss(xx - 0.065, y + 0.129, 0.084, 0.071) +
    0.052 * gauss(x, y + 0.084, 0.054, 0.109) +
    0.035 * gauss(xx - 0.164, y + 0.078, 0.097, 0.093) +
    0.022 * gauss(x, y + 0.207, 0.127, 0.065) +
    0.009 * gauss(xx - 0.118, y - 0.086, 0.104, 0.048) -
    0.016 * gauss(xx - 0.125, y - 0.012, 0.083, 0.048)
  );
}
function front(x, y) {
  const q = Math.sqrt(Math.max(0.0001, 1 - sq(x / rx) - sq(y / ry)));
  return rz * q + faceDepth(x, y) * Math.min(1, q * 2);
}
function ear(o, s) {
  const cup = G(o, 'Velvet ear', s * 0.165, 0.058, 0.031);
  const tx = tex(384, 256, (c, w, h) => {
    c.fillStyle = '#433325';
    c.fillRect(0, 0, w, h);
    const { wash } = paint(c);
    wash(190, 44, 77, 226, '#e7b878');
    c.fillStyle = '#e8bf85';
    c.beginPath();
    c.moveTo(133, 258);
    c.quadraticCurveTo(112, 88, 192, 8);
    c.quadraticCurveTo(263, 64, 254, 259);
    c.fill();
    c.fillStyle = '#cf8c66';
    c.beginPath();
    c.moveTo(147, 252);
    c.quadraticCurveTo(128, 90, 192, 25);
    c.quadraticCurveTo(244, 74, 237, 249);
    c.fill();
    wash(186, 202, 55, 111, '#6e412f');
    wash(193, 95, 44, 81, '#e9ac82');
    hairs(c, w, h, false, 432);
  });
  const earMat = mat('#fff3df', { map: tx, roughness: 0.91, side: T.DoubleSide });
  const curve = (u, v) => {
    const a = (u - 0.5) * tau,
      k = Math.cos(a),
      q = Math.sqrt(1 - v) * (0.998 - 0.455 * v);
    const x = s * (0.185 * v - 0.033 * sq(v)) + 0.137 * q * Math.sin(a);
    const z =
      -0.053 * v + 0.076 * q * k - 0.137 * q * Math.max(k, 0) ** 3 * Math.sin((0.06 + v * 0.933) * pi);
    return [x, 0.27 * v + 0.024 * sq(v), z];
  };
  grid(cup, 'Ear shell', earMat, 54, 36, curve, false, 1);
  for (let k = 0; k < 17; k++) {
    const v = 0.169 + k * 0.035,
      t = k % 2 === 1 ? 1 : -1;
    const a = curve(0.5 + t * 0.139, v),
      b = curve(0.5 + t * 0.063, v + 0.052);
    R(
      cup,
      k % 3 ? '#dfb681' : '#f5d6a2',
      [a[0], a[1], a[2] + 0.004],
      [b[0], b[1], b[2] + 0.017],
      0.0022,
      0.00014,
      5,
    );
  }
}
function sleep(head, s) {
  const lid = mat('#2c211b', { roughness: 0.96, side: T.DoubleSide });
  const fold = mat('#b99269', { roughness: 1, side: T.DoubleSide });
  for (let j = 0; j < 2; j++) {
    grid(head, j ? 'Closed eyelid' : 'Resting fold', j ? lid : fold, 44, 6, (u, v) => {
      const x = s * (0.0495 + 0.163 * u),
        k = Math.sin(Math.PI * u) ** 0.72;
      const y = 0.007 + 0.015 * u - 0.023 * k + (j ? 0 : 0.013 * k) + (v - 0.5) * k * (j ? 0.016 : 0.024);
      return [x, y, front(x, y) + 0.002 + 0.0027 * k * Math.sin(v * pi) + (j ? 0.0014 : 0)];
    });
  }
}
function whisker(o, points, r, c) {
  const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
  for (let i = 0; i < 8; i++) {
    const t = i / 8,
      k = (i + 1) / 8;
    const m = R(
      o,
      c,
      curve.getPoint(t).toArray(),
      curve.getPoint(k).toArray(),
      r * (1 - 0.76 * t),
      r * (1 - 0.76 * k),
      5,
    );
    m.castShadow = false;
  }
}
function portrait(g, coat) {
  const head = G(g, 'Tabby portrait', -0.499, 0.468, 0.302, -0.011);
  head.rotation.order = 'YXZ';
  head.rotation.x = 0.137;
  head.rotation.z = 0.153;
  grid(
    head,
    'Sculpted cheeks and nose bridge',
    headCoat(coat),
    148,
    98,
    (u, v) => {
      const a = tau * (u - 0.5),
        b = pi * (v - 0.5),
        y = ry * Math.sin(b),
        x = rx * Math.sin(a) * Math.cos(b),
        q = Math.cos(a) * Math.cos(b);
      return [x, y, rz * q + (q > 0 ? Math.min(1, q * 2) * faceDepth(x, y) : 0)];
    },
    false,
    1,
  );
  const stain = mat('#4c3025'),
    pale = mat('#f9e6c2');
  for (const s of [-1, 1]) {
    ear(head, s);
    sleep(head, s);
    for (let j = 0; j < 8; j++) {
      const px = s * (0.064 + (j % 3) * 0.023),
        py = -0.116 - 0.014 * Math.floor(j / 3) + 0.003 * Math.sin(j);
      S(head, '#996544', px, py, front(px, py) + 0.0007, 0.0035, 0.0026, 0.0026);
    }
    for (let i = 0; i < 6; i++) {
      const x = s * (0.081 + 0.009 * (i % 3)),
        y = -0.115 - 0.009 * i,
        z = front(x, y) + 0.0018;
      whisker(
        head,
        [
          [x, y, z],
          [s * 0.176, y + 0.036 - i * 0.006, z + 0.021],
          [s * 0.325, y + 0.044 - i * 0.011, z + 0.045],
          [s * (0.435 - 0.013 * i), y + 0.044 - i * 0.015, z + 0.033],
        ],
        0.0019,
        pale,
      );
    }
    for (let i = 0; i < 2; i++) {
      const x = s * (0.125 + 0.021 * i),
        y = 0.079 + 0.012 * i;
      whisker(
        head,
        [
          [x, y, front(x, y)],
          [s * 0.159, 0.138, front(x, y) + 0.031],
          [s * (0.233 + 0.043 * i), 0.199 - 0.018 * i, 0.267],
        ],
        0.00137,
        mat('#dfc499'),
      );
    }
  }
  const lip = (coords, r = 0.003) =>
    tube(
      head,
      'Muzzle line',
      coords.map(([x, y]) => [x, y, front(x, y) + 0.002]),
      r,
      stain,
      false,
      18,
      6,
    );
  lip([
    [0, -0.098],
    [0, -0.129],
    [0, -0.154],
  ]);
  for (let s of [-1, 1])
    lip(
      [
        [0, -0.154],
        [s * 0.023, -0.164],
        [s * 0.056, -0.167],
        [s * 0.081, -0.158],
      ],
      0.0028,
    );
  const snout = G(head, 'Rosewood nose', 0, -0.092, front(0, -0.092) + 0.001);
  for (let i = 0; i < 2; i++) {
    const shape = new T.Shape(),
      r = i ? 0.86 : 1;
    shape.moveTo(-0.033 * r, 0.001);
    shape.bezierCurveTo(-0.045 * r, 0.021, 0.045 * r, 0.021, 0.033 * r, 0.001);
    shape.quadraticCurveTo(0, -0.039 * r, -0.033 * r, 0.001);
    mesh(
      snout,
      'Nose leather',
      new T.ExtrudeGeometry(shape, {
        depth: 0.005,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 3,
      }),
      i ? mat('#ce806c') : stain,
      0,
      0,
      i * 0.005,
    );
  }
  for (const i of [-1, 1])
    S(snout, '#6d4033', 0.022 * i, 0.002, 0.013, 0.009, 0.0035, 0.0035).rotation.z = 0.34 * i;
  return head;
}

function torso(parent, coat) {
  const arch = G(parent, 'Loaf · tucked paws', 0, 0.203, 0);
  const flank = grid(
    arch,
    'Shoulder, flanks and tucked haunches',
    bodyCoat(coat),
    116,
    92,
    (u, v) => {
      const t = (u - 0.5) * pi,
        a = tau * (v - 0.5),
        x = 0.072 + 0.745 * Math.sin(t),
        k = Math.cos(t) ** 0.74;
      const rump = Math.exp(-sq((x - 0.45) / 0.38)),
        shoulder = Math.exp(-sq((x + 0.32) / 0.244)),
        c = Math.cos(a);
      const near = 0.5 + 0.5 * Math.tanh(8 * (x + 0.16)),
        tuck = Math.exp(-sq((x + 0.215 + 0.116 * c) / 0.127));
      const up = k * (0.29 + 0.047 * rump + 0.025 * shoulder + 0.046 * near),
        ht = up * c;
      const y = 0.241 + 0.056 * rump + 0.034 * near + (ht < 0 ? Math.max(ht, -0.276 + 0.116 * sq(ht)) : ht);
      const limb = 0.075 * tuck - 0.027 * Math.exp(-sq((x + 0.031 + 0.099 * c) / 0.059));
      const z = -0.09 + Math.sin(a) * k * (0.301 + 0.103 * near + 0.121 * rump + limb + 0.035 * shoulder);
      return [x, y, z];
    },
    true,
    2,
  );
  const coords = flank.geometry.attributes.uv;
  for (let i = 0; i < coords.count; i++) {
    const u = coords.getX(i),
      v = coords.getY(i),
      q = (u - 0.5) * pi;
    coords.setXY(i, 0.5 + 0.5 * Math.sin(q), 0.5 + (v - 0.5) * Math.cos(q) ** 0.694);
  }
  // The tucked tail follows the belly and graduates to a dark tip.
  const path = new T.CatmullRomCurve3(
    [
      [0.499, 0.197, -0.25],
      [0.754, 0.13, -0.089],
      [0.738, 0.125, 0.146],
      [0.521, 0.12, 0.329],
      [0.332, 0.118, 0.395],
      [0.103, 0.116, 0.39],
      [-0.094, 0.123, 0.379],
      [-0.236, 0.113, 0.339],
    ].map((x) => new T.Vector3(...x)),
  );
  const tail = tex(768, 224, (c, w, h) => {
    c.fillStyle = '#685340';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      c.beginPath();
      const x = i * 78;
      for (let j = 0; j <= h; j++) c.lineTo(x + 12 * Math.sin(j * 0.028 + i), j);
      for (let j = h; j >= 0; j--) c.lineTo(x + 35 + 9 * Math.sin(j * 0.037 + i), j);
      c.fillStyle = i % 3 ? '#392c24' : '#473226';
      c.fill();
    }
    c.fillStyle = '#312a25';
    c.fillRect(661, 0, 111, h);
    hairs(c, w, h, true, 33);
  });
  grid(
    arch,
    'Ringed tail',
    mat('#e5e5d5', { map: tail, roughness: 0.98 }),
    92,
    32,
    (u, v) => {
      const q = path.getPoint(u),
        dir = path.getTangent(u),
        a = v * tau,
        r = (0.114 - u * 0.031) * Math.sqrt(1 - sq(Math.max(0, (u - 0.907) / 0.093)));
      return [q.x + r * dir.z * Math.sin(a), q.y + r * Math.cos(a), q.z - r * dir.x * Math.sin(a)];
    },
    false,
    2,
  ).material.side = T.DoubleSide;
  const toes = G(arch, 'Folded front paws', -0.447, 0.056, 0.19, 0.043);
  for (const s of [-1, 1]) {
    S(toes, '#91745a', 0.116 * s, 0.011, 0.006, 0.117, 0.079, 0.171);
    for (let k = -1; k <= 1; k++)
      S(
        toes,
        k ? '#a58865' : '#a98a67',
        0.116 * s + 0.043 * k,
        -0.008,
        0.123 + 0.008 * (1 - Math.abs(k)),
        0.055,
        0.052,
        0.059,
      );
  }
  return arch;
}
export function tabby(parent, x, z, fur) {
  const g = G(parent, 'Window tabby', x, 0.09, z, 0.256);
  g.scale.setScalar(0.906);
  contact(g, 0, 0.003, 0, 2.66, 1.955, 0.56);
  const linen = tex(768, 288, (c, w, h) => {
    const rnd = seeded(2137);
    c.fillStyle = '#99b2a6';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 54000; i++) {
      c.fillStyle = rnd() > 0.5 ? '#4971611c' : '#fffbe023';
      c.fillRect(rnd() * w, rnd() * h, 1.5, 0.75);
    }
  });
  const pillow = mat('#ffffff', { roughness: 0.96, map: linen, vertexColors: true }),
    colors = [];
  const cushion = grid(
    g,
    'Sage cushion',
    pillow,
    156,
    70,
    (u, v) => {
      const a = tau * u,
        b = (v - 0.5) * pi;
      const r = Math.cos(b) ** 0.68 * (1 + 0.006 * Math.sin(15 * a) + 0.005 * Math.sin(9 * a + 4 * b));
      const x = 1.018 * Math.sin(a) * r,
        z = 0.747 * Math.cos(a) * r;
      const shadow = Math.max(
        gauss(x + 0.48, z - 0.291, 0.319, 0.235),
        gauss(x - 0.024, z + 0.038, 0.658, 0.436),
        gauss(x - 0.33, z - 0.232, 0.415, 0.196),
      );
      const occlusion = clamp((shadow - 0.069) * 1.34) * Math.min(1, 3 * Math.max(0, b));
      colors.push(1 - 0.81 * occlusion, 1 - 0.842 * occlusion, 1 - 0.809 * occlusion);
      return [
        x,
        0.126 + 0.129 * Math.sin(b) - 0.039 * Math.max(0, Math.sin(b)) ** 5,
        0.747 * Math.cos(a) * r,
      ];
    },
    false,
    1,
  );
  cushion.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const seam = [];
  for (let i = 0; i < 100; i++) {
    const a = (tau * i) / 100,
      r = 1 + 0.006 * Math.sin(15 * a) + 0.005 * Math.sin(9 * a);
    seam.push([1.018 * Math.sin(a) * r, 0.126, 0.747 * Math.cos(a) * r]);
  }
  tube(g, 'Linen piping', seam, 0.009, mat('#e5d6af'), true, 188, 7);
  contact(g, 0, 0.207, 0, 1.928, 1.27, 0.47);
  const chest = torso(g, fur?.body),
    head = portrait(g, fur?.head);
  return (t) => {
    const breath = Math.sin(t * 1.93 + 0.11);
    chest.scale.y = 1 + breath * 0.012;
    head.position.y = 0.468 + 0.0011 * breath;
    head.rotation.x = 0.137 + 0.0019 * breath;
  };
}
