import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { roomServer } from './room-server.mjs';
import { ready, checkCoffee } from './scene-checks.mjs';
import { rooms, roomLooks } from '../tools/study/rooms/catalog.mjs';
const folder = 'artifacts/11/';
mkdirSync(folder, { recursive: true });
const { browser, server, url } = await roomServer('preview-rooms');
const errors = [];
async function open(mobile = false) {
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1350, height: 870 }, deviceScaleFactor: 1.5 },
  );
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) errors.push(m.text().slice(0, 180));
  });
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url());
  });
  return page;
}
async function switchTo(page, id, preset = false) {
  await page.click('#swapRoom');
  await page.waitForFunction(
    () =>
      document.querySelectorAll('#rooms img').length === 7 &&
      [...document.querySelectorAll('#rooms img')].every((i) => i.naturalWidth > 0),
  );
  if (preset) await page.click('[data-change="preset"]');
  await page.click('[data-room-id="' + id + '"]');
  await page.waitForSelector('body[data-room="' + (preset ? roomLooks[id].room : id) + '"][data-ready]');
  await ready(page);
}
async function mobile() {
  const page = await open(true);
  let bins = [];
  page.on('response', (r) => {
    if (r.url().endsWith('.bin')) bins.push(r.url().split('/').at(-1));
  });
  const look = '06-stripe-wide-canvas~tea~mini';
  await page.goto(url + '?room=orbital&look=' + look);
  await ready(page);
  const original = bins.sort();
  assert(original.includes('fringe.bin'));
  await page.click('#swapRoom');
  await page.waitForFunction(
    () => [...document.querySelectorAll('#rooms img')].filter((i) => i.naturalWidth > 0).length === 7,
  );
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    assert(
      await page.evaluate(() => {
        const d = document.querySelector('#rooms');
        return (
          d.scrollWidth <= d.clientWidth + 1 &&
          d.getBoundingClientRect().right <= innerWidth + 1 &&
          document.documentElement.scrollWidth <= innerWidth + 1
        );
      }),
    );
  }
  await page.screenshot({ path: folder + 'picker-phone.png' });
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  bins = [];
  await switchTo(page, 'forest');
  assert.equal(new URL(page.url()).searchParams.get('look'), look);
  assert.equal(await page.getAttribute('body', 'data-bag'), 'mini');
  assert.deepEqual(bins.sort(), original);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: folder + 'custom-phone.png' });
  await switchTo(page, 'garden', true);
  assert.equal(await page.getAttribute('body', 'data-bag'), 'kinchaku');
  assert(!new URL(page.url()).searchParams.has('look'));
  assert.equal(new URL(page.url()).searchParams.get('preset'), 'garden');
  assert.match(await page.locator('[data-view=cat]').textContent(), /Shiba/);
  await switchTo(page, 'loft');
  assert.equal(await page.getAttribute('body', 'data-bag'), 'camera');
  assert.match(await page.locator('[data-view=cat]').textContent(), /Shiba/);
  await page.reload();
  await ready(page);
  assert.match(await page.locator('[data-view=cat]').textContent(), /Shiba/);
  bins = [];
  await switchTo(page, 'ink-bamboo', true);
  assert.equal(new URL(page.url()).searchParams.get('preset'), 'ink-bamboo');
  assert(bins.includes('bamboo.bin') && bins.includes('05.bin'));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: folder + 'ink-bamboo-phone.png' });
  await switchTo(page, 'ink', true);
  assert.equal(new URL(page.url()).searchParams.get('preset'), 'ink');
  assert.match(await page.locator('[data-view=vista]').textContent(), /Moon window/);
  await page.waitForTimeout(1080);
  await page.screenshot({ path: folder + 'ink-phone.png' });
  // Tap the visible circle on the canvas, not the keyboard shortcut list.
  const rect = await page.locator('#scene').boundingBox();
  await page.touchscreen.tap(rect.x + rect.width * 0.657, rect.y + rect.height * 0.194);
  await ready(page, 'vista');
  await page.screenshot({ path: folder + 'ink-phone-vista.png' });
  await page.close();
  console.log('PASS 320/390px, 06 + tea, keep outfit, full preset, pet, reload and moon window');
}
async function review({ id, detail, pet }, preset = id) {
  const page = await open();
  await page.goto(url + '?preset=' + preset);
  await ready(page);
  assert.equal(await page.getAttribute('body', 'data-room'), id);
  const snap = (name) => page.locator('#scene').screenshot({ path: folder + preset + '-' + name + '.png' });
  const day = await snap('day');
  if (id === 'forest') {
    await page.click('#swapRoom');
    await page.click('[data-change=preset]');
    await page.waitForFunction(() =>
      [...document.querySelectorAll('#rooms img')].every((i) => i.naturalWidth > 0),
    );
    await page.waitForTimeout(385);
    await page.locator('#rooms').screenshot({ path: folder + 'picker.png' });
    await page.click('.closeRooms');
  }
  await page.click('#light');
  await page.waitForTimeout(1300);
  assert(!(await snap('night')).equals(day));
  await page.click('#light');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('[data-view=cat]').count(), pet ? 1 : 0);
  for (const view of [...(detail ? ['vista', 'feature'] : []), ...(pet ? ['cat'] : [])]) {
    await page.locator('[data-view="' + view + '"]').evaluate((b) => b.click());
    await ready(page, view);
    await snap(view);
  }
  await checkCoffee(page);
  assert.deepEqual(errors, []);
  console.log('PASS', id, 'day, night, coffee', detail ? 'window and detail' : '', pet || '');
  await page.close();
}
try {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('mobile')) await mobile();
  for (const r of rooms) if (!args.length || args.includes(r.id)) await review(r);
  for (const preset of ['ink-bamboo', 'ink-pine', 'ink-crane'])
    if (!args.length || args.includes(preset))
      await review(
        rooms.find((r) => r.id === 'ink'),
        preset,
      );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
