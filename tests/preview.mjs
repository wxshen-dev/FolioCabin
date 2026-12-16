import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const out = new URL('../artifacts/01/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 990, height: 1040 } });
  const errors = [],
    external = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) external.push(req.url());
  });
  await page.goto(new URL('../dist/index.html', import.meta.url).href);
  const canvas = page.locator('canvas');
  await page.waitForSelector('[data-loaded]', { timeout: 10000 });
  const capture = async (name) => canvas.screenshot({ path: fileURLToPath(new URL(name + '.png', out)) });
  const seen = new Set();
  const views = [];
  for (const name of ['front', 'three', 'side', 'back', 'face', 'hand', 'ear']) {
    await page.locator('[data-view="' + name + '"]').click();
    const snap = await capture(['hand', 'ear'].includes(name) ? 'web-' + name : name);
    assert(snap.length > 17000);
    seen.add(snap.toString('base64'));
    views.push(snap.toString('base64'));
  }
  assert.equal(seen.size, 7);
  await page.click('#reset');
  const base = await canvas.screenshot();
  await page.mouse.move(500, 470);
  await page.mouse.down();
  await page.mouse.move(640, 530, { steps: 7 });
  await page.mouse.up();
  const after = await canvas.screenshot();
  assert(!base.equals(after));
  await canvas.press('Home');
  await canvas.press('+');
  assert(!base.equals(await canvas.screenshot()));
  await page.click('#rotate');
  const rotating = await canvas.screenshot();
  await page.waitForTimeout(300);
  assert(!rotating.equals(await canvas.screenshot()));
  await page.click('#reset');
  assert.equal(await page.getAttribute('#rotate', 'aria-pressed'), 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: fileURLToPath(new URL('mobile.png', out)) });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  // The inspection sheet uses only screenshots taken from the exported GLB.
  const board = await browser.newPage({ viewport: { width: 1610, height: 850 } });
  await board.setContent(`<!doctype html><style>
  body{margin:0;background:#f8f4ec;display:flex;}
  img{display:block;width:390px;height:850px;object-fit:cover}
  img:first-child{width:440px}
  </style>${views
    .slice(0, 4)
    .map((src) => '<img src="data:image/png;base64,' + src + '">')
    .join('')}`);
  await board.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
  await board.screenshot({ path: fileURLToPath(new URL('turnaround.png', out)) });
  console.log(
    'Chrome',
    browser.version(),
    await page.locator('#stats').textContent(),
    '· seven views, drag, zoom, reset, mobile layout, offline OK',
  );
} finally {
  await browser.close();
}
