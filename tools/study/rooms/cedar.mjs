// Offline, deterministic quarter- and flat-sawn stock. The atlas holds eight
// different boards. They are never tiled within a plank. Only the forest room
// downloads the two maps, and no noise is evaluated on a visitor's CPU.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const page = await browser.newPage();
  const maps = await page.evaluate(() => {
    const W = 2048,
      H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');
    const dye = c.createImageData(W, H),
      detail = c.createImageData(W, H);
    let seed = 702137;
    function rnd() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const table = Float32Array.from({ length: 65536 }, () => rnd() * 2 - 1);
    const at = (x, y) => table[(x & 255) + 256 * (y & 255)];
    const lerp = (a, b, t) => a + (b - a) * t;
    const fade = (t) => t * t * (3 - 2 * t);
    function noise(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = fade(x - i),
        v = fade(y - j);
      return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
    }
    const { abs, sqrt, exp, sin, cos, pow } = Math;
    for (let k = 0; k < 8; k++) {
      const knots = Array.from({ length: [3, 1, 2, 1, 2, 2, 2, 3][k] }, (_, i) => ({
        u: 148 + 636 * i + rnd() * 441,
        v: 28 + rnd() * 73,
        r: 5.1 + rnd() * 7.3,
        tilt: rnd() * 0.4 - 0.2,
      }));
      const spine = [0.51, -0.61, 0.32, 1.5, 0.67, 0.11, 1.04, 0.58][k] * 128;
      for (let j = 0; j < 128; j++)
        for (let i = 0; i < W; i++) {
          const offset = ((k * 128 + j) * W + i) * 4;
          const x = i,
            y = j + k * 256;
          // Wandering pith and saw angle determine the broad, cathedral-like arcs.
          const drift =
            10 * noise(x / 228, y / 209) +
            4.7 * noise(x / 146, y / 64) +
            1.45 * noise(x / 55, y / 23) +
            0.37 * noise(x / 18, y / 9);
          let v = j + drift,
            knot = 0,
            halo = 0,
            scar = 0;
          for (const { u, v: cy, r, tilt } of knots) {
            const a = (x - u) / (r * 1.32),
              b = (j - cy) / r - a * tilt;
            if (abs(a) > 14 || abs(b) > 5) continue;
            const dist = sqrt(a * a + b * b) + 0.087 * noise(x / 5, y / 6);
            v -= 1.31 * r * b * exp(-0.35 * b * b - 0.043 * a * a);
            const mask = 1 - fade(Math.min(1, Math.max(0, (dist - 0.63) / 0.66)));
            knot += mask * (0.227 + 0.074 * cos(dist * 21) + 0.089 * noise(x / 6, y / 4));
            halo += exp(-((dist - 1.46) ** 2) * 2.4) * (0.04 - 0.084 * cos(dist * 8));
            scar += 0.113 * exp(-abs(a * 0.51) - abs(b + 0.08 * noise(x / 14, y / 2)) * 9);
          }
          const d = 51 + 19 * noise(x / 440, k * 0.891) + 9 * noise(x / 204, k + 24) + 0.009 * (i - 1024);
          const radial = sqrt((v - spine) ** 2 + d * d);
          const ray =
            radial * (0.134 + 0.052 * noise(k, 74)) +
            0.29 * noise(radial * 0.053, 31 + k) +
            0.022 * noise(x / 11, y / 2);
          const late = pow(0.5 + 0.5 * cos(ray * 6.283), 4.6);
          const dark = late * (0.081 + 0.046 * noise(ray * 2, k * 8) + 0.02 * noise(x / 105, v / 13));
          const fibre = noise(x / 37, v * 1.14 + k * 351) * 0.032 + noise(x / 7, v * 0.72) * 0.023;
          const tone =
            0.903 +
            0.048 * noise(v / 11, x / 210) +
            0.077 * noise(x / 185, v / 68) +
            0.034 * noise(radial / 18, k * 9) +
            0.016 * sin(ray * 6.283) -
            dark -
            knot -
            halo -
            scar;
          const pores = (rnd() - 0.5) * 0.067;
          const light = Math.min(1, tone + fibre + pores);
          const grain = dye.data,
            relief = detail.data;
          grain[offset] = 255 * light;
          grain[offset + 1] = 255 * (1.09 * light - 0.09);
          grain[offset + 2] = 255 * (1.18 * light - 0.18);
          grain[offset + 3] = 255;
          // Red holds height, green stores linear roughness. Neither is sRGB.
          relief[offset] = 128 + 426 * fibre + 482 * pores - 36 * late - 78 * scar - 62 * knot;
          relief[offset + 1] = 217 + 14 * noise(x / 74, y / 30) + 103 * fibre + 10 * late + 96 * pores;
          relief[offset + 2] = relief[offset];
          relief[offset + 3] = 255;
        }
    }
    return [dye, detail].map((m) => {
      c.putImageData(m, 0, 0);
      return canvas.toDataURL('image/webp', m === dye ? 0.9 : 0.78).split(',')[1];
    });
  });
  maps.forEach((src, i) =>
    writeFileSync(
      'assets/rooms/finishes/cedar-' + (i ? 'relief' : 'grain') + '.webp',
      Buffer.from(src, 'base64'),
    ),
  );
} finally {
  await browser.close();
}
