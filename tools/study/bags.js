// The hanging loop is the common origin, in metres. All rooms and the
// turntable reference this one set of models.
import { group, pi, finish } from './model.js';
import { panel, box, disk, arc, loop, sphere } from './orbital/forms.js';
import { backpack } from './library/backpack.js';
import { kinchaku, moonPurse, woven } from './textile-bags.js';

function fieldPack(anchor) {
  const p = group(anchor, 0, -0.37, 0.026);
  const shell = finish('#f1e9de', null, 0.39, 0.15);
  const seal = finish('#47425f', null, 0.64);
  const lilac = finish('#9385bc', null, 0.46, 0.12);
  const trim = finish('#e6ab60', null, 0.31, 0.55);
  const lamp = finish('#a8f5ff');
  lamp.emissive.set('#478ba8');
  arc(p, seal, 0.019, [
    [-0.102, 0.168, -0.05],
    [-0.079, 0.327, -0.032],
    [0, 0.37, -0.026],
    [0.079, 0.327, -0.032],
    [0.102, 0.168, -0.05],
  ]);
  panel(p, seal, 0, 0, -0.029, 0.361, 0.457, 0.13, 0.109, 0.023);
  panel(p, shell, 0, 0, 0.035, 0.367, 0.46, 0.123, 0.107, 0.031);
  panel(p, lilac, 0, -0.111, 0.091, 0.323, 0.172, 0.063, 0.06, 0.026);
  panel(p, seal, 0, -0.079, 0.123, 0.227, 0.022, 0.009, 0.011);
  box(p, trim, 0.079, -0.104, 0.137, 0.022, 0.059, 0.014, 0.006).rotation.z = -0.18;
  for (const side of [-1, 1]) {
    box(p, lilac, side * 0.198, -0.063, 0, 0.069, 0.22, 0.136, 0.032);
    box(p, trim, side * 0.198, -0.025, 0, 0.073, 0.027, 0.14, 0.012);
  }
  disk(p, seal, 0, 0.096, 0.098, 0.082, 0.014).rotation.x = pi / 2;
  loop(p, trim, 0, 0.096, 0.107, 0.081, 0.005);
  sphere(p, lilac, 0, 0.096, 0.109, 0.034, 0.034, 0.011);
  const orbit = loop(p, lamp, 0, 0.096, 0.12, 0.059, 0.004);
  orbit.scale.y = 0.28;
  orbit.rotation.z = 0.47;
  sphere(p, trim, 0.014, 0.149, 0.109, 0.009);
}

function canvasPrint(c) {
  c.strokeStyle = c.fillStyle = '#295599';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(239, 380);
  c.quadraticCurveTo(292, 265, 238, 130);
  c.stroke();
  for (const [x, y, angle] of [
    [225, 290, -0.79],
    [293, 227, 0.9],
    [216, 172, -0.82],
  ]) {
    c.beginPath();
    c.ellipse(x, y, 21, 57, angle, 0, 2 * pi);
    c.fill();
  }
}
function satchel(p, m) {
  arc(p, m.dark, 0.016, [
    [-0.1, 0.22, 0],
    [-0.07, 0.37, -0.023],
    [0.008, 0.431, -0.019],
    [0.076, 0.39, 0],
    [0.105, 0.23, 0],
  ]);
  for (const s of [-1, 1]) {
    arc(p, m.leather, 0.023, [
      [0.13 * s, 0.183, -0.055],
      [0.228 * s, 0.072, -0.081],
      [0.212 * s, -0.138, -0.086],
      [0.134 * s, -0.18, -0.052],
    ]);
  }
  panel(p, m.dark, 0, 0, -0.012, 0.425, 0.422, 0.129, 0.092, 0.022);
  panel(p, m.leather, 0, 0, 0.015, 0.42, 0.415, 0.155, 0.081, 0.018);
  panel(p, '#c17a3f', 0, -0.065, 0.104, 0.364, 0.195, 0.066, 0.042, 0.015);
  panel(p, '#804224', 0, 0.109, 0.119, 0.407, 0.177, 0.055, 0.056, 0.019);
  panel(p, '#a75c30', 0, 0.119, 0.124, 0.399, 0.174, 0.057, 0.052, 0.014);
  box(p, m.brass, 0, 0.122, 0.165, 0.045, 0.045, 0.008, 0.009).rotation.z = pi / 4;
  for (const x of [-0.114, 0.114]) {
    panel(p, '#653820', x, -0.027, 0.162, 0.037, 0.211, 0.013, 0.017);
    panel(p, m.brass, x, -0.011, 0.179, 0.061, 0.061, 0.018, 0.009, 0.001, [0.044, 0.042, 0.005]);
    disk(p, m.brass, x, 0.046, 0.176, 0.012, 0.014).rotation.x = pi / 2;
    box(p, m.brass, x, -0.015, 0.187, 0.006, 0.033, 0.007, 0.002);
  }
  for (let j = 0; j < 22; j++) box(p, '#eaa763', -0.166 + j * 0.016, 0.046, 0.159, 0.009, 0.003, 0.003);
}

