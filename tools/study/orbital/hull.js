import { pi, group, batch, plane, finish } from '../model.js';
import { random, paper } from '../paint.js';
import { panel, box, disk, lightbar } from './forms.js';
import { space } from './earth.js';

function deck(root, m) {
  const plate = group(root, 0, 0, 0.105);
  plate.rotation.x = -pi / 2;
  for (const [z, c, w, h, d, r] of [
    [-0.104, m.ink, 2.91, 2.69, 0.098, 0.145],
    [-0.059, m.steel, 2.91, 2.69, 0.01, 0.142],
    [-0.037, m.hull, 2.91, 2.69, 0.041, 0.14],
    [-0.015, m.trim, 2.766, 2.553, 0.016, 0.115],
  ]) {
    panel(plate, c, 0, 0, z, w, h, d, 0.031, 0.005);
  }
  const floor = paper(
    1440,
    1320,
    (c) => {
      c.fillStyle = '#555966';
      c.fillRect(0, 0, 1440, 1320);
      function line(x, y, w, h, r, color, width) {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
      for (const sign of [-1, 1]) {
        const x = 720 + sign * 552;
        line(x - 10, 58, 20, 1183, 10, '#302d31', 3);
        line(x - 4, 61, 8, 1178, 4, '#e9a14b', 7);
        for (let i = 0; i < 7; i++) {
          const y = 63 + i * 176;
          line(x + sign * 60 - 30, y, 62, 162, 14, '#36383f', 2);
        }
      }
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 4; i++) {
          const x = 205 + 258 * i,
            y = 34 + 208 * j;
          line(x, y + 1, 254, 204, 20, '#868593', 5);
          line(x, y, 254, 204, 20, '#31343e', 3);
          for (const s of [0, 1])
            for (const t of [0, 1]) {
              const u = x + 17 + s * 220,
                v = y + 17 + t * 170;
              line(u - 3, v - 3, 6, 6, 3, '#252631', 3);
              c.fillStyle = '#938b82';
              c.fillRect(u - 3, v, 6, 1);
            }
        }
      for (const x of [353, 824]) {
        line(x, 1157, 246, 66, 22, '#c1b4a2', 3);
        line(x, 1158, 246, 66, 22, '#2a2930', 6);
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 22; i++) {
            const a = x + 11 + 10.5 * i + (j % 2) * 4,
              b = 1169 + j * 11;
            c.beginPath();
            c.arc(a, b, 4.4, 0, pi * 2);
            c.fillStyle = '#1b1f2a';
            c.fill();
          }
      }
    },
    15,
  );
  const surface = finish('#fff', floor, 0.55, 0.09);
  plane(plate, 0, 0, 0, 2.68, 2.46, surface);
  batch(plate);
}

export function hull(root, m, dusk, sky) {
  deck(root, m);
  const back = group(root, 0, 0, -1.133);
  const left = group(root, -1.36, 0, 0.11);
  left.rotation.y = pi / 2;
  // Each pressure bulkhead has a level outer rim and rounded inset trim.
  for (const [p, w, sign] of [
    [back, 2.81, 1],
    [left, 2.58, -1],
  ]) {
    panel(p, m.hull, 0, 1.01, 0, w, 2.08, 0.145, 0.025, 0.014);
    panel(p, m.tan, -sign * 0.006, 1.004, 0.067, w - 0.116, 1.955, 0.048, 0.043, 0.009);
    panel(p, m.shell, -sign * 0.006, 0.997, 0.091, w - 0.155, 1.916, 0.027, 0.048, 0.008);
    panel(p, m.trim, -sign * 0.019, 0.045, 0.114, w - 0.113, 0.065, 0.04, 0.029);
  }
  // Separate seals create real parallax when viewed along the left wall.
  const port = group(left, -0.012, 1.201, 0.105);
  panel(port, m.hull, 0, 0, 0.057, 2.226, 1.115, 0.123, 0.549, 0.016, [2.075, 0.965, 0.475]);
  panel(port, m.steel, 0, 0, 0.044, 2.085, 0.974, 0.077, 0.483, 0.009, [1.97, 0.88, 0.435]);
  panel(port, m.ink, 0, 0, 0.046, 1.956, 0.873, 0.087, 0.431, 0.004, [1.887, 0.805, 0.399]);
  const dispose = space(port, dusk, sky);
  for (const x of [-0.96, -0.455, 0.048, 0.553, 1.053]) {
    const w = x < -0.94 || x > 1 ? 0.317 : 0.484;
    panel(left, m.tan, x, 0.304, 0.112, w, 0.428, 0.014, 0.032);
    panel(left, m.shell, x, 0.307, 0.121, w - 0.012, 0.417, 0.012, 0.031);
    for (const dx of [-1, 1])
      for (const dy of [-1, 1])
        disk(
          left,
          m.steel,
          x + dx * (w / 2 - 0.03),
          0.305 + dy * 0.183,
          0.132,
          0.008,
          0.006,
          0.008,
          10,
        ).rotation.x = pi / 2;
  }
  for (const x of [-0.58, 0.513]) {
    lightbar(left, m, x, 1.861, 0.115, 0.405);
    lightbar(left, m, x, 0.58, 0.116, 0.437);
  }
  lightbar(left, m, -0.992, 0.218, 0.142, 0.227);
  for (const x of [-1.086, -0.675, -0.264]) {
    panel(back, m.tan, x, 0.98, 0.116, 0.408, 1.657, 0.018, 0.048);
    panel(back, m.shell, x, 0.98, 0.126, 0.391, 1.642, 0.017, 0.042);
    for (const y of [0.201, 1.75]) disk(back, m.steel, x - 0.14, y, 0.14, 0.01, 0.01).rotation.x = pi / 2;
  }
  lightbar(back, m, -0.722, 1.871, 0.118, 0.371);
  for (const x of [-1.041, -0.768, -0.495]) {
    box(back, m.steel, x, 1.543, 0.169, 0.276, 0.076, 0.062, 0.015);
    box(back, m.dark, x, 1.543, 0.209, 0.102, 0.032, 0.018, 0.008);
    disk(back, m.brass, x, 1.536, 0.23, 0.022, 0.055).rotation.x = pi / 2;
  }
  for (const [p, w] of [
    [left, 2.58],
    [back, 2.81],
  ]) {
    for (const y of [0.422, 1.286]) {
      const s = p === left ? -1 : 1;
      box(p, m.ink, s * (w / 2 + 0.015), y, 0, 0.003, 0.009, 0.145);
      box(p, m.ink, s * (w / 2 - 0.026), y, 0.086, 0.068, 0.008, 0.004);
    }
    for (const x of [-0.51, 0.11, 0.594]) {
      box(p, m.ink, x, 2.065, 0, 0.009, 0.004, 0.147);
      box(p, m.ink, x, 2.019, 0.086, 0.008, 0.081, 0.003);
    }
  }
  return { back, left, dispose };
}
