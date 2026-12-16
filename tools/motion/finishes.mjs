// Procedural finishes from the owner's oak desk and upholstered chair.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage();
  const images = await page.evaluate(() => {
    function seeded(seed) {
      return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    }
    function tex(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'), w, h);
      return c.toDataURL('image/png').split(',')[1];
    }
    function paleGrain(vertical) {
      return tex(vertical ? 192 : 1280, vertical ? 768 : 440, (c, w, h) => {
        const rng = seeded(810),
          length = vertical ? h : w,
          width = vertical ? w : h;
        c.save();
        if (vertical) {
          c.translate(w, 0);
          c.rotate(Math.PI * 0.5);
        }
        c.fillStyle = '#e3c390';
        c.fillRect(0, 0, length, width);
        for (let i = 0; i < 4; i++) {
          c.fillStyle = ['#ecce9e', '#e1bf8e', '#e5c797', '#ebcda0'][i];
          c.fillRect(0, (i * width) / 4, length, width / 4);
          c.fillStyle = '#82542c35';
          c.fillRect(0, (i * width) / 4, length, 1);
        }
        for (let i = 0; i < width * 2.8; i++) {
          const y = rng() * width,
            f = 0.008 + rng() * 0.018,
            a = rng() * 0.7 + 0.3;
          c.beginPath();
          for (let j = 0; j <= length + 4; j += 5) {
            const b =
              7 * Math.sin(y * 0.029 + j * 0.003) +
              3.6 * Math.cos(j * 0.009 - y * 0.04) +
              a * Math.sin(f * j + y);
            c.lineTo(j, y + b);
          }
          c.strokeStyle = rng() < 0.42 ? '#83522217' : '#fff5c92e';
          c.lineWidth = 0.35 + rng() * 0.93;
          c.stroke();
        }
        c.restore();
      });
    }
    function textile() {
      let seed = 3481;
      return tex(256, 256, (c, w, h) => {
        const im = c.createImageData(w, h);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const k = (j * w + i) * 4;
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const grain =
              (seed / 4294967296 - 0.5) * 24 +
              4 * Math.sin((i * Math.PI) / 2) +
              3 * Math.cos((j * Math.PI) / 2);
            [108, 91, 108].forEach((a, n) => (im.data[k + n] = a + grain));
            im.data[k + 3] = 255;
          }
        c.putImageData(im, 0, 0);
      });
    }
    return { oak: paleGrain(false), timber: paleGrain(true), textile: textile() };
  });
  mkdirSync('assets/furniture', { recursive: true });
  for (const [key, png] of Object.entries(images))
    writeFileSync('assets/furniture/' + key + '.png', Buffer.from(png, 'base64'));
} finally {
  await browser.close();
}
