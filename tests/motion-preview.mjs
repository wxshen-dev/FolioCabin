import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const out = new URL('../artifacts/05/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 992 }, reducedMotion: 'reduce' });
  const errors = [],
    external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) external.push(req.url());
  });
  await page.goto(new URL('../dist/motion.html', import.meta.url).href);
  await page.waitForSelector('[data-loaded]');
  const canvas = page.locator('canvas'),
    bar = page.locator('#timeline');
  const button = (k, value) => page.locator('[data-' + k + '="' + value + '"]');
  const seek = async (t) => {
    await bar.evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event('input'));
    }, t);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  };
  const capture = async (name) => canvas.screenshot({ path: fileURLToPath(new URL(name + '.png', out)) });
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play');
  const images = new Set();
  for (const [view, clip, t] of [
    ['study', 'Seated', 0.5],
    ['side', 'Seated', 0.5],
    ['back', 'Idle', 1.3],
    ['face', 'Idle', 1.04],
    ['keys', 'Typing', 0.433],
    ['cup', 'Drink', 3.6],
  ]) {
    await button('clip', clip).click();
    await button('view', view).click();
    await seek(t);
    assert.equal(await button('clip', clip).getAttribute('aria-pressed'), 'true');
    assert.equal(await button('view', view).getAttribute('aria-pressed'), 'true');
    const img = await capture('web-' + view);
    assert.ok(img.length > 20000);
    images.add(img.toString('base64'));
  }
  assert.equal(images.size, 6);
  await button('clip', 'All').click();
  for (const [t, stage] of [
    [1, 'Seated'],
    [4, 'Idle'],
    [9, 'Typing'],
    [13.6, 'Reach'],
    [14.64, 'Grip'],
    [15.3, 'Lift'],
    [16.6, 'Sip'],
    [17.6, 'Set down'],
    [18.3, 'Release'],
    [19.1, 'Back to keys'],
  ]) {
    await seek(t);
    assert.equal(await page.textContent('#cue span'), stage);
  }
  await page.selectOption('#speed', '0.5');
  await seek(15);
  const before = await canvas.screenshot();
  await page.click('#play');
  await page.waitForFunction(() => Number(document.querySelector('#timeline').value) > 15.3);
  await page.click('#play');
  const paused = await bar.inputValue();
  assert.ok(!before.equals(await canvas.screenshot()));
  await page.waitForTimeout(100);
  assert.equal(await bar.inputValue(), paused);
  await canvas.press('Home');
  await canvas.blur();
  await seek(16.6);
  await page.screenshot({ path: fileURLToPath(new URL('player.png', out)) });
  const base = await canvas.screenshot();
  await page.mouse.move(420, 450);
  await page.mouse.down();
  await page.mouse.move(650, 450, { steps: 5 });
  await page.mouse.up();
  const turned = await canvas.screenshot();
  assert.ok(!base.equals(turned));
  await page.mouse.wheel(0, -240);
  await page.waitForTimeout(150);
  assert.ok(!turned.equals(await canvas.screenshot()));
  await canvas.press('Home');
  await canvas.blur();
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(140);
    const bounds = await page.evaluate(() =>
      [...document.querySelectorAll('button,select,input,footer,canvas')]
        .filter((el) => el.getBoundingClientRect().width)
        .every((el) => {
          const b = el.getBoundingClientRect();
          return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1;
        }),
    );
    await page.screenshot({ path: fileURLToPath(new URL('mobile-' + width + '.png', out)) });
    assert.ok(bounds, width + '×' + height);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(
    browser.version(),
    'offline, playback, slow motion, seeking, six cameras, orbit, zoom and three phone layouts OK',
  );
} finally {
  await browser.close();
}
