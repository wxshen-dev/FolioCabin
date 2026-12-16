import { coat } from './coat.js';
import { T, group, arc, bead, sphere, rod, mesh, pi, finish, paper, random } from './craft.js';
import { tabby } from '../library/tabby.js';
import { batch as combine } from '../library/forms.js';
import { batch } from '../model.js';
import { sleep } from '../library/sleep.ts';

export function houseCat(scene, camera) {
  const base = group(scene, -1.15, -0.029, 0.968);
  base.scale.setScalar(0.38);
  const update = tabby(base, 0, 0);
  combine(base);
  return { target: [-1.15, 0.165, 0.951], nap: sleep(scene, base, camera), update };
}
export function puppy(scene, id, shade) {
  const shiba = id === 'shiba';
  const p = group(scene, -1.058, 0.005, 1.037);
  p.rotation.y = 0.355;
  const fuzz = paper(
    512,
    256,
    (c) => {
      c.fillStyle = '#fffaef';
      c.fillRect(0, 0, 512, 256);
      const r = random(11);
      for (let i = 0; i < 9200; i++) {
        c.fillStyle = i % 3 ? '#91411924' : '#fff5ae9c';
        c.fillRect(512 * r(), 256 * r(), 1, 2 + 9 * r());
      }
    },
    12,
  );
  const fur = finish(shiba ? '#c0692b' : '#eda54e', fuzz),
    ears = finish(shiba ? '#ab5429' : '#bc6526', fuzz),
    cream = finish(shiba ? '#fff3d7' : '#ffe1a5', fuzz),
    black = finish('#291d1c', null, 0.32, 0.031);
  shade(p, 0, 0.004, 0, 0.875, 0.571, 0.59);
  const chest = group(p, -0.06, 0, -0.048);
  sphere(chest, fur, 0, 0.137, 0, 0.268, 0.148, 0.171);
  sphere(chest, cream, 0.107, 0.101, 0.08, 0.139, 0.084, 0.101);
  sphere(chest, fur, -0.114, 0.103, 0.104, 0.139, 0.099, 0.091);
  for (const s of [-1, 1]) {
    rod(chest, cream, [0.149 + s * 0.066, 0.101, 0.07], [0.199 + s * 0.079, 0.038, 0.218], 0.055, 0.038, 24);
    shade(p, 0.139 + s * 0.079, 0.005, 0.17, 0.198, 0.26, 0.61);
  }
  const lids = group(p, 0, 0, 0);
  const head = group(p, 0.138, 0.153, 0.076);
  const tail = group(p, -0.269, 0.12, -0.05);
  const curl = shiba
    ? [
        [0.074, 0, 0],
        [-0.039, 0.03, 0.063],
        [-0.061, 0.129, 0.12],
        [0.016, 0.185, 0.156],
        [0.101, 0.135, 0.169],
        [0.076, 0.068, 0.176],
      ]
    : [
        [0.051, 0, 0],
        [-0.065, -0.027, 0.099],
        [0.049, -0.051, 0.23],
        [0.163, -0.063, 0.254],
      ];
  arc(tail, fur, 0.049, curl);
  sphere(tail, cream, ...curl.at(-1), 0.051, 0.05, 0.048);
  if (shiba)
    arc(tail, cream, 0.044, [
      [0.076, 0.068, 0.176],
      [0.032, 0.071, 0.181],
      [0.019, 0.11, 0.178],
    ]);
  sphere(head, fur, 0, 0.03, 0, 0.137, 0.113, 0.114);
  sphere(head, cream, 0, -0.021, 0.033, 0.124, 0.08, 0.105);
  for (const s of [-1, 1]) {
    const x = 0.054 * s;
    sphere(chest, cream, 0.199 + x * 1.47, 0.037, 0.21, 0.048, 0.036, 0.078);
    for (let k = -1; k <= 1; k++)
      bead(chest, cream, 0.199 + x * 1.47 + k * 0.022, 0.033, 0.271, 0.016, 0.023, 0.025);
    sphere(head, fur, x, 0.035, 0.058, 0.07, 0.066, 0.063);
    sphere(head, cream, x * 0.501, -0.023, 0.114, 0.048, 0.034, 0.041);
    sphere(head, cream, x, 0.061, 0.119, shiba ? 0.016 : 0.01, shiba ? 0.008 : 0.006, 0.004).rotation.z =
      -s * 0.22;
    arc(lids, black, 0.003, [
      [s * 0.033, 0.023, 0.126],
      [x, 0.016, 0.124],
      [s * 0.085, 0.028, 0.116],
    ]);
    if (shiba) {
      rod(head, fur, [s * 0.078, 0.078, -0.018], [s * 0.117, 0.197, -0.017], 0.056, 0.007, 12);
      rod(head, '#77372a', [s * 0.083, 0.109, 0.007], [s * 0.114, 0.179, -0.008], 0.029, 0.003);
    } else {
      sphere(head, ears, s * 0.125, 0.012, 0.031, 0.049, 0.104, 0.059).rotation.z = 0.3 * s;
      for (let k = 0; k < 6; k++)
        bead(
          head,
          ears,
          s * (0.093 + k * 0.011),
          0.015,
          0.071 - 0.001 * k,
          0.012,
          0.093 - 0.004 * k,
          0.014,
        ).rotation.z = 0.28 * s;
    }
  }
  sphere(head, black, 0, -0.001, 0.155, 0.027, 0.019, 0.017);
  arc(head, black, 0.002, [
    [0, -0.009, 0.159],
    [0, -0.038, 0.154],
    [0.024, -0.045, 0.149],
    [0.04, -0.041, 0.15],
  ]);
  arc(head, black, 0.002, [
    [0, -0.038, 0.154],
    [-0.024, -0.045, 0.149],
    [-0.04, -0.041, 0.15],
  ]);
  for (const g of [head, tail, chest, lids]) batch(g);
  for (const g of [head, chest, tail]) coat(g, [fur, cream, ears], shiba, g === head);
  head.add(lids);
  const eyes = group(head, 0, 0.022, 0.124);
  for (const s of [-1, 1]) {
    sphere(eyes, black, s * 0.056, 0, 0, 0.013, 0.014, 0.008);
    bead(eyes, '#fff9e8', s * 0.056 - 0.004, 0.007, 0.008, 0.0036);
  }
  return {
    target: [-1.044, 0.165, 1.089],
    nap(t, elapsed, h, active) {
      const smooth = (a, b) => T.MathUtils.smoothstep(elapsed, a, b);
      const lift = active ? smooth(0.08, 0.64) * (1 - smooth(1.94, 2.86)) : 0;
      const b = Math.sin(2.37 * t);
      chest.scale.y = 1 + 0.015 * b;
      head.position.y = 0.143 + 0.002 * b + 0.071 * lift;
      head.rotation.x = 0.19 - lift * 0.423;
      head.rotation.y = -0.173 + 0.177 * lift;
      head.rotation.z = -0.09 + 0.215 * lift;
      lids.visible = lift < 0.3;
      eyes.visible = !lids.visible;
      eyes.scale.y = Math.max(0.001, lift);
      tail.rotation.y = (0.032 + (shiba ? 0.154 : 0.315) * lift) * Math.sin(t * 9);
    },
  };
}
