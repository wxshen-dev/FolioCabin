// Isolated from the owner's My Portfolio room. Keep the procedural geometry
// in its native units. No dependency on the portrait, room bundle or personal assets.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V = (...p) => new T.Vector3(...p);
const orb = new T.SphereGeometry(1, 28, 20);
const mat = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: 0.62, ...options });
const iron = () => mat('#514950', { metalness: 0.62, roughness: 0.41 });
function swatch(name, x = 1, y = 1) {
  const t = new T.Texture();
  t.name = name;
  t.repeat.set(x, y);
  return t;
}
function group(p, name) {
  const g = new T.Group();
  g.name = name;
  p.add(g);
  return g;
}
function mesh(p, name, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.name = name;
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  p.add(o);
  return o;
}
function box(p, n, x, y, z, w, h, d, m, r = 0) {
  return mesh(
    p,
    n,
    r
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.48, h * 0.48, d * 0.48))
      : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
function ball(p, n, x, y, z, rx, ry, rz, m) {
  const o = mesh(p, n, orb, m, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
function cylinder(p, n, x, y, z, top, bottom, h, m, segs = 32) {
  return mesh(p, n, new T.CylinderGeometry(top, bottom, h, segs), m, x, y, z);
}
function rod(p, n, a, b, r1, r2, m, seg = 14) {
  const l = V(...a),
    h = V(...b),
    v = h.clone().sub(l);
  const o = cylinder(p, n, 0, 0, 0, r2, r1, v.length(), m, seg);
  o.position.copy(l).lerp(h, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return o;
}
function tube(p, n, pts, r, m, closed = false, sections = 32, edges = 9) {
  const curve = new T.CatmullRomCurve3(
    pts.map((v) => V(...v)),
    closed,
    'centripetal',
  );
  return mesh(p, n, new T.TubeGeometry(curve, sections, r, edges, closed), m);
}
function lathe(p, n, x, y, z, profile, m, seg = 48) {
  return mesh(
    p,
    n,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      seg,
    ),
    m,
    x,
    y,
    z,
  );
}
function geom(p, n, position, index, uv, m, color) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv || Array((position.length / 3) * 2).fill(0), 2));
  geo.setIndex(index);
  if (color) geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  return mesh(p, n, geo, m);
}
function screw(p, pt, normal, r = 0.02) {
  const g = group(p, 'Countersunk fastener');
  g.position.set(...pt);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), V(...normal));
  cylinder(
    g,
    'Fastener head',
    0,
    0.001,
    0,
    r,
    r * 0.86,
    0.007,
    mat('#8b7d76', { metalness: 0.73, roughness: 0.39 }),
    16,
  );
  for (const a of [0, Math.PI * 0.5]) {
    const line = box(g, 'Cross recess', 0, 0.0051, 0, r * 1.15, 0.0013, r * 0.2, mat('#3f3937'));
    line.rotation.y = a;
  }
}

