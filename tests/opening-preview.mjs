import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { previewServer, readDemo } from '../tools/release/demo.mjs';
import { rooms, roomLooks } from '../tools/study/rooms/catalog.mjs';
import { ready } from './scene-checks.mjs';

const files = readDemo('dist/demo');
const { studio } = JSON.parse(files.get('navigation.json'));
for (const [key, value] of Object.entries(roomLooks['ink-crane'])) {
  assert.equal(studio[key], value, 'Demo cover mismatch for ' + key);
}
assert(!files.get('portfolio/index.html').includes('id="opening"'));
const server = previewServer(files);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const errors = [];
async function visit(path, options = {}, prepare) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options });
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(e.message));
  await prepare?.(p);
  await p.goto(base + path, { waitUntil: 'commit' });
  return p;
}

async function checkCover(p, room, moving = true) {
  const cover = p.locator('#opening[data-room="' + room + '"]');
  await cover.waitFor();
  assert(await p.locator('.page').evaluate((el) => el.inert));
  assert.equal(await cover.locator('svg.casement').count(), 1);
  assert.equal(await cover.locator('.wordmark').textContent(), 'Mina Lin');
  assert(await cover.evaluate((el) => el.scrollWidth <= innerWidth && el.clientHeight === innerHeight));
  assert(await cover.locator('a').evaluate((link) => link.getBoundingClientRect().bottom <= innerHeight));
  const names = await cover.locator('.casement').evaluate((el) =>
    el
      .getAnimations({ subtree: true })
      .map((animation) => animation.animationName)
      .sort()
      .join(','),
  );
  assert.equal(!!names, moving);
  return names;
}

try {
  const animations = new Set();
  for (const [i, room] of rooms.entries()) {
    // The interactive bundle has not arrived yet. The cover must already work.
    const url = room.id === studio.room ? '' : '?room=' + room.id;
    const p = await visit(url, {}, (p) => p.route('**/study/viewer.js', () => {}));
    animations.add(await checkCover(p, room.id));
    await p.setViewportSize({ width: 640, height: 320 });
    await checkCover(p, room.id);
    if (i === 0) {
      await p.locator('#opening a').click();
      await p.waitForSelector('.directory');
      assert.equal(await p.locator('#opening').count(), 0);
    }
    await p.close();
  }
  assert.equal(animations.size, rooms.length);
  console.log('Seven distinct animations, landscape, portrait and early 2D exit passed');

  const gate = Promise.withResolvers();
  const p = await visit('desk/index.html?preset=ink-pine', {}, async (p) => {
    await p.route('**/items/desk.bin', async (route) => {
      await gate.promise;
      await route.continue();
    });
    await p.addInitScript(() => {
      window.stages = [];
      document.addEventListener('folio:loading', ({ detail }) => {
        window.stages.push([detail.percent, !!document.querySelector('#scene[data-ready]')]);
      });
    });
  });
  await checkCover(p, 'ink');
  await p.waitForFunction(() => window.stages.some(([value]) => value > 18));
  assert.equal(await p.locator('body[data-ready]').count(), 0);
  assert(Number(await p.getAttribute('#opening [role=progressbar]', 'aria-valuenow')) < 100);
  gate.resolve();
  await ready(p, 'computer');
  await p.locator('#opening').waitFor({ state: 'detached' });
  const stages = await p.evaluate(() => window.stages);
  assert.deepEqual(stages.at(-1), [100, true]);
  assert(stages.every(([n], i) => !i || n > stages[i - 1][0]));
  assert(!(await p.locator('.page').evaluate((el) => el.inert)));
  await p.close();
  console.log('Blocked model, preset alias, first frame and progress passed');

  const quiet = await visit('', { reducedMotion: 'reduce' }, async (p) => {
    await p.route('**/study/viewer.js', () => {});
    await p.addInitScript(
      (configuredRoom) =>
        sessionStorage.setItem(
          'folio:' + location.origin + '/index.html',
          JSON.stringify({ configuredRoom, room: 'forest', night: true }),
        ),
      studio.room,
    );
  });
  await checkCover(quiet, 'forest', false);
  assert(await quiet.locator('body').evaluate((el) => el.classList.contains('night')));
  await quiet.close();

  for (const asset of ['viewer.js', 'items/desk.bin']) {
    const failed = await visit('', {}, (p) => p.route('**/study/' + asset, (route) => route.abort()));
    await failed.locator('#error').waitFor();
    assert.equal(await failed.locator('#opening').count(), 0);
    await failed.click('#readMode');
    await failed.waitForSelector('.directory');
    await failed.close();
  }
  const plain = await visit('', { javaScriptEnabled: false });
  await plain.waitForSelector('#readMode');
  assert(!(await plain.locator('#opening').isVisible()));
  await plain.close();
  assert.deepEqual(errors, []);
  console.log('Reduced motion, night mode, failed bundle or asset, and no-script access passed');
} finally {
  await browser.close();
  server.close();
}
