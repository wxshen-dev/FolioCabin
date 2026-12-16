import { T, mesh, rod, group, vessel, rings, disk, arc, random, finish, pi } from './craft.js';

// A curled blade with an off-centre midrib and several small lateral folds.
function blade(p, m, root, length, width, angle, tilt, droop, curl, vein) {
  const g = group(p, ...root);
  g.rotation.order = 'YXZ';
  g.rotation.y = angle;
  g.rotation.z = tilt;
  const vs = [],
    uv = [],
    tri = [];
  const mid = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = length * (t * (1 - t) * droop);
    const spine = [length * t, y + 0.004 * t * (1 - t), curl * t * t];
    if (i % 3 === 0) mid.push(spine);
    for (let j = -2; j <= 2; j++) {
      const v = j * 0.5,
        l = width * Math.pow(Math.max(0.001, Math.sin(pi * t)), 0.73) * (1.18 - 0.32 * t);
      vs.push(
        length * t - 0.042 * length * t * Math.abs(v),
        y - l * Math.abs(v) * 0.44 + l * v * Math.sin(2 * pi * t) * 0.19,
        curl * t * t + l * v,
      );
      uv.push(t, 0.5 + 0.5 * v);
      if (i > 0 && j < 2) {
        const a = i * 5 + j + 2;
        tri.push(a - 5, a - 4, a, a, a - 4, a + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  mesh(g, m, 0, 0, 0, geo);
  if (vein) arc(g, vein, width * 0.023, mid);
}
export function foliage(p, m, x, y, z, style) {
  const base = group(p, x, y, z),
    rubber = style === 'rubber',
    vine = style === 'vine';
  const rnd = random(145);
  const pot = vine ? m.ceramic('#98a07b') : m.pottery;
  const k = rubber ? 1.26 : vine ? 0.59 : 0.46;
  base.scale.setScalar(k);
  const tones = (
    rubber ? ['#253c21', '#4e5b2b', '#324b24', '#626332'] : ['#34532a', '#68852c', '#577229', '#91a846']
  ).map((v) => {
    const mat = finish(v, null, rubber ? 0.32 : 0.566);
    mat.side = T.DoubleSide;
    return mat;
  });
  vessel(base, pot, 0, 0, 0, [
    [0.001, 0],
    [0.113, 0],
    [0.118, 0.012],
    [0.135, 0.226],
    [0.135, 0.248],
    [0.119, 0.248],
    [0.117, 0.204],
  ]);
  rings(base, pot, 0, 0.24, 0, 0.131, 0.007);
  disk(base, '#492e20', 0, 0.221, 0, 0.12, 0.012);
  for (let j = 0; j < (rubber ? 3 : 6); j++) {
    const a = j * 2.4,
      sx = Math.cos(a),
      sz = Math.sin(a);
    const reach = rubber ? 0.132 : vine ? 0.337 : 0.311;
    const high = rubber ? 1.04 - rnd() * 0.32 : 0.376 + rnd() * 0.132;
    const tip = [reach * 0.67 * sx, high, reach * 0.67 * sz];
    rod(base, rubber ? '#713b24' : '#516329', [0, 0.195, 0], tip, 0.009, 0.004);
    for (let i = 0; i < 7; i++) {
      const t = 0.24 + i * 0.123;
      const dir = i * 2.379 + a;
      const l = rubber ? 0.236 + rnd() * 0.08 : 0.143 + rnd() * 0.121;
      blade(
        base,
        tones[Math.floor(4 * rnd())],
        [tip[0] * t, 0.195 + (tip[1] - 0.195) * t, tip[2] * t],
        l,
        l * (rubber ? 0.273 : 0.359),
        dir,
        (rubber ? -0.611 : -0.798) + t * 1.326 + rnd() * 0.478,
        0.686,
        rnd() * 0.061,
        rubber ? '#b6954f' : null,
      );
    }
  }
  if (!vine) return base;
  for (let j = 0; j < 5; j++) {
    const points = [];
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const u = (j - 2) * 0.112;
      const point = [
        u + Math.sin(t * 9 + j) * 0.047,
        0.35 - t * t * (0.738 + 0.619 * rndFixed(j)),
        0.066 + 0.376 * Math.min(1, t * 2.9) + 0.048 * Math.sin(t * 14 + j * 0.3),
      ];
      points.push(point);
      const l = 0.175 * (1 - 0.36 * t) + 0.054 * rnd();
      blade(
        base,
        tones[(j + i) % 4],
        point,
        l,
        0.052 + rnd() * 0.034,
        i % 2 ? -0.41 : -2.34,
        -0.13 - t * 1.29,
        0.56,
        0.027,
        null,
      );
    }
    arc(base, '#698341', 0.004, points);
  }
  return base;
  function rndFixed(j) {
    return Math.cos(j * 4.1) * 0.52 + 0.5;
  }
}
