import { group, batch, pi } from '../model.js';
import { arc, sphere, loop, disk, box } from './forms.js';

export function rover(root, m, shade) {
  const target = [1.005, 0.203, -0.29];
  const base = group(root, target[0], 0, target[2]);
  base.rotation.y = -0.38;
  const body = group(base, 0, 0, 0);
  shade(body, 0, 0.001, 0, 0.484, 0.416, 0.57);
  sphere(body, m.bone, 0, 0.115, 0, 0.09, 0.126, 0.086);
  disk(body, m.ink, 0, 0.226, 0.027, 0.059, 0.045);
  loop(body, m.brass, 0, 0.168, 0.085, 0.021, 0.004);
  sphere(body, m.ice, 0, 0.168, 0.087, 0.017, 0.017, 0.005);
  const head = group(base, 0, 0.259, 0.032),
    mask = group(head, 0, 0, 0);
  sphere(mask, m.shell, 0, 0.045, 0, 0.125, 0.101, 0.101);
  sphere(mask, m.ink, 0, 0.047, 0.053, 0.109, 0.071, 0.067);
  sphere(mask, m.bone, 0, -0.006, 0.074, 0.074, 0.037, 0.041);
  sphere(mask, m.dark, 0, 0.008, 0.119, 0.012, 0.008, 0.005);
  const eyes = [];
  for (const s of [-1, 1]) {
    sphere(body, m.shell, 0.076 * s, 0.074, -0.034, 0.049, 0.071, 0.066);
    sphere(body, m.tan, 0.091 * s, 0.032, 0, 0.039, 0.028, 0.051);
    sphere(body, m.bone, 0.052 * s, 0.022, 0.09, 0.032, 0.021, 0.04);
    sphere(body, m.ink, 0.053 * s, 0.083, 0.067, 0.023, 0.034, 0.025);
    disk(body, m.shell, 0.05 * s, 0.056, 0.077, 0.026, 0.052, 0.022).rotation.x = -0.234;
    sphere(body, m.bone, 0.05 * s, 0.122, 0.053, 0.031, 0.051, 0.031).rotation.x = -0.211;
    disk(body, m.steel, 0.078 * s, 0.115, 0.059, 0.018, 0.013).rotation.z = pi / 2;
    loop(body, m.tan, 0.084 * s, 0.115, 0.059, 0.018, 0.003).rotation.y = pi / 2;
    for (const u of [-1, 1])
      arc(body, m.tan, 0.0013, [
        [0.052 * s + u * 0.009, 0.008, 0.121],
        [0.052 * s + u * 0.009, 0.021, 0.13],
        [0.052 * s + u * 0.009, 0.033, 0.121],
      ]);
    const ear = group(mask, 0.084 * s, 0.136, 0);
    ear.rotation.z = -s * 0.372;
    disk(ear, m.bone, 0, 0, 0, 0.047, 0.094, 0.006, 24);
    disk(ear, '#c68e69', 0, 0.002, 0.012, 0.033, 0.073, 0.003, 20);
    sphere(mask, m.tan, 0.115 * s, 0.027, 0.009, 0.019, 0.028, 0.023);
    arc(mask, m.dark, 0.0025, [
      [0, 0.005, 0.116],
      [s * 0.012, -0.004, 0.116],
      [s * 0.025, 0.002, 0.113],
    ]);
    const eye = sphere(head, m.ice, 0.046 * s, 0.055, 0.114, 0.014, 0.021, 0.007);
    eye.rotation.y = s * 0.265;
    eyes.push(eye);
  }
  const tail = group(base, 0.066, 0.045, -0.062);
  const path = [
    [0, 0, 0],
    [0.104, 0.012, -0.057],
    [0.147, 0.058, -0.075],
    [0.132, 0.146, -0.075],
    [0.117, 0.219, -0.069],
    [0.148, 0.262, -0.059],
  ];
  arc(tail, m.shell, 0.018, path);
  sphere(tail, m.bone, ...path.at(-1), 0.019);
  for (const [i, [x, y, z]] of path.slice(2, -1).entries()) {
    const band = disk(tail, m.brass, x, y, z, 0.019, 0.009);
    band.rotation.z = [-0.302, 0.253, -0.159][i];
    band.rotation.x = [-0.16, 0.017, 0.182][i];
  }
  batch(body);
  batch(mask);
  batch(tail);
  return {
    target,
    nap(time, since, height, active, focus) {
      const hello = since < 2.6 ? Math.sin(Math.min(1, since / 2.6) * pi) : 0;
      head.rotation.z = 0.075 * Math.sin(time * 1.1) + hello * 0.29;
      head.rotation.y = 0.18 * Math.cos(time * 0.78) + focus * 0.45;
      tail.rotation.z = 0.16 * Math.sin(time * 2.1) + hello * 0.19;
      const blink = active ? 1 - 0.94 * Math.pow(Math.max(0, Math.cos(1.47 * time + 2)), 110) : 1;
      for (const eye of eyes) eye.scale.y = 0.021 * blink;
    },
  };
}
