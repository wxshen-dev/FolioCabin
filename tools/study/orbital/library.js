import * as T from 'three';
import { pi, group, batch, finish } from '../model.js';
import { random } from '../paint.js';
import { panel, box, disk, loop, lightbar, sphere, arc } from './forms.js';

import { hangingBag } from '../bags.js';

function plant(parent, m, shade) {
  const p = group(parent, 0.527, 0.794, 0.365);
  shade(p, 0, 0.001, 0, 0.424, 0.329, 0.65);
  disk(p, m.dark, 0, 0.018, 0, 0.174, 0.036);
  disk(p, m.brass, 0, 0.029, 0, 0.178, 0.021);
  const glass = new T.MeshPhysicalMaterial({
    color: '#d6eeed',
    transparent: true,
    opacity: 0.135,
    roughness: 0.19,
    metalness: 0.21,
    depthWrite: false,
  });
  disk(p, glass, 0, 0.121, 0, 0.16, 0.164);
  sphere(p, glass, 0, 0.202, 0, 0.16);
  const r = random();
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      d = 0.113 * Math.sqrt(r());
    sphere(p, i % 3 ? '#878a40' : '#a3a54d', Math.cos(a) * d, 0.053, Math.sin(a) * d, 0.038, 0.028, 0.038);
  }
  for (const [x, z, h] of [
    [0, -0.012, 0.254],
    [-0.072, 0.028, 0.179],
    [0.069, 0.037, 0.138],
  ]) {
    arc(p, '#676e32', 0.004, [
      [x, 0.052, z],
      [x * 1.15, 0.11, z],
      [x * 0.85, 0.052 + h, z],
    ]);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        k = i / 14,
        l = (1 - k * 0.65) * 0.054;
      const leaf = sphere(
        p,
        ['#9ea237', '#6c8d39', '#b7b441'][i % 3],
        x + Math.sin(a) * l * 0.62,
        0.087 + h * k * 0.84,
        z + Math.cos(a) * l * 0.62,
        l * 0.39,
        l,
        l * 0.21,
      );
      leaf.rotation.set(0.98, a, 0, 'YXZ');
    }
  }
}

function instrument(parent, m, shade) {
  const p = group(parent, 0.244, 1.304, 0.398);
  shade(p, 0, 0.003, 0, 0.386, 0.293, 0.68);
  disk(p, m.dark, 0, 0.018, 0, 0.119, 0.031);
  disk(p, m.brass, 0, 0.036, 0, 0.127, 0.024);
  disk(p, m.brass, 0, 0.124, 0, 0.029, 0.168, 0.009);
  sphere(p, m.brass, 0, 0.254, 0, 0.071);
  const moving = group(parent, 0.244, 1.558, 0.398);
  moving.rotation.z = 0.184;
  for (let i = 0; i < 4; i++) {
    const r = 0.1 + i * 0.036;
    const o = group(moving, 0, 0, 0);
    o.rotation.x = pi / 2 + 0.385 * (i - 1);
    loop(o, m.brass, 0, 0, 0, r, 0.003);
    sphere(
      o,
      [m.bone, m.brass, '#e7933d', m.steel][i],
      r * Math.cos(i * 4),
      r * Math.sin(i * 4),
      0,
      0.014 + i * 0.004,
    );
  }
  moving.removeFromParent();
  batch(moving);
  return moving;
}

