import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const out = 'artifacts/10/tea/',
  frames = '.cache/tea-frames/';
const blink = process.argv.includes('--blink');
const movie = process.argv.includes('--movie');
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const errors = [];
mkdirSync(out, { recursive: true });
mkdirSync(frames, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) {
      console.log(m.text().slice(-440));
      errors.push(m.text());
    }
  });
  await page.exposeFunction('saveShot', (name, url) =>
    writeFileSync(name, Buffer.from(url.split(',')[1], 'base64')),
  );
  await page.goto(pathToFileURL('dist/tea/index.html').href + '#person');
  await page.waitForSelector('body[data-ready][data-settled=person]', { timeout: 14000 });
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const pending = new Map();
    let now = performance.now(),
      handle = 10;
    window.requestAnimationFrame = (fn) => {
      pending.set(++handle, fn);
      return handle;
    };
    window.cancelAnimationFrame = (id) => pending.delete(id);
    const source = document.querySelector('#scene'),
      canvas = document.createElement('canvas');
    canvas.width = 1440;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    window.frame = async (path) => {
      now += 1000 / 30;
      const fns = Array.from(pending.values());
      pending.clear();
      for (const fn of fns) fn(now);
      if (path) {
        const width = Math.min(source.width, (source.height * 4) / 3),
          height = (width * 3) / 4;
        ctx.drawImage(
          source,
          (source.width - width) / 2,
          (source.height - height) / 2,
          width,
          height,
          0,
          0,
          1440,
          1080,
        );
        await window.saveShot(
          path,
          path.endsWith('.jpg') ? canvas.toDataURL('image/jpeg', 0.972) : canvas.toDataURL(),
        );
      }
      return document.body.dataset.action;
    };
  });
  await page.waitForTimeout(100);
  const click = (id) => page.evaluate((id) => document.querySelector(id).click(), id);
  const shots = new Map([
    [15, 'typing'],
    [71, 'look'],
    [94, 'wave'],
    [114, 'smile'],
    [162, 'return'],
    [186, 'again'],
    [209, 'night'],
    [276, 'night-wave'],
    [349, 'end'],
  ]);
  if (blink) for (let i = 108; i <= 124; i++) shots.set(i, 'blink-' + i);
  let last = '',
    t = 0;
  for (let i = 0; i < (movie ? 888 : blink ? 128 : 360); i++) {
    if (i === 44 || (!movie && i === 225)) await click('button[data-view=person]');
    if (i === (movie ? 447 : 195)) await click('#light');
    const output = movie
      ? frames + String(i).padStart(4, '0') + '.jpg'
      : shots.has(i)
        ? out + shots.get(i) + '.png'
        : null;
    const action = await page.evaluate((path) => window.frame(path), output);
    if (action !== last) {
      console.log(i, action);
      last = action;
      t++;
    }
    if (i === 94 || (!movie && i === 276)) assert.equal(action, 'Greeting');
    if (i === 186 || (!movie && i === 349)) assert.equal(action, 'Typing');
    if (movie && i === 748) assert.equal(action, 'Drink');
  }
  assert.equal(t, movie ? 7 : blink ? 2 : 5);
  assert.equal(last, blink ? 'Greeting' : 'Typing');
  if (!movie && !blink) {
    await click('#light');
    const check = await page.evaluate(async (folder) => {
      let sip = 0;
      for (let i = 0; i < 830; i++) {
        const action = await window.frame(sip === 107 ? folder + 'coffee.png' : null);
        if (action === 'Drink') sip++;
        else if (sip && action === 'Typing') return sip;
      }
      return 0;
    }, out);
    assert.ok(check > 200 && check < 218, 'drink duration ' + check);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
