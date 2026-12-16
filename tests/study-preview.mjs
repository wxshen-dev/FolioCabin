import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtempSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { buildSite } from '../tools/site/build.mjs';

const dist = mkdtempSync(join(tmpdir(), 'cabin-study-'));
const out = 'artifacts/08/';
mkdirSync(out, { recursive: true });
const mime = {
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  bin: 'application/octet-stream',
};
const files = new Map();
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (!/^\/(?:portfolio|sounds|items)\/[a-zA-Z0-9_.\/-]+$/.test(path) || path.includes('..')) throw Error();
    const bytes = files.get(path) ?? readFileSync(join(dist, path));
    res.writeHead(200, { 'Content-Type': mime[path.split('.').at(-1)] }).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
});
const errors = [];
const tab = (id) => '[data-view="' + id + '"]';
import { ready, checkCoffee } from './scene-checks.mjs';
async function snap(page, name) {
  await page.screenshot({ path: out + name + '.png' });
}
async function open(base, options = {}) {
  const page = await browser.newPage(options);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url());
  });
  const bins = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.pathname.endsWith('.bin')) bins.push(url.pathname.split('/').at(-1));
    if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') errors.push(req.url());
  });
  await page.goto(base + 'portfolio/index.html');
  assert.equal(bins.length, 0);
  assert.equal(await page.locator('script[src*="viewer"]').count(), 0);
  await page.locator('#studioMode').click();
  await ready(page);
  return { page, bins };
}
async function checkNav(page, manifest) {
  const links = page.locator('#decals a');
  await ready(page, 'computer');
  const boxes = [];
  for (const [i, item] of manifest.navigation.entries()) {
    const link = links.nth(i);
    assert.equal(await link.getAttribute('data-id'), item.id);
    assert.equal(await link.textContent(), item.label);
    const destination = new URL(await link.evaluate((a) => a.href));
    assert.equal(item.external ? destination.href : destination.pathname, item.href);
    const b = await link.boundingBox();
    assert(b.height >= 44 && b.width >= 44);
    const { width, height } = page.viewportSize();
    assert(b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height);
    assert(
      await link.evaluate((a) => {
        const r = a.getBoundingClientRect();
        // Neighbouring 44px hit areas must not intercept the upper drawing or lower caption.
        return [-14, 0, 14].every((dy) =>
          a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + dy)),
        );
      }),
    );
    boxes.push(b);
  }
  assert.equal(boxes.length, manifest.navigation.length);
  assert.equal(await links.count(), boxes.length);
}
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const profiles = { portfolio: 'portfolio', sounds: 'examples/sound' };
  const manifests = {};
  for (const [out, profile] of Object.entries(profiles)) {
    const { target } = buildSite({
      profile,
      out,
      dist,
      base: '/' + out + '/',
      studio: true,
      items: '/items/',
    });
    const m = JSON.parse(readFileSync(join(target, 'navigation.json')));
    manifests[out] = m;
    for (const id of [m.studio.character, m.studio.top, m.studio.bottom, m.studio.shoes, 'desk']) {
      files.set(
        '/items/' + id + '.bin',
        gzipSync(readFileSync('assets/wardrobe/' + id + '.glb'), { level: 1 }),
      );
    }
  }
  const primary = origin + '/portfolio/',
    en = origin + '/sounds/';
  const { page: p, bins } = await open(primary, { viewport: { width: 1440, height: 900 } });
  assert.deepEqual(bins.sort(), ['03.bin', 'desk.bin', 'hoodie.bin', 'joggers.bin', 'trainers.bin']);
  const frame = await p.screenshot();
  await p.waitForTimeout(550);
  assert(!frame.equals(await p.screenshot()), 'The default pose should animate');
  // Enter from the wide shot, tap again in the portrait and let her resume.
  const stage = await p.locator('#scene').boundingBox();
  await p.mouse.click(stage.x + stage.width * 0.5, stage.y + stage.height * 0.42);
  await ready(p, 'person');
  assert.equal(await p.getAttribute('body', 'data-action'), 'Greeting');
  await p.mouse.move(0, 0);
  await p.waitForTimeout(730);
  await snap(p, 'greeting');
  await p.waitForSelector('body[data-action=Typing]');
  await p.click('#leave');
  await ready(p);
  await p.click('#motion');
  await p.mouse.move(0, 0);
  await p.waitForTimeout(600);
  const frozen = await p.screenshot();
  await p.waitForTimeout(200);
  assert(frozen.equals(await p.screenshot()), 'The paused scene should stay still');
  await p.mouse.move(0, 0);
  await p.waitForTimeout(450);
  await snap(p, 'study');
  await p.click('#orbit');
  assert.equal(await p.getAttribute('#orbit', 'aria-pressed'), 'true');
  await p.click('#reset');
  await ready(p);
  assert.equal(await p.getAttribute('#orbit', 'aria-pressed'), 'false');
  await p.click('#coffee');
  await ready(p, 'screen');
  await snap(p, 'screen');
  await p.click('#leave');
  await ready(p);
  await p.focus(tab('hills'));
  await p.keyboard.press('Enter');
  await ready(p, 'hills');
  await snap(p, 'hills');
  await p.click('#leave');
  await ready(p);
  await p.click('#light');
  await p.waitForTimeout(500);
  await snap(p, 'night');
  await p.focus(tab('person'));
  await p.keyboard.press('Enter');
  await ready(p, 'person');
  await snap(p, 'portrait');
  await p.focus(tab('cat'));
  await p.keyboard.press('Enter');
  await ready(p, 'cat');
  await snap(p, 'cat');
  await p.keyboard.press('Escape');
  await ready(p);
  await p.click('#light');
  await p.focus('canvas');
  await p.keyboard.press('ArrowLeft');
  await p.mouse.move(730, 472);
  await p.mouse.down();
  await p.mouse.move(801, 489, { steps: 6 });
  await p.mouse.up();
  assert.equal(await p.locator('body').getAttribute('data-view'), 'room');
  await p.click('#reset');
  await ready(p);
  await p.focus(tab('computer'));
  await p.keyboard.press('Enter');
  await checkNav(p, manifests.portfolio);
  await p.waitForTimeout(400);
  await snap(p, 'study-computer');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'work');
  assert.equal(await p.textContent('#hint span'), 'Choose a sticker to explore');
  await p.keyboard.press('Enter');
  await p.waitForURL(primary + 'work/index.html');
  await p.waitForSelector('article:visible');
  await p.waitForTimeout(430);
  await snap(p, 'work');
  await p.locator('.filters button').nth(1).click();
  assert.deepEqual(
    await p.locator('.gallery li:visible').evaluateAll((rows) => rows.map((r) => r.dataset.category)),
    ['Product design', 'Product design'],
  );
  await p.locator('.filters button').first().click();
  await p.locator('.gallery a').first().click();
  await p.waitForURL(primary + 'work/snap/index.html');
  await p.locator('footer a[href*="desk"]').click();
  await p.waitForSelector('#hero:visible');
  await ready(p, 'computer');
  await p.keyboard.press('Escape');
  await ready(p);
  await p.click('#readMode');
  await p.waitForSelector('.directory');
  await p.waitForTimeout(430);
  await snap(p, 'directory');
  await p.click('.entry[data-id=about]');
  await p.waitForSelector('article');
  await p.waitForTimeout(430);
  await snap(p, 'about');
  await p.click('aside .back');
  await p.waitForURL(primary + 'portfolio/index.html');
  assert.equal(p.url(), primary + 'portfolio/index.html');
  await p.click('#clearIndex');
  assert.equal(await p.locator('.explored').count(), 0);
  await p.close();
  console.log('Desktop animation, pause, night, rotation, close-ups and keyboard access passed');
  const phone = {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  };
  const { page: m } = await open(primary, phone);
  assert.equal(await m.locator('#motion').getAttribute('aria-pressed'), 'true');
  await snap(m, 'study-mobile');
  await checkCoffee(m);
  await snap(m, 'coffee-mobile');
  await m.click('#leave');
  await ready(m);
  const box = await m.locator('canvas').boundingBox();
  await m.touchscreen.tap(box.x + box.width * 0.373, box.y + box.height * 0.434);
  assert.equal(await m.locator('body').getAttribute('data-night'), 'true');
  await m.tap('#light');
  await m.touchscreen.tap(box.x + box.width * 0.45, box.y + box.height * 0.53);
  await checkNav(m, manifests.portfolio);
  await snap(m, 'stickers-mobile');
  // Sample the printed drawings and captions in the 390px phone view independently of the links.
  const printed = [
    [0.68, 0.59, 0.68, 0.64],
    [0.50, 0.585, 0.50, 0.635],
    [0.30, 0.59, 0.34, 0.64],
    [0.32, 0.70, 0.32, 0.76],
    [0.51, 0.71, 0.51, 0.75],
    [0.39, 0.834, 0.39, 0.874],
    [0.69, 0.71, 0.69, 0.76],
    [0.60, 0.834, 0.60, 0.874],
  ];
  for (const [i, item] of manifests.portfolio.navigation.entries()) {
    const [x, y, labelX, labelY] = printed[i];
    const desk = await m.locator('canvas').boundingBox();
    await m.touchscreen.tap(desk.x + desk.width * x, desk.y + desk.height * y);
    assert.equal(await m.textContent('#preview-name'), item.label);
    assert.equal(await m.locator('.deskcopy .shortcuts a.selected').getAttribute('data-id'), item.id);
    if (item.external) {
      const open = m.locator('#preview-open');
      assert.equal(await open.getAttribute('href'), item.href);
      assert.equal(await open.getAttribute('target'), '_blank');
      assert.equal(await open.getAttribute('rel'), 'noopener noreferrer');
      continue;
    }
    await m.touchscreen.tap(desk.x + desk.width * labelX, desk.y + desk.height * labelY);
    await m.waitForURL(origin + item.href);
    assert(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await m.locator('main h1:visible').first().textContent(), item.label);
    if (item.id === 'notes') {
      await m.locator('.journal a').first().tap();
      await m.waitForURL(primary + 'notes/one-frame/index.html');
      await m.reload();
      await m.goBack();
    }
    await m.goBack();
    await m.waitForSelector('#hero:visible');
    await ready(m, 'computer');
  }
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    await m.setViewportSize({ width, height });
    await m.waitForTimeout(150);
    await checkNav(m, manifests.portfolio);
    assert(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await m.close();
  console.log('Phone touch tour, six pages, two social destinations, direct article refresh, camera return and rotation passed');
  const { page: e, bins: english } = await open(en, {
    viewport: { width: 1280, height: 865 },
    reducedMotion: 'reduce',
  });
  assert.deepEqual(english.sort(), ['01.bin', 'denim.bin', 'desk.bin', 'hoodie.bin', 'loafers.bin']);
  assert.equal(await e.locator(tab('cat')).count(), 0);
  await e.goto(en + 'study/index.html#cat');
  await ready(e);
  await snap(e, 'study-sound');
  await checkCoffee(e);
  await snap(e, 'coffee-sound');
  await e.click('#leave');
  await ready(e);
  await e.click(tab('computer'));
  await e.mouse.move(0, 0);
  await e.waitForTimeout(370);
  await checkNav(e, manifests.sounds);
  await snap(e, 'stickers');
  await e.hover('#decals a[data-id=tapes]');
  assert.equal(await e.textContent('#preview-name'), manifests.sounds.navigation[1].label);
  await e.click('#in');
  await checkNav(e, manifests.sounds);
  await e.click('#out');
  await checkNav(e, manifests.sounds);
  await e.click('#decals a[data-id=tapes]');
  await e.waitForURL(en + 'tapes/index.html');
  await e.close();
  for (const disable of ['javascript', 'webgl']) {
    const page = await browser.newPage({
      javaScriptEnabled: disable !== 'javascript',
      viewport: { width: 320, height: 568 },
    });
    if (disable === 'webgl')
      await page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null));
    const models = [];
    page.on('request', (r) => {
      if (r.url().includes('/items/')) models.push(r.url());
    });
    await page.goto(primary + 'study/index.html');
    if (disable === 'webgl') await page.waitForSelector('#error:visible');
    assert.deepEqual(models, []);
    await page.click('a[data-id=about]:visible');
    await page.waitForURL(primary + 'about/index.html');
    await page.close();
  }
  const failed = await browser.newPage();
  await failed.route('**/items/hoodie.bin', (r) => r.fulfill({ status: 404 }));
  await failed.goto(primary + 'study/index.html');
  await failed.waitForSelector('#error:visible');
  await failed.click('#readMode');
  await failed.waitForURL(primary + 'portfolio/index.html');
  assert.equal(failed.url(), primary + 'portfolio/index.html');
  await failed.close();
  const offline = buildSite({ dist, out: 'offline', studio: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(pathToFileURL(join(offline.target, 'study/index.html')).href + '#computer');
  await ready(page, 'computer');
  await page.click('#decals a[data-id=notes]');
  assert.match(page.url(), /notes\/index.html$/);
  await page.close();
  assert.deepEqual(errors, []);
  console.log('No-pet profile, remapped labels, shared items, offline build and JS/WebGL fallbacks passed');
} finally {
  await browser.close();
  server.close();
  rmSync(dist, { recursive: true, force: true });
}
