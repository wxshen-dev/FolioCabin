import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { personalize } from '../tools/personalize/build.mjs';
import { ready } from './scene-checks.mjs';

const { target } = personalize({ demo: true });
const root = pathToFileURL(join(target, 'index.html')).href;
const out = 'artifacts/first';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const errors = [];
  const p = await browser.newPage({
    viewport: { width: 1300, height: 810 },
    deviceScaleFactor: 1.5,
    reducedMotion: 'reduce',
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  p.on('requestfailed', (r) => errors.push(r.url()));
  async function shot(name) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(250);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name);
    await p.screenshot({ path: join(out, name + '.png'), animations: 'disabled' });
  }
  await p.goto(root);
  await ready(p);
  assert.equal(await p.getAttribute('html', 'data-theme'), 'ink');
  assert.match(await p.innerText('body'), /Jun Park/);
  await shot('home');
  await p.click('.primary');
  await ready(p, 'computer');
  assert.equal(await p.locator('#decals a').count(), 7);
  for (const [id, href] of [
    ['github', 'https://github.com/'],
    ['linkedin', 'https://www.linkedin.com/'],
  ]) {
    const link = p.locator('#decals [data-id=' + id + ']');
    assert.equal(await link.getAttribute('href'), href);
    assert.equal(await link.getAttribute('target'), '_blank');
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
    await link.hover();
    assert.equal(await p.locator('#preview-open').getAttribute('href'), href);
  }
  await p.hover('#decals [data-id="work"]');
  await shot('desk');
  await p.click('#decals [data-id="work"]');
  await p.waitForSelector('.gallery');
  await shot('work');
  async function openFieldGuide() {
    await p.getByText('Tide Tables', { exact: true }).first().click();
    await p.waitForSelector('article h1');
    assert.equal(await p.textContent('article h1'), 'Tide Tables');
    assert.equal(await p.textContent('article time'), '2025');
    assert.match(await p.innerText('article'), /page edges/);
    assert.equal(p.url(), new URL('work/tide-tables/index.html', root).href);
  }
  await openFieldGuide();
  await shot('tide-tables');
  await p.click('article [rel="next"]');
  await p.waitForSelector('article h1');
  assert.equal(await p.textContent('article h1'), 'Fold Index');
  assert.equal(await p.locator('time').count(), 0);
  await p.reload();
  await p.waitForSelector('article h1');
  assert.match(await p.innerText('article'), /three folds/);
  await p.click('#readMode');
  await p.waitForSelector('.directory');
  assert.equal(await p.locator('.entry').count(), 7);
  await shot('directory');
  await p.click('.entry[data-id=experience]');
  await p.waitForSelector('article h1');
  await shot('experience');
  for (const width of [390, 320]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 640 });
    await p.goto(root);
    await ready(p);
    await shot('home-' + width);
    await p.click('#readMode');
    await p.waitForSelector('.directory');
    await shot('directory-' + width);
    await p.click('.entry[data-id=work]');
    await p.waitForSelector('.gallery');
    await shot('work-' + width);
    await openFieldGuide();
    await shot('tide-tables-' + width);
    await p.click('aside summary');
    await p.click('.section-menu [data-id=experience]');
    await p.waitForSelector('article h1');
    assert.match(await p.innerText('article'), /Fieldline Press/);
    await shot('experience-' + width);
  }
  // Sample every frame, including the first paint of a direct directory link.
  const motion = await browser.newPage({ reducedMotion: 'no-preference' });
  await motion.addInitScript(() => {
    window.maxOverflow = 0;
    let start;
    function measure() {
      start ??= performance.now();
      const root = document.documentElement;
      window.maxOverflow = Math.max(window.maxOverflow, root.scrollWidth - root.clientWidth);
      if (performance.now() - start < 1500) requestAnimationFrame(measure);
    }
    requestAnimationFrame(measure);
  });
  for (const width of [320, 390]) {
    await motion.setViewportSize({ width, height: 844 });
    await motion.goto(new URL('portfolio/index.html', root).href);
    await motion.waitForSelector('.directory');
    await motion.waitForTimeout(400);
    const overflow = await motion.evaluate(() => window.maxOverflow);
    assert(overflow <= 1, 'Directory entry overflowed by ' + overflow + 'px at ' + width + 'px');
  }
  await motion.close();
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(new URL('portfolio/index.html', root).href);
  assert.equal(await plain.locator('.entry').count(), 7);
  await plain.goto(new URL('work/tide-tables/index.html', root).href);
  assert.match(await plain.innerText('article'), /page edges/);
  assert(!readFileSync(join(target, 'navigation.json'), 'utf8').includes('contact'));
  assert.deepEqual(errors, []);
  console.log(
    'Verified offline home, Work sticker, both projects, reload, phone navigation and script-free reading.',
  );
} finally {
  await browser.close();
}
