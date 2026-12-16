import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { cpSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { buildSite } from '../tools/site/build.mjs';
import { ready, checkCoffee } from './scene-checks.mjs';

const dir = 'artifacts/09/';
mkdirSync(dir, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'cabin-orbit-'));
const browser = await chromium.launch({
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
});
const errors = [];
const full = pathToFileURL('dist/orbit/index.html').href;
const screenshot = async (p, name) => p.screenshot({ path: dir + name + '.png', fullPage: true });
const model = (p) => p.locator('#manifest').evaluate((n) => JSON.parse(n.textContent));

async function open(url, phone = false) {
  const p = await browser.newPage(
    phone
      ? {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        }
      : { viewport: { width: 1440, height: 900 } },
  );
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180));
  });
  p.on('request', (r) => {
    if (r.url().startsWith('http')) errors.push(r.url());
  });
  await p.goto(url);
  await ready(p);
  return p;
}
async function switchTo(p, room, view = 'room') {
  const before = await model(p);
  await p.click('#swapRoom');
  await p.click('#rooms [data-room-id="' + room + '"]');
  await p.waitForSelector('body[data-ready][data-room="' + room + '"]');
  await ready(p, view);
  assert.deepEqual(await model(p), before);
}
// Inspect the sky through the glass. A working light button alone would not
// catch a missing panorama, a black shader or an obstructed camera.
async function checkEarth(p) {
  async function readSky(name) {
    const frame = await p.locator('#scene').screenshot({ path: dir + 'earth-' + name + '.png' });
    return p.evaluate(
      async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 120;
        c.height = 90;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 120, 90);
        const sky = ctx.getImageData(10, 32, 100, 32).data;
        let ember = 0,
          ocean = 0;
        for (let i = 0; i < sky.length; i += 4) {
          const red = sky[i],
            green = sky[i + 1],
            blue = sky[i + 2];
          if (red > 175 && red > blue + 30 && green > 100) ember++;
          if (blue > red + 35 && blue > green + 14) ocean++;
        }
        return { ember, ocean };
      },
      'data:image/png;base64,' + frame.toString('base64'),
    );
  }
  const day = await readSky('day');
  await p.tap('#light');
  const night = await readSky('night');
  assert(day.ember > 48 && night.ember < day.ember * 0.25, 'Sunrise should fade at night');
  assert(day.ocean > 400 && night.ocean > 400, 'The ocean should stay visible through the window');
  await p.tap('#light');
}
async function exercise(p) {
  const canvas = await p.locator('canvas').boundingBox();
  await p.mouse.click(canvas.x + canvas.width * 0.5, canvas.y + canvas.height * 0.41);
  await ready(p, 'person');
  await p.waitForSelector('body[data-action=Greeting]');
  await p.mouse.move(0, 0);
  await p.waitForTimeout(630);
  const who = (await model(p)).studio.character;
  const room = await p.getAttribute('body', 'data-room');
  await screenshot(p, who + '-' + room + '-wave');
  await p.waitForSelector('body[data-action=Typing]');
  await p.click('#leave');
  await ready(p);
  await p.click('#motion');
  await checkCoffee(p);
  await screenshot(p, who + '-' + room + '-coffee');
  await p.click('#leave');
  await ready(p);
  await p.click('#motion');
  console.log('Greeting, typing and coffee', who, room);
}
async function stickers(p, count, touch) {
  const { navigation } = await model(p);
  assert.equal(navigation.length, count);
  const links = p.locator('#decals a');
  assert.equal(await links.count(), count);
  for (const [i, item] of navigation.entries()) {
    const link = links.nth(i);
    assert.equal(await link.textContent(), item.label);
    const target = await link.boundingBox();
    assert(target.width >= 44 && target.height >= 44, `${item.id} ${JSON.stringify(target)}`);
    assert(
      await link.evaluate((n) => {
        const b = n.getBoundingClientRect(),
          x = b.x + b.width / 2,
          y = b.y + b.height / 2;
        return [-14, 0, 14].every((dy) => n.contains(document.elementFromPoint(x, y + dy)));
      }),
      'Overlapping target ' + item.id,
    );
    if (touch) await link.tap();
    else await link.hover();
    assert.equal(await p.textContent('#preview-name'), item.label);
    assert.equal(await p.locator('.deskcopy .shortcuts .selected').getAttribute('data-id'), item.id);
  }
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
try {
  // Compare a seven-entry, pet-free variant with the full eight-entry profile.
  const profile = join(scratch, 'person');
  cpSync('.cache/orbit-profile', profile, { recursive: true });
  const config = join(profile, 'site.json');
  const male = JSON.parse(readFileSync(config));
  male.navigation.splice(-2, 1);
  delete male.navigation.find((n) => n.id === 'garden').stickerLabel;
  Object.assign(male.studio, { character: '01', pet: null, bag: null, paintings: [] });
  writeFileSync(config, JSON.stringify(male));
  const { target } = buildSite({ profile, studio: true, dist: join(scratch, 'dist') });
  const short = pathToFileURL(join(target, 'index.html')).href;
  for (const url of [full, short]) {
    const p = await open(url);
    const { studio, navigation } = await model(p);
    assert.equal(await p.locator('button[data-view=cat]').count(), Number(!!studio.pet));
    assert.equal(navigation.find((n) => n.id === 'garden').stickerLabel, url === full ? 'Garden' : undefined);
    assert.deepEqual(
      [studio.room, studio.top, studio.bottom, studio.shoes],
      ['orbital', 'hoodie', 'wide', 'canvas'],
    );
    await exercise(p);
    await switchTo(p, 'study');
    await exercise(p);
    await switchTo(p, 'orbital');
    await p.click('#motion');
    await p.mouse.move(0, 0);
    await screenshot(p, studio.character + '-lab');
    await p.click('.primary');
    await ready(p, 'computer');
    await stickers(p, navigation.length, false);
    await p.close();
  }
  const p = await open(full, true);
  await screenshot(p, 'phone-lab');
  for (const view of ['cat', 'earth', 'orrery']) {
    await p.focus('button[data-view=' + view + ']');
    await p.keyboard.press('Enter');
    await ready(p, view);
    if (view === 'earth') await checkEarth(p);
    await p.click('#leave');
    await ready(p);
  }
  await checkCoffee(p);
  await p.click('#leave');
  await ready(p);
  await p.tap('#light');
  await switchTo(p, 'study');
  assert.equal(await p.getAttribute('body', 'data-night'), 'true');
  await p.tap('#light');
  await p.tap('.primary');
  await ready(p, 'computer');
  await switchTo(p, 'orbital', 'computer');
  await stickers(p, 8, true);
  await screenshot(p, 'phone-computer');
  await p.setViewportSize({ width: 320, height: 568 });
  await p.waitForTimeout(500);
  await stickers(p, 8, true);
  const leaf = p.locator('#decals a[data-id=garden]');
  await leaf.tap();
  await leaf.tap();
  await p.waitForSelector('article');
  assert.match(await p.textContent('article'), /mint sprig/);
  await p.goBack();
  await ready(p, 'computer');
  await p.click('#readMode');
  await p.waitForSelector('.directory');
  assert.equal(await p.locator('.entry').count(), 8);
  await p.close();
  assert.deepEqual(errors, []);
  console.log('Seven/eight stickers, article return, 2D, room and night persistence, 390/320px touch passed');
} finally {
  await browser.close();
  rmSync(scratch, { recursive: true, force: true });
}