export function hangingBag(parent, id) {
  const anchor = group(parent, 0, 0, 0);
  anchor.name = 'Bag_' + id;
  const build = { jade: moonPurse, kinchaku, capsule: fieldPack }[id];
  if (build) {
    build(anchor);
    return anchor;
  }
  if (id === 'daypack') {
    anchor.scale.setScalar(0.38);
    const hook = group(anchor, 0, 0, -0.215);
    backpack(hook, 0, 0.045);
    return anchor;
  }
  const brass = finish('#edaa4b', null, 0.29, 0.62);
  const leather = finish('#b06736', null, 0.56, 0.036);
  const dark = finish('#473931', null, 0.54, 0.14);
  const p = group(anchor, 0, -0.431, 0.019);
  if (id === 'satchel') {
    satchel(p, { dark, brass, leather });
    return anchor;
  }
  const [fabric, edge, w, h, d, r] = {
    tote: ['#faecd2', '#ab7546', 0.431, 0.422, 0.12, 0.035],
    scout: ['#647256', '#885032', 0.428, 0.47, 0.166, 0.08],
    camera: ['#343239', '#a45532', 0.468, 0.326, 0.165, 0.065],
    mini: ['#bc583d', '#743a29', 0.374, 0.361, 0.127, 0.17],
  }[id];
  const cloth = id === 'tote' ? woven(fabric, canvasPrint) : finish(fabric),
    trim = finish(edge, null, 0.59);
  const welt = finish('#f1d09c');
  const cap = d * 0.5;
  const rivet = (x, y, z, r = 0.009) => (disk(p, brass, x, y, z, r, 0.009).rotation.x = pi / 2);
  const belt = (x, y, z, length) => {
    panel(p, trim, x, y, z, 0.036, length, 0.019, 0.016);
    panel(p, brass, x, y, z + 0.016, 0.056, 0.047, 0.012, 0.009, 0.001, [0.038, 0.03, 0.004]);
    rivet(x, y + 0.043, z + 0.014);
    box(p, brass, x, y - 0.008, z + 0.024, 0.005, 0.03, 0.006, 0.001);
  };
  const handle = (m, x, z, size) =>
    arc(p, m, size, [
      [-x, h * 0.35, z],
      [-0.072, 0.36, z - 0.018],
      [0, 0.43, -0.019],
      [0.078, 0.36, z - 0.018],
      [x, h * 0.35, z],
    ]);
  handle(trim, w * 0.39, -cap * 0.5, 0.014);
  panel(p, cloth, 0, 0, 0, w, h, d, r, 0.014);
  if (id === 'tote') {
    handle(trim, 0.131, cap + 0.014, 0.013);
    panel(p, '#365c85', 0, -0.179, 0, w + 0.003, 0.075, d + 0.01, 0.024, 0.013);
    for (const x of [-0.131, 0.131]) {
      box(p, trim, x, 0.012, cap + 0.008, 0.027, 0.391, 0.023, 0.009);
      rivet(x, 0.164, cap + 0.022);
      rivet(x, -0.11, cap + 0.022);
    }
    panel(p, leather, 0.176, -0.114, cap + 0.009, 0.04, 0.027, 0.009, 0.004);
  } else if (id === 'scout') {
    for (const s of [-1, 1]) {
      panel(p, trim, s * 0.2, -0.077, 0, 0.082, 0.178, 0.146, 0.034, 0.014);
      panel(p, cloth, s * 0.095, -0.106, cap + 0.025, 0.161, 0.18, 0.066, 0.031, 0.011);
      panel(p, trim, s * 0.095, -0.061, cap + 0.061, 0.167, 0.071, 0.022, 0.025);
      rivet(s * 0.095, -0.071, cap + 0.077);
    }
    panel(p, trim, 0, 0.156, 0, 0.449, 0.178, d + 0.079, 0.07, 0.015);
    panel(p, cloth, 0, 0.162, 0, 0.451, 0.159, d + 0.092, 0.067, 0.01);
    belt(0, 0.082, cap + 0.071, 0.207);
    // A strapped wool bedroll with a coiled edge visible from either side.
    disk(p, '#ad6a39', 0, 0.265, 0.051, 0.072, 0.488).rotation.z = pi / 2;
    for (const sign of [-1, 1]) {
      disk(p, dark, sign * 0.145, 0.265, 0.051, 0.076, 0.035).rotation.z = pi / 2;
      box(p, brass, sign * 0.145, 0.264, 0.126, 0.038, 0.02, 0.009, 0.003);
      for (const radius of [0.034, 0.058])
        loop(p, trim, sign * 0.245, 0.265, 0.051, radius, 0.005).rotation.y = pi / 2;
    }
  } else if (id === 'camera') {
    panel(p, trim, 0, 0.089, cap + 0.007, 0.462, 0.16, 0.044, 0.048, 0.009);
    panel(p, cloth, 0, -0.046, cap + 0.03, 0.369, 0.18, 0.078, 0.041, 0.012);
    for (const x of [-0.155, 0.155]) belt(x, 0.029, cap + 0.087, 0.178);
    for (const [r, z, c] of [
      [0.088, 0.079, trim],
      [0.068, 0.094, brass],
      [0.059, 0.101, dark],
      [0.043, 0.107, cloth],
    ])
      disk(p, c, 0, -0.034, cap + z, r, 0.018).rotation.x = pi / 2;
    rivet(-0.021, -0.012, cap + 0.12, 0.009);
  } else {
    loop(p, trim, 0, 0, cap - 0.009, 0.171, 0.012);
    loop(p, welt, 0, 0, cap + 0.005, 0.162, 0.002);
    panel(p, trim, 0, 0.049, cap + 0.009, 0.336, 0.225, 0.038, [0.105, 0.105, 0.089, 0.089], 0.009);
    panel(p, cloth, 0, 0.056, cap + 0.016, 0.326, 0.216, 0.041, [0.103, 0.103, 0.081, 0.081], 0.009);
    rivet(0, -0.042, cap + 0.049, 0.023);
    box(p, dark, 0, -0.042, cap + 0.054, 0.007, 0.017, 0.004, 0.002);
  }
  return anchor;
}
