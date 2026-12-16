import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { put, finish, pi, plane } from '../model.js';
import { paper, random } from '../paint.js';

export function finishes() {
  const amber = finish('#ffae4d', null, 0.33, 0.02);
  amber.emissive.set('#ff942b');
  amber.emissiveIntensity = 2.2;
  const halo = paper(192, 96, (c) => {
    c.scale(2, 1);
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [t, color] of [
      [0, '#fffac9'],
      [0.18, '#ffb044ac'],
      [0.5, '#ff8b254c'],
      [1, '#ff6f0100'],
    ])
      g.addColorStop(t, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  const wood = paper(
    1024,
    256,
    (c) => {
      const r = random(82);
      c.fillStyle = '#cd884f';
      c.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 1460; i++) {
        const y = r() * 256,
          x = r() * 1250 - 700;
        c.lineWidth = 0.35 + r() * 1.7;
        c.strokeStyle = i % 2 ? '#702e111f' : '#ffdf9e2c';
        c.beginPath();
        for (let k = x; k < x + 900; k += 8)
          c.lineTo(k, y + 1.3 * Math.sin(k * 0.016 + y * 0.03) + 2 * Math.sin(k * 0.008 - y * 0.03));
        c.stroke();
      }
    },
    18,
  );
  const brushed = paper(
    256,
    128,
    (c) => {
      const g = c.createLinearGradient(0, 0, 256, 0);
      for (const [offset, color] of [
        [0, '#ad9c91'],
        [0.084, '#f4e3d0'],
        [0.12, '#fff'],
        [0.15, '#ede6df'],
        [0.21, '#a89d96'],
        [0.28, '#d4c6bf'],
        [0.32, '#fff'],
        [0.48, '#a69b90'],
        [0.65, '#fff8f1'],
        [0.76, '#bfb1a5'],
        [0.86, '#eee2d9'],
        [1, '#ad9c91'],
      ])
        g.addColorStop(offset, color);
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 128);
    },
    8,
  );
  const inset = paper(
    512,
    512,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      for (const [offset, color] of [
        [0, '#151622'],
        [0.17, '#443734'],
        [0.42, '#695345'],
        [0.5, '#2b2420'],
        [0.52, '#171720'],
        [0.66, '#443530'],
        [0.91, '#64493b'],
        [1, '#292129'],
      ])
        g.addColorStop(offset, color);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    },
    9,
  );
  const lining=finish('#fff',inset,.45,.16);
  lining.emissive.set('#473452');lining.emissiveIntensity=.58;
  const hull=finish('#55576e',brushed,.331,.412);
  const iceMetal=finish('#e4deeb',brushed,.234,.69);
  return {
    lining,
    hull,
    trim: finish('#535f77', null, 0.48, 0.26),
    ink: finish('#19243b', null, 0.51, 0.17),
    shell: finish('#ffece4',null,.311,.088),
    bone: finish('#fff1dc', null, 0.38, 0.04),
    tan: finish('#ccb39c', null, 0.56, 0.04),
    brass: finish('#edaa4b', null, 0.29, 0.62),
    steel:iceMetal,
    dark: finish('#473931', null, 0.54, 0.14),
    timber: finish('#fff6df', wood, 0.44, 0.025),
    leather: finish('#b06736', null, 0.56, 0.036),
    cloth: finish('#314464', null, 0.84, 0.01),
    amber,
    core: new T.MeshBasicMaterial({ color: '#fffbd6', toneMapped: false }),
    glow: new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    ice: new T.MeshBasicMaterial({ color: '#70f7ff', toneMapped: false }),
  };
}
export function mesh(p, m, x, y, z, geo) {
  const o = put(p, new T.Mesh(geo, m.isMaterial ? m : finish(m)), x, y, z);
  o.receiveShadow = o.castShadow = !m.transparent && !m.isMeshBasicMaterial;
  return o;
}
export function box(p, m, x, y, z, w, h, d, r = 0) {
  return mesh(p, m, x, y, z, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d));
}
export function profile(w, h, r) {
  const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r];
  const x = w / 2,
    y = h / 2,
    s = new T.Shape();
  s.moveTo(-x, y - a);
  s.absarc(-x + a, y - a, a, pi, pi / 2, true);
  s.lineTo(x - b, y);
  s.absarc(x - b, y - b, b, pi / 2, 0, true);
  s.lineTo(x, -y + c);
  s.absarc(x - c, -y + c, c, 0, -pi / 2, true);
  s.lineTo(-x + d, -y);
  s.absarc(-x + d, -y + d, d, -pi / 2, -pi, true);
  s.closePath();
  return s;
}
export function panel(p, m, x, y, z, w, h, d, r = 0.04, b = 0.004, hole = null) {
  const s = profile(w, h, r);
  // Profile outlines run clockwise. The inner wall must face into the
  // opening so oblique views see the seal instead of the cabin behind it.
  if (hole)
    s.holes.push(
      new T.Path(
        profile(...hole)
          .getPoints(18)
          .reverse(),
      ),
    );
  b = Math.min(b, d * 0.48);
  const geo = new T.ExtrudeGeometry(s, {
    depth: d - 2 * b,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 3,
    bevelEnabled: b > 0,
    curveSegments: 18,
  });
  const { position: v, uv, normal: n } = geo.attributes;
  for (let i = 0; i < v.count; i++) {
    const face = Math.abs(n.getZ(i)) > 0.65;
    uv.setXY(i, 0.5 + v.getX(i) / w, 0.5 + (face ? v.getY(i) / h : v.getZ(i) / d - 0.5));
  }
  geo.translate(0, 0, b - d / 2);
  return mesh(p, m, x, y, z, toCreasedNormals(geo, 0.68));
}
export function disk(p, m, x, y, z, r, h, top = r, n = 36) {
  return mesh(p, m, x, y, z, new T.CylinderGeometry(top, r, h, n));
}
export function sphere(p, m, x, y, z, w, h = w, d = w) {
  const obj = mesh(p, m, x, y, z, new T.SphereGeometry(1, 24, 16));
  obj.scale.set(w, h, d);
  return obj;
}
export function loop(p, m, x, y, z, r, t) {
  return mesh(p, m, x, y, z, new T.TorusGeometry(r, t, 8, 64));
}
export function arc(p, m, r, points) {
  const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
  return mesh(p, m, 0, 0, 0, new T.TubeGeometry(path, points.length * 7, r, 8));
}
export function lightbar(p, m, x, y, z, w) {
  for (const [i, c] of [m.steel, m.dark, m.amber, m.core].entries()) {
    const h = [0.069, 0.057, 0.039, 0.023][i];
    panel(p, c, x, y, z + 0.009 * i, w - i * 0.014, h, 0.012, h * 0.49, 0.002);
  }
  plane(p, x, y, z + 0.037, w * 1.76, 0.23, m.glow);
}
