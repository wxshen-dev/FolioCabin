import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Use the same WebGL camera frame as the reduced-motion version of the tour.
const output = 'docs/preview/social-preview.png';
const cover = readFileSync('docs/preview/room-loop.svg', 'utf8');
const frame = cover.match(/<image id="studio"[^>]*href="(data:image\/webp;base64,[^"]+)"/)?.[1];
assert(frame, 'Missing studio render');
const mark = readFileSync('tools/site/mark.svg', 'utf8');
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
    <style>
      body { margin:0; background:#f7efe2; color:#203e33; font-family:Georgia,serif }
      img { position:absolute; width:744px; right:24px; top:46px }
      main { position:absolute; left:73px; top:75px }
      header { display:flex; gap:16px; align-items:center; font:700 18px Arial,sans-serif;
        letter-spacing:3px; text-transform:uppercase }
      svg { width:47px; height:47px }
      h1 { margin:74px 0 22px -5px; font-weight:400; font-size:98px; letter-spacing:-5px }
      p { margin:0; font-size:43px; line-height:1.18; letter-spacing:-1.45px; color:#393128 }
      em { color:#a24730 }
      footer { display:flex; gap:10px; margin-top:79px }
      i { display:block; height:7px; width:35px; border-radius:2px }
    </style>
    <img src="${frame}" alt="Ink and Mist">
    <main>
      <header>${mark}3D portfolio template</header>
      <h1>FolioCabin</h1>
      <p>Turn your resume into<br><em>a room to explore.</em></p>
      <footer>${['#a24730','#5e7760','#856137','#7f4351','#9a8064','#426676','#686480']
        .map((color) => `<i style="background:${color}"></i>`).join('')}</footer>
    </main></html>`);
  await page.locator('img').evaluate((img) => img.decode());
  const png = await page.screenshot();
  assert(png.length < 1_000_000, 'Cover must fit the social preview size limit');
  writeFileSync(output, png);
  console.log(output, png.length, 'bytes');
} finally {
  await browser.close();
}
