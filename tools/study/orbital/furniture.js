import * as T from 'three';
import { pi, group, plane, batch, finish } from '../model.js';
import { paper } from '../paint.js';
import { panel, box, disk, arc, sphere, loop, mesh } from './forms.js';

function hologram(parent, m, y, shade) {
  const x = -0.805,
    z = 0.53;
  const p = group(parent, x, y, z);
  shade(p, 0, 0.0006, 0, 0.373, 0.316, 0.59);
  for (const [h, r, d, c] of [
    [0.014, 0.11, 0.028, m.ink],
    [0.063, 0.122, 0.087, m.shell],
    [0.11, 0.115, 0.011, m.bone],
    [0.116, 0.067, 0.006, m.steel],
    [0.12, 0.041, 0.006, m.ice],
  ])
    disk(p, c, 0, h, 0, r, d);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.118 - 0.67;
    box(p, m.dark, 0.122 * Math.sin(a), 0.063, 0.122 * Math.cos(a), 0.007, 0.04, 0.005, 0.002).rotation.y = a;
  }
  disk(p, m.ink, 0.047, 0.058, 0.111, 0.03, 0.018).rotation.x = pi / 2;
  loop(p, m.ice, 0.047, 0.058, 0.122, 0.019, 0.003);
  const tex = paper(128, 192, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#5adaff00');
    g.addColorStop(0.55, '#51f8ff2e');
    g.addColorStop(1, '#48edffcb');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 192);
    for (let i = 0; i < 12; i++) c.fillRect(10 * i, 0, 1, 192);
  });
  const glow = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
  const beam = mesh(p, glow, 0, 0.25, 0, new T.CylinderGeometry(0.217, 0.023, 0.259, 48, 1, true));
  beam.renderOrder = 2;
  const moving = group(parent, x, y + 0.376, z);
  const sky = finish('#39ddeb', null, 0.26, 0.22);
  sky.emissive.set('#108da6');
  sphere(moving, sky, 0, 0, 0, 0.059);
  for (let i = 0; i < 4; i++) {
    const r = 0.095 + i * 0.052,
      a = 2.42 * i;
    loop(moving, m.ice, 0, 0, 0, r, 0.0021).rotation.x = pi / 2;
    if (i > 0)
      sphere(moving, i === 2 ? m.ice : sky, r * Math.cos(a), 0, r * Math.sin(a), i === 3 ? 0.022 : 0.014);
  }
  moving.rotation.z = 0.28;
  moving.rotation.x = 0.214;
  moving.rotation.order = 'ZXY';
  batch(moving);
  return moving.removeFromParent();
}

function chair(scene, base, m, shade) {
  // Preserve the verified contact mesh and piping, replacing the wheeled carriage.
  const seat = scene.getObjectByName('Seat_594856');
  seat.material.color.set('#374c71');
  const old = scene.getObjectByName('Chair');
  for (const part of old.children) {
    part.visible = ['Chair_e9dbea', 'Chair_967d87'].includes(part.name);
    if (part.visible) part.material.color.set(part.name === 'Chair_e9dbea' ? '#fff2d8' : '#364f76');
  }
  const p = group(base, 0, 0, -0.054);
  shade(p, 0, 0.001, 0, 0.703, 0.632, 0.56);
  for (const [y, r, t, h, c] of [
    [0.012, 0.197, 0.197, 0.024, m.dark],
    [0.032, 0.201, 0.182, 0.02, m.steel],
    [0.044, 0.184, 0.072, 0.018, m.bone],
    [0.122, 0.067, 0.049, 0.144, m.steel],
    [0.201, 0.057, 0.057, 0.066, m.dark],
    [0.233, 0.069, 0.069, 0.016, m.brass],
    [0.253, 0.089, 0.119, 0.031, m.steel],
  ]) {
    disk(p, c, 0, y, 0, r, h, t, 56);
  }
  panel(p, m.shell, 0, 0.271, 0.001, 0.361, 0.298, 0.036, 0.093, 0.01).rotation.x = -pi / 2;
  panel(p, m.shell, 0, 0.508, -0.215, 0.367, 0.52, 0.048, 0.113, 0.012).rotation.x = -0.218;
  for (const x of [-0.133, 0.133]) {
    arc(p, m.shell, 0.023, [
      [x, 0.269, -0.073],
      [x, 0.282, -0.135],
      [x, 0.352, -0.176],
      [x, 0.445, -0.204],
    ]);
  }
}

