// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, B, G, mat, tube, ext, tex, seeded } from './atelier.js';
import { geom } from './forms.js';

// The handle wraps behind the cap. Its inner arc rests on the peg and
// the two tangent runs end inside the reinforced back of the bag.
function handle(bag, pegRadius, webbing) {
  const r = pegRadius + 0.014,
    x = 0.125,
    y = -0.372;
  const a = Math.atan2(y, x) + Math.acos(r / Math.hypot(x, y));
  const band = new T.Shape(),
    edge = (side, d) => [side * (x + d * Math.cos(a)), y + d * Math.sin(a)];
  band.moveTo(...edge(-1, 0.011));
  band.absarc(0, 0, r + 0.011, Math.PI - a, a, true);
  band.lineTo(...edge(1, 0.011));
  band.lineTo(...edge(1, -0.011));
  band.absarc(0, 0, r - 0.011, a, Math.PI - a, false);
  band.lineTo(...edge(-1, -0.011));
  band.closePath();
  ext(bag, webbing, band, 0, 0, 0.215, 0.066, 0.003).name = 'Woven carry loop';
}

// Loft a closed, gently convex panel. The same outline drives the
// welt, so it stays on the surface as the crown and bottom curve away.
function panel(parent, name, shape, rings, material, offsetY = 0) {
  const edge = shape.getPoints(12);
  if (edge[0].equals(edge.at(-1))) edge.pop();
  const n = edge.length,
    xyz = [],
    uv = [],
    indices = [];
  // Let the weave wrap over the crown instead of stretching straight down the sides.
  for (const [scale, z] of rings.slice(1, -1)) {
    const span = scale * (1 + 1.9 * (rings.at(-1)[1] - z));
    for (let j = 0; j < n; j++) {
      const p = edge[j],
        i = xyz.length / 3,
        k = i - j + ((j + 1) % n);
      xyz.push(p.x * scale, p.y * scale + offsetY, z);
      uv.push(p.x * span, p.y * span);
      if (i >= n) indices.push(i - n, i, k, k, k - n, i - n);
    }
  }
  const back = xyz.length / 3,
    front = back + 1;
  xyz.push(0, offsetY, rings[0][1], 0, offsetY, rings.at(-1)[1]);
  uv.push(0, 0, 0, 0);
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    indices.push(back, j, k, front, back - n + k, back - n + j);
  }
  geom(parent, name, xyz, indices, uv, material);
  return (label, index, width, cloth) => {
    const [scale, z] = rings[index];
    tube(
      parent,
      label,
      edge.map((p) => [p.x * scale, p.y * scale + offsetY, z]),
      width,
      cloth,
      true,
      98,
      7,
    );
  };
}
function weave() {
  const map = tex(96, 96, (ctx, w, h) => {
    const rng = seeded(82);
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2)
      for (let x = y % 4; x < w; x += 4) {
        ctx.fillStyle = 'rgba(40,40,40,' + (0.08 + 0.16 * rng()) + ')';
        ctx.fillRect(x, y, 2, 2);
      }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 3);
  return map;
}
export function backpack(rack, x, pegRadius) {
  const bag = G(rack, 'Black daypack', x, 0, 0);
  const map = weave(),
    cloth = mat('#35373b', { map, roughness: 0.94 }),
    front = mat('#3d4044', { map, roughness: 0.94 });
  const web = mat('#1b1d21', { roughness: 0.89 }),
    welt = mat('#45474a', { roughness: 0.78 });
  const metal = mat('#b89b74', { metalness: 0.5, roughness: 0.4 });
  handle(bag, pegRadius, web);
  const body = G(bag, 'Canvas and webbing', 0, -0.786, 0.427);
  // Keep the padded straps within the back panel when hanging. The
  // webbing and slide share one centre so the buckle stays tucked in.
  for (const s of [-1, 1]) {
    const slide = 0.294,
      strap = new T.Shape();
    strap.moveTo(s * 0.089, 0.432);
    strap.bezierCurveTo(s * 0.304, 0.394, s * 0.389, 0.19, s * (slide + 0.047), -0.15);
    strap.lineTo(s * (slide - 0.047), -0.15);
    strap.bezierCurveTo(s * 0.267, 0.138, s * 0.209, 0.258, s * 0.089, 0.298);
    strap.closePath();
    ext(body, web, strap, 0, 0, -0.254, 0.052, 0.012).name = 'Padded shoulder strap';
    B(body, welt, s * slide, -0.166, -0.233, 0.132, 0.066, 0.075, 0.011).rotation.z = -s * 0.07;
    const tail = new T.Shape();
    tail.moveTo(s * (slide + 0.034), -0.166);
    tail.quadraticCurveTo(s * 0.303, -0.37, s * 0.321, -0.487);
    tail.lineTo(s * 0.25, -0.493);
    tail.quadraticCurveTo(s * 0.237, -0.363, s * (slide - 0.034), -0.166);
    tail.closePath();
    ext(body, web, tail, 0, 0, -0.244, 0.049, 0.007);
  }
  const outline = new T.Shape();
  outline.moveTo(0, 0.592);
  outline.bezierCurveTo(0.344, 0.592, 0.435, 0.392, 0.444, 0.077);
  outline.bezierCurveTo(0.45, -0.103, 0.471, -0.264, 0.451, -0.44);
  outline.bezierCurveTo(0.438, -0.557, 0.394, -0.584, 0.221, -0.589);
  outline.quadraticCurveTo(0, -0.597, -0.221, -0.589);
  outline.bezierCurveTo(-0.394, -0.584, -0.438, -0.557, -0.451, -0.44);
  outline.bezierCurveTo(-0.471, -0.264, -0.45, -0.103, -0.444, 0.077);
  outline.bezierCurveTo(-0.435, 0.392, -0.344, 0.592, 0, 0.592);
  const seam = panel(
    body,
    'Arched black canvas',
    outline,
    [
      [0, -0.218],
      [0.78, -0.218],
      [0.936, -0.201],
      [0.99, -0.151],
      [1, -0.074],
      [1, 0.034],
      [0.996, 0.091],
      [0.977, 0.134],
      [0.938, 0.166],
      [0.849, 0.192],
      [0.64, 0.207],
      [0, 0.221],
    ],
    cloth,
  );
  seam('Back binding', 3, 0.009, web);
  seam('Main zipper', 5, 0.014, web);
  seam('Rolled piping', 8, 0.008, welt);
  const pocket = new T.Shape();
  pocket.moveTo(0, 0.192);
  for (const s of [1, -1]) {
    pocket.bezierCurveTo(0.3 * s, 0.192 * s, 0.35 * s, 0.185 * s, 0.35 * s, 0);
    pocket.bezierCurveTo(0.35 * s, -0.185 * s, 0.3 * s, -0.192 * s, 0, -0.192 * s);
  }
  const pocketSeam = panel(
    body,
    'Front pouch',
    pocket,
    [
      [0, 0.11],
      [0.93, 0.124],
      [1, 0.194],
      [0.995, 0.233],
      [0.966, 0.273],
      [0.875, 0.302],
      [0.68, 0.312],
      [0, 0.324],
    ],
    front,
    -0.244,
  );
  pocketSeam('Pocket binding', 4, 0.008, web);
  tube(
    body,
    'Pocket zipper',
    [
      [-0.345, -0.165, 0.247],
      [-0.302, -0.142, 0.298],
      [-0.17, -0.131, 0.313],
      [0, -0.13, 0.319],
      [0.17, -0.131, 0.313],
      [0.302, -0.142, 0.298],
      [0.345, -0.165, 0.247],
    ],
    0.011,
    web,
    false,
    36,
    8,
  );
  // A small leather lash tab, two strap slots and warm metal zip pulls.
  B(body, '#936744', 0, 0.188, 0.218, 0.148, 0.148, 0.021, 0.01).rotation.z = Math.PI / 4;
  for (const s of [-1, 1]) {
    B(body, web, s * 0.024, 0.188, 0.23, 0.014, 0.064, 0.009, 0.004);
    // Let the pulls drape along the side panel, just outside the zipper track.
    B(body, metal, s * 0.445, 0.17, 0.035, 0.037, 0.057, 0.041, 0.009);
    tube(
      body,
      'Main zip pull',
      [
        [s * 0.452, 0.17, 0.045],
        [s * 0.46, 0.149, 0.06],
        [s * 0.458, 0.111, 0.069],
      ],
      0.008,
      metal,
      false,
      9,
      7,
    );
    B(body, web, s * 0.458, 0.079, 0.074, 0.022, 0.077, 0.026, 0.008).rotation.x = -0.15;
  }
  B(body, metal, 0.204, -0.133, 0.315, 0.055, 0.03, 0.025, 0.008);
  B(body, metal, 0.196, -0.18, 0.332, 0.026, 0.089, 0.015, 0.006).rotation.z = -0.18;
}
