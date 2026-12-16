import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('.cache/movie05', { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 }, reducedMotion: 'reduce' });
  page.on('pageerror', console.error);
  await page.goto(pathToFileURL('dist/motion.html').href);
  await page.waitForSelector('[data-loaded]');
  await page.addStyleTag({
    content: 'header,footer,#cue{display:none} body{display:block}main{height:100%}',
  });
  await page.waitForTimeout(200);
  await page.exposeFunction('frameFile', (i, bytes) => {
    let x = Buffer.from(bytes.split(',')[1], 'base64');
    if (x.length < 10000) throw Error('incomplete frame ' + i + ' ' + x.length);
    writeFileSync('.cache/movie05/' + String(i).padStart(4, '0') + '.jpg', x);
    if (i % 60 === 0) console.log('Captured frame', i + 1, '/ 600');
  });
  await page.evaluate(async () => {
    const el = document.querySelector('canvas'),
      bar = document.querySelector('#timeline');
    const output = document.createElement('canvas');
    output.width = el.width;
    output.height = el.height;
    const ctx = output.getContext('2d'),
      bg = ctx.createRadialGradient(610, 490, 40, 610, 490, 850);
    bg.addColorStop(0, '#fff9eb');
    bg.addColorStop(1, '#f3ecdf');
    let last = '';
    for (let i = 0; i < 600; i++) {
      const t = i / 30;
      // Cut between the same cameras as the offline player at exact frame times.
      const shot =
        t < 2.5
          ? 'study'
          : t < 6.6
            ? 'face'
            : t < 8.9
              ? 'back'
              : t < 12.6
                ? 'keys'
                : t < 14.44
                  ? 'study'
                  : t < 17.58
                    ? 'cup'
                    : 'study';
      if (shot !== last) {
        document.querySelector('[data-view="' + shot + '"]').click();
        last = shot;
      }
      bar.value = t;
      bar.dispatchEvent(new Event('input'));
      await new Promise((res) =>
        requestAnimationFrame(() => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, output.width, output.height);
          ctx.drawImage(el, 0, 0);
          res();
        }),
      );
      await window.frameFile(i, output.toDataURL('image/jpeg', 0.96));
    }
  });
} finally {
  await browser.close();
}