export function furniture(scene, root, m, contacts, shade) {
  const p = group(root, 0, 0, 0);
  scene.getObjectByName('WritingDesk').visible = false;
  scene.getObjectByName('DeskObjects').visible = false;
  chair(scene, p, m, shade);
  const top = contacts.desk / 1000;
  // Match both the desk clearance and the back edge under the keyboard.
  const surface = panel(
    p,
    m.timber,
    -0.216,
    top - 0.025,
    0.455,
    2.079,
    0.552,
    0.05,
    [0.084, 0.202, 0.204, 0.084],
    0.009,
  );
  surface.rotation.x = -pi / 2;
  const support = panel(p, m.dark, -0.225, top - 0.052, 0.454, 2.028, 0.51, 0.008, 0.135, 0.003);
  support.rotation.x = -pi / 2;
  for (const z of [0.276, 0.659]) {
    box(p, m.steel, -1.187, 0.343, z, 0.095, 0.422, 0.062, 0.012);
    box(p, m.ink, -0.707, 0.532, z, 1.02, 0.042, 0.046, 0.014);
    arc(p, m.steel, 0.022, [
      [-1.179, 0.159, z],
      [-1.118, 0.286, z],
      [-0.924, 0.442, z],
      [-0.627, 0.524, z],
    ]);
    for (const y of [0.17, 0.498]) disk(p, m.brass, -1.162, y, z, 0.017, 0.013).rotation.z = pi / 2;
  }
  const flask = group(p, -0.635, top, 0.31);
  shade(flask, 0, 0.001, 0, 0.274, 0.217, 0.65);
  for (const [y, t, h, k, c] of [
    [0.014, 0.064, 0.026, 0.064, m.dark],
    [0.135, 0.063, 0.228, 0.063, m.steel],
    [0.249, 0.063, 0.04, 0.042, m.steel],
    [0.265, 0.043, 0.014, 0.043, m.brass],
    [0.282, 0.046, 0.032, 0.046, m.ink],
  ]) {
    disk(flask, c, 0, y, 0, t, h, k);
  }
  arc(flask, m.dark, 0.008, [
    [-0.031, 0.298, 0],
    [-0.029, 0.334, 0],
    [0.029, 0.334, 0],
    [0.032, 0.298, 0],
  ]);
  shade(p, 0.556, top + 0.0007, 0.462, 0.494, 0.427, 0.52);
  for (const i of [0, 1]) {
    const book = group(p, 0.555, top + 0.026 + i * 0.055, 0.47);
    book.rotation.y = i === 0 ? -0.12 : 0.135;
    const cover = i ? '#42534c' : '#b96839';
    box(book, '#ffe0ac', 0.006, 0, 0, 0.251, 0.041, 0.185, 0.004);
    for (const sign of [-1, 1]) box(book, cover, 0, 0.022 * sign, 0, 0.276, 0.009, 0.202, 0.003);
    box(book, cover, -0.126, 0, 0, 0.024, 0.052, 0.203, 0.008);
    for (const dz of [-0.074, 0.077]) box(book, m.brass, -0.126, 0, dz, 0.026, 0.054, 0.004, 0.002);
    for (const h of [-0.01, 0.004, 0.013]) box(book, '#d8af7b', 0.006, h, 0.093, 0.248, 0.0016, 0.001);
  }
  const projection = hologram(p, m, top, shade);
  batch(p);
  root.add(projection);
  return projection;
}