function chair(p) {
  const ch = group(p, '05 · Upholstered swivel chair');

  const leather = mat('#594856', { roughness: 0.67 }),
    steel = mat('#4d4651', { metalness: 0.55, roughness: 0.33 });
  cylinder(ch, 'Pneumatic lift', 0, 0.56, 0, 0.065, 0.095, 0.75, steel);
  for (let i = 0; i < 5; i++) {
    const a = 0.3 + (i * Math.PI * 2) / 5,
      x = Math.sin(a) * 0.55,
      z = Math.cos(a) * 0.55;
    rod(ch, 'Cast alloy foot', [0, 0.277, 0], [x, 0.175, z], 0.062, 0.035, steel);
    const caster = cylinder(ch, 'Caster', x, 0.139, z, 0.069, 0.069, 0.067, mat('#34303c'));
    caster.rotation.z = Math.PI * 0.5;
    caster.rotation.y = -a;
  }
  box(ch, 'Seat cushion', 0, 0.967, 0.023, 0.973, 0.176, 0.847, leather, 0.085);
  const back = group(ch, 'Curved seat back');
  back.position.set(0, 1.02, -0.365);
  back.rotation.x = -0.115;

  furnitureBack(ch);
  return ch;
}
function furnitureBack(ch) {
  const back = ch.getObjectByName('Curved seat back');

  const tx = swatch('textile');
  tx.wrapS = tx.wrapT = T.RepeatWrapping;
  tx.repeat.set(2.2, 2.5);
  const m = mat('#e9dbea', { map: tx, roughness: 0.91 }),
    seam = mat('#967d87', { roughness: 0.76 });
  const curve = (a, r) => {
    let sx = Math.sin(a),
      sy = Math.cos(a);
    return [
      0.495 * r * Math.sign(sx) * Math.abs(sx) ** 0.52,
      0.625 + 0.646 * r * Math.sign(sy) * Math.abs(sy) ** 0.47,
    ];
  };
  const po = [],
    uv = [],
    ind = [],
    rings = [
      [0.005, -0.161],
      [0.35, -0.158],
      [0.67, -0.147],
      [0.84, -0.137],
      [0.947, -0.119],
      [0.992, -0.083],
      [1, -0.019],
      [0.994, 0.047],
      [0.955, 0.09],
      [0.86, 0.112],
      [0.65, 0.13],
      [0.34, 0.149],
      [0.005, 0.155],
    ],
    n = 84;
  for (let k = 0; k < rings.length; k++)
    for (let j = 0; j <= n; j++) {
      const [r, depth] = rings[k],
        a = (j / n) * Math.PI * 2,
        [x, y] = curve(a, r),
        z = depth + 0.095 * (x / 0.5) ** 2;
      po.push(x, y, z);
      uv.push(0.5 + x, y / 1.3);
      if (j < n && k + 1 < rings.length) {
        const i = k * (n + 1) + j;
        ind.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
      }
    }
  const seatBack = geom(back, 'Upholstered contoured shell', po, ind, uv, m);
  seatBack.material.side = T.DoubleSide;
  for (const [r, d] of [
    [0.974, -0.1],
    [0.962, 0.083],
  ])
    tube(
      back,
      'Continuous welt',
      Array.from({ length: n }, (_, j) => {
        let [x, y] = curve((j / n) * 2 * Math.PI, r);
        return [x, y, d + 0.095 * (x / 0.5) ** 2];
      }),
      0.0095,
      seam,
      true,
      110,
      8,
    );
  for (let i = 0; i < 72; i++) {
    const a = (2 * Math.PI * i) / 72,
      [x, y] = curve(a, 0.928),
      [nx, ny] = curve(a + 0.035, 0.928);
    rod(
      back,
      'Saddle stitch',
      [x, y, -0.126 + 0.095 * (x / 0.5) ** 2],
      [nx, ny, -0.126 + 0.095 * (nx / 0.5) ** 2],
      0.0035,
      0.0035,
      seam,
      6,
    );
  }
  const metal = iron();
  box(ch, 'Tilt mechanism housing', 0, 0.844, -0.006, 0.53, 0.117, 0.41, metal, 0.043);
  for (const x of [-0.183, 0.183])
    for (const z of [-0.128, 0.128]) screw(ch, [x, 0.784, z], [0, -1, 0], 0.025);
  tube(
    ch,
    'Backrest carrier',
    [
      [0, 0.84, -0.1],
      [0, 0.814, -0.27],
      [0, 0.888, -0.431],
      [0, 1.14, -0.535],
      [0, 1.35, -0.553],
    ],
    0.053,
    metal,
    false,
    34,
    12,
  );
  box(back, 'Reinforced attachment plate', 0, 0.236, -0.146, 0.262, 0.272, 0.037, metal, 0.018);
  for (const x of [-0.08, 0.08])
    for (const y of [0.17, 0.3]) screw(back, [x, y, -0.168], [0, 0, -1], 0.022);
  rod(ch, 'Height-adjust rod', [0.166, 0.83, 0.044], [0.463, 0.76, 0.1], 0.011, 0.012, metal);
  box(ch, 'Adjustment paddle', 0.46, 0.757, 0.112, 0.138, 0.035, 0.093, mat('#302e39'), 0.012);
  const chrome = mat('#a09a9d', { metalness: 0.83, roughness: 0.28 });
  cylinder(ch, 'Polished piston', 0, 0.719, 0, 0.069, 0.069, 0.22, chrome);
  for (let i = 0; i < 5; i++) {
    const a = 0.3 + (i * Math.PI * 2) / 5,
      dx = Math.sin(a),
      dz = Math.cos(a),
      x = dx * 0.55,
      z = dz * 0.55;
    const w = group(ch, 'Twin-wheel caster');
    w.position.set(x, 0.145, z);
    w.rotation.y = a;
    box(w, 'Caster fork', 0, 0.044, 0, 0.072, 0.11, 0.083, metal, 0.022);
    for (const sign of [-1, 1]) {
      const o = cylinder(w, 'Rubber wheel', sign * 0.047, 0, 0, 0.061, 0.061, 0.036, mat('#34313a'), 28);
      o.rotation.z = Math.PI / 2;
      const hub = cylinder(w, 'Axle cap', sign * 0.068, 0, 0, 0.023, 0.023, 0.008, chrome, 18);
      hub.rotation.z = Math.PI / 2;
    }
  }
}
function desktopUnder(d) {
  const wood = mat('#d3ad8f', { map: swatch('oak', 2.8, 1.2), roughness: 0.68 }),
    metal = mat('#998274', { metalness: 0.54, roughness: 0.53 });
  box(d, 'Underside veneer', 0, 1.248, 0.83, 4.59, 0.012, 1.343, wood, 0.005);
  for (let x of [-2.145, 2.145])
    for (let z of [0.325, 1.336]) {
      box(d, 'Corner cleat', x, 1.182, z, 0.285, 0.132, 0.251, wood, 0.018);
      box(d, 'Stamped mounting plate', x, 1.112, z, 0.176, 0.013, 0.159, metal, 0.005);
      for (let dx of [-0.054, 0.054])
        for (let dz of [-0.043, 0.043]) screw(d, [x + dx, 1.103, z + dz], [0, -1, 0], 0.016);
    }
}
function book(p, x, y, z, w, h, d, color, angle = 0) {
  const g = group(p, 'Clothbound book');
  g.position.set(x, y, z);
  g.rotation.y = angle;
  const cover = mat(color, { roughness: 0.78 }),
    paper = mat('#e6ceae');
  box(g, 'Pages', 0.007, 0, 0, w - 0.032, h * 0.75, d - 0.026, paper, 0.012);
  for (const s of [-1, 1]) box(g, 'Cover', 0, s * h * 0.45, 0, w, h * 0.14, d, cover, 0.008);
  box(g, 'Bound spine', -w / 2 + 0.016, 0, 0, 0.035, h, d, cover, 0.014);
  for (let i = 0; i < 2; i++)
    box(
      g,
      'Page edges',
      0.01,
      (i - 0.5) * h * 0.24,
      d / 2 - 0.012,
      w - 0.045,
      0.003,
      0.004,
      mat('#c8b398'),
    );
  return g;
}
function succulent(p, x, y, z, size = 1) {
  const g = group(p, 'Succulent in ceramic pot');
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  const ceramic = mat('#dfd3c5', { roughness: 0.37 });
  lathe(
    g,
    'Ivory planter',
    0,
    0,
    0,
    [
      [0.001, 0.01],
      [0.116, 0.01],
      [0.136, 0.032],
      [0.158, 0.209],
      [0.152, 0.22],
      [0.136, 0.219],
      [0.133, 0.195],
      [0.001, 0.185],
    ],
    ceramic,
  );
  cylinder(g, 'Potting soil', 0, 0.204, 0, 0.137, 0.128, 0.012, mat('#463527'));
  const leafM = mat('#ffffff', { roughness: 0.53, vertexColors: true, side: T.DoubleSide });
  for (let j = 0; j < 3; j++) {
    let count = 9 - j * 2;
    for (let i = 0; i < count; i++) {
      let a = (i / count + j * 0.16) * 2 * Math.PI,
        r = 0.19 - j * 0.045,
        h = 0.12 + j * 0.065;
      const pos = [],
        uv = [],
        idx = [],
        colors = [];
      for (let k = 0; k <= 9; k++)
        for (let q = 0; q <= 8; q++) {
          const t = k / 9,
            phi = (q / 8) * 2 * Math.PI,
            wd = Math.sin(Math.PI * t) ** 0.68 * (0.051 - j * 0.007) + 0.0007;
          const normal = wd * 0.57 * Math.sin(phi),
            rad = 0.015 + r * t ** 1.31 - normal * 0.61;
          pos.push(
            Math.sin(a) * rad + Math.cos(a) * wd * Math.cos(phi),
            0.208 + h * (t * 0.92 + 0.12 * Math.sin(t * Math.PI)) + normal * 0.79,
            Math.cos(a) * rad - Math.sin(a) * wd * Math.cos(phi),
          );
          uv.push(q / 8, t);
          const col = new T.Color('#355d34').lerp(
            new T.Color(j === 2 ? '#bfd85d' : '#8eba46'),
            0.16 + 0.63 * t + 0.13 * Math.sin(phi),
          );
          colors.push(col.r, col.g, col.b);
          if (k < 9 && q < 8) {
            const v = k * 9 + q;
            idx.push(v, v + 1, v + 9, v + 1, v + 10, v + 9);
          }
        }
      geom(g, 'Fleshy pointed leaf', pos, idx, uv, leafM, colors);
    }
  }
  return g;
}
function deskLamp(p, x, y, z) {
  const g = group(p, 'Articulated drafting lamp');
  g.position.set(x, y, z);
  const metal = mat('#423d4d', { metalness: 0.62, roughness: 0.31 }),
    brass = mat('#b38a64', { metalness: 0.66, roughness: 0.29 }),
    dark = mat('#34323c', { metalness: 0.46, roughness: 0.35 });
  lathe(
    g,
    'Weighted base',
    0,
    0,
    0,
    [
      [0.001, 0.003],
      [0.237, 0.003],
      [0.246, 0.017],
      [0.24, 0.051],
      [0.223, 0.071],
      [0.118, 0.078],
      [0.086, 0.106],
      [0.061, 0.11],
      [0.001, 0.111],
    ],
    metal,
  );
  cylinder(g, 'Base pivot', 0, 0.162, 0, 0.056, 0.069, 0.12, brass);
  const a = [0, 0.2, 0],
    b = [-0.23, 0.87, 0],
    c = [0.277, 1.23, -0.017];
  for (const z of [-0.036, 0.036]) {
    rod(g, 'Lower arm', [a[0], a[1], z], [b[0], b[1], z], 0.019, 0.021, metal);
    rod(g, 'Upper arm', [b[0], b[1], z], [c[0], c[1], z], 0.017, 0.019, metal);
  }
  rod(g, 'Tension spring', [0.015, 0.267, 0.055], [-0.155, 0.706, 0.055], 0.013, 0.013, brass);
  for (const pt of [a, b, c]) {
    rod(g, 'Hinge axle', [pt[0], pt[1], pt[2] - 0.069], [pt[0], pt[1], pt[2] + 0.071], 0.046, 0.046, metal);
    ball(g, 'Brass axle cap', pt[0], pt[1], pt[2] + 0.071, 0.026, 0.026, 0.008, brass);
  }
  const shade = group(g, 'Enamel shade');
  shade.position.set(0.362, 1.178, 0.023);
  shade.rotation.z = 0.46;
  shade.rotation.x = -0.48;
  cylinder(shade, 'Socket', 0, 0.07, 0, 0.064, 0.084, 0.162, dark);
  const enamel = mat('#5c5262', {
    roughness: 0.49,
    metalness: 0.24,
    envMapIntensity: 0.14,
  });
  lathe(
    shade,
    'Vitreous enamel reflector',
    0,
    0,
    0,
    [
      [0.216, -0.176],
      [0.214, -0.15],
      [0.205, -0.106],
      [0.187, -0.06],
      [0.161, -0.017],
      [0.132, 0.015],
      [0.105, 0.037],
      [0.079, 0.043],
    ],
    enamel,
  );
  lathe(
    shade,
    'Spun brass rim',
    0,
    0,
    0,
    [
      [0.204, -0.173],
      [0.209, -0.181],
      [0.216, -0.18],
      [0.218, -0.173],
      [0.214, -0.169],
    ],
    brass,
  );
  const disk = cylinder(
    shade,
    'Warm luminous diffuser',
    0,
    -0.166,
    0,
    0.202,
    0.204,
    0.009,
    mat('#403627', { emissive: '#ffdb92', emissiveIntensity: 2.45, roughness: 0.92 }),
  );
  ball(
    shade,
    'Opal bulb',
    0,
    -0.167,
    0,
    0.094,
    0.041,
    0.094,
    mat('#3b352e', { emissive: '#fff4d7', emissiveIntensity: 3.5, roughness: 0.75 }),
  );
  return g;
}
function writingDesk(p) {
  const d = group(p, '06 · Writing desk');
  const paint = mat('#fffdf6', { map: swatch('oak'), roughness: 0.67 });
  const edge = mat('#ead2ac', { map: swatch('timber'), roughness: 0.72 });
  let seed = 810;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  box(d, 'Blush lacquer desktop', 0, 1.294, 0.83, 4.72, 0.086, 1.45, paint, 0.028);
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      const x = s * 2.235,
        z = 0.83 + f * 0.596;
      box(d, 'Square timber leg', x, 0.5395, z, 0.132, 1.428, 0.134, edge, 0.013);
      box(d, 'Foot glide', x, -0.168, z, 0.122, 0.028, 0.124, mat('#896843'), 0.007);
    }
  for (const s of [-1, 1]) box(d, 'Apron', s * 2.228, 1.206, 0.83, 0.084, 0.111, 1.21, edge, 0.011);
  box(d, 'Back apron', 0, 1.203, 1.402, 4.51, 0.115, 0.082, edge, 0.009);
  deskLamp(d, -1.995, 1.337, 0.531);
  const plant = succulent(d, -1.584, 1.337, 1.04, 1.14);
  plant.name = 'Desk succulent';
  const pens = group(d, 'Pencil cup');
  pens.position.set(-1.207, 1.337, 1.089);
  lathe(
    pens,
    'Copper pencil holder',
    0,
    0,
    0,
    [
      [0.001, 0.001],
      [0.085, 0.001],
      [0.097, 0.015],
      [0.104, 0.243],
      [0.099, 0.25],
      [0.09, 0.248],
      [0.087, 0.227],
      [0.001, 0.22],
    ],
    mat('#bb825e', { roughness: 0.44, metalness: 0.19 }),
  );
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      r = 0.052 * Math.sqrt((i + 1) / 8),
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 0.32 + rand() * 0.135;
    const a0 = [x * 0.55, 0.11, z * 0.55],
      a1 = [x * 1.87, h, z * 1.87],
      a2 = [x * 2.05, h + 0.046, z * 2.05];
    rod(
      pens,
      'Painted pencil',
      a0,
      a1,
      0.011,
      0.011,
      mat(['#de8e4a', '#cc593a', '#e5b749', '#546b83'][i % 4]),
      6,
    );
    rod(pens, 'Sharpened wood', a1, a2, 0.011, 0.001, mat('#e1ba87'), 6);
  }
  const bookX = 1.79,
    stack = group(d, 'Stack of three journals');
  stack.position.x = bookX;
  book(stack, 0, 1.392, 1.078, 0.791, 0.105, 0.569, '#64454b', -0.105);
  book(stack, -0.025, 1.484, 1.074, 0.753, 0.079, 0.537, '#c19359', 0.073);
  book(stack, -0.064, 1.565, 1.067, 0.727, 0.086, 0.526, '#4c5776', -0.04);
  const little = succulent(d, 1.03, 1.337, 1.305, 0.72);
  little.name = 'Small desk succulent';
  desktopUnder(d);
  return d;
}

export function portfolio({ seat, seatFront, desk }) {
  const room = new T.Group(),
    ch = chair(room),
    d = writingDesk(room);
  const sc = seat / (1.055 - 0.07),
    sd = desk / (1.337 + 0.182);
  ch.scale.setScalar(sc);
  ch.position.set(0, -0.07 * sc, seatFront - 0.4465 * sc);
  d.scale.setScalar(sd);
  d.position.set(0, 0.182 * sd, 164 - 0.105 * sd);
  room.updateMatrixWorld(true);
  return { chair: ch, table: d };
}