export function library(back, m, bag, shade) {
  if (bag) {
    // The middle hook is part of the hull. Leave space beside the porthole.
    const item = hangingBag(back, bag);
    item.position.set(-0.768, 1.571, 0.233);
    item.scale.multiplyScalar(0.79);
    item.rotation.z = -0.029;
  }
  const w = 1.5,
    x = 0.54;
  panel(back, m.shell, x, 1.032, 0.139, w, 1.779, 0.049, [0.36, 0.495, 0.11, 0.11], 0.01);
  panel(back, m.shell, x, 0.434, 0.227, 1.466, 0.554, 0.156, 0.085, 0.01);
  panel(back, m.ink, x, 1.271, 0.165, w - 0.103, 1.17, 0.024, [0.311, 0.437, 0.067, 0.067], 0.01);
  panel(back, m.lining, x, 1.284, 0.178, w - 0.124, 1.168, 0.016, [0.275, 0.397, 0.045, 0.045], 0.009);
  panel(back, m.bone, x, 1.267, 0.295, w - 0.003, 1.302, 0.249, [0.353, 0.468, 0.092, 0.092], 0.009, [
    w - 0.117,
    1.167,
    [0.295, 0.402, 0.061, 0.061],
  ]);
  for (const y of [0.773, 1.281]) {
    box(back, m.timber, x, y, 0.365, 1.365, 0.044, 0.377, 0.011);
    box(back, m.tan, x, y - 0.023, 0.345, 1.356, 0.012, 0.357, 0.005);
  }
  // A recessed shelf diffuser illuminates the jars without a second shadow pass.
  for (const [y,w] of [[1.243,1.18],[1.849,.593]]){
    box(back,m.steel,x,y,.328,w,.024,.076,.007);
    box(back,m.core,x,y-.012,.337,w-.018,.011,.051,.004);
  }
  for(const y of [.773,1.281]){
    for(const x0 of [.013,1.055])box(back,m.brass,x0,y,.555,.147,.015,.009,.004);
  }
  const clock = instrument(back, m, shade);
  for (let j = 0; j < 5; j++) {
    const h = [0.288, 0.397, 0.347, 0.368, 0.31][j],
      u = 0.573 + 0.069 * j;
    box(
      back,
      ['#bb8859', '#495447', '#9d562e', '#95502a', '#cea06a'][j],
      u,
      1.303 + h / 2,
      0.393,
      0.068,
      h,
      0.218,
      0.009,
    );
    for (const offset of [0.025, 0.043, h - 0.049, h - 0.035])
      box(back, m.brass, u, 1.303 + offset, 0.504, 0.057, 0.004, 0.003);
  }
  const lunar = group(back, 1.072, 1.303, 0.377);
  disk(lunar, m.brass, 0, 0.023, 0, 0.105, 0.046);
  sphere(lunar, m.tan, 0, 0.141, 0, 0.105);
  for (let j = 0; j < 28; j++) {
    const r = 0.007 + (j % 4) * 0.0029;
    const c = group(lunar, 0, 0.141, 0);
    c.rotation.set(Math.asin((2 * (j + 0.5)) / 28 - 1), j * 2.4, 0, 'YXZ');
    loop(c, m.bone, 0, 0, 0.103, r, 0.002);
    disk(c, '#ba9b80', 0, 0, 0.104, r, 0.003).rotation.x = pi / 2;
  }
  plant(back, m, shade);
  for (const [u, h, r] of [
    [0.914, 0.317, 0.076],
    [1.101, 0.257, 0.069],
    [0.088, 0.394, 0.079],
  ]) {
    for (const [y, t, k, a] of [
      [h / 2, h, 1, m.steel],
      [h - 0.058, 0.03, 0.96, m.dark],
      [h - 0.025, 0.05, 1.04, m.steel],
      [0.03, 0.012, 1.01, m.brass],
      [h - 0.089, 0.008, 1.01, m.brass],
    ])
      disk(back, a, u, 0.795 + y, 0.382, r * k, t);
  }
  box(back, m.shell, 0.257, 1.032, 0.323, 0.048, 0.46, 0.28, 0.018);
  for (const u of [0.088, 0.914, 1.101, 0.527])
    shade(back, u, 0.796, 0.387, u === 0.527 ? 0.484 : 0.235, 0.285, 0.64);
  for (const y of [0.81, 1.319]) box(back, m.brass, x, y - 0.057, 0.552, 1.318, 0.004, 0.005);
  for (const u of [0.574, 0.645, 0.716, 0.787, 0.858]) {
    box(back, m.brass, u, 1.529, 0.504, 0.032, 0.008, 0.004);
    box(back, m.brass, u, 1.511, 0.504, 0.043, 0.003, 0.004);
  }
  for (const u of [0.215, 0.87]) {
    panel(back, m.tan, u, 0.383, 0.313, 0.628, 0.408, 0.077, 0.058, 0.006);
    panel(back, m.shell, u, 0.386, 0.344, 0.612, 0.39, 0.056, 0.05, 0.009);
    box(back, m.dark, u, 0.492, 0.39, 0.177, 0.033, 0.048, 0.016);
    box(back, m.steel, u, 0.5, 0.41, 0.151, 0.012, 0.023, 0.005);
    lightbar(back, m, u, 0.67, 0.416, 0.306);
  }
  return clock;
}
