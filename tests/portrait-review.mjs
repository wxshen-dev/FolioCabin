// Exercise the same shared assets and renderer as the hosted try-on link.
// Advance the real room clock at 30 Hz for reproducible expressions and actions.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { buildSite } from '../tools/site/build.mjs';
import { roomLooks } from '../tools/study/rooms/catalog.mjs';
import { outfits, code, wardrobeChoice } from '../tools/closet/catalog.mjs';

const jianghu = process.argv.includes('--jianghu');
const folder = jianghu ? 'artifacts/11/jianghu/' : 'artifacts/10.5/';
mkdirSync(folder, { recursive: true });
const dist = resolve('.cache/review-105');
buildSite({
  profile: 'portfolio',
  out: 'portfolio',
  dist,
  base: '/portfolio/',
  studio: true,
  items: '/items/',
});
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  json: 'application/json',
};
const parts = new Map();
const server = createServer((req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname;
  if (path.endsWith('/')) path += 'index.html';
  try {
    const key = path.match(/^\/items\/([0-9a-z]+)\.bin$/)?.[1];
    if (key) {
      if (!parts.has(key))
        parts.set(key, gzipSync(readFileSync('assets/wardrobe/' + key + '.glb'), { level: 1 }));
      return res.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(parts.get(key));
    }
    if (!/^\/portfolio\/[a-zA-Z0-9_.\/-]+$/.test(path) || path.includes('..')) throw Error();
    res
      .writeHead(200, { 'Content-Type': types[path.split('.').at(-1)] || 'application/octet-stream' })
      .end(readFileSync(join(dist, path)));
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
async function portrait(look, extraShot = '') {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: jianghu ? 1.2 : 2 });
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
  await page.goto(
    'http://127.0.0.1:' +
      server.address().port +
      (jianghu
        ? '/portfolio/?view=outfit&preset=' + (look.person === '06' ? 'ink-crane' : 'ink-pine')
        : '/portfolio/?room=study&look=' + code(look) + (look.hair ? '~' + look.hair : '')) +
      '#person',
  );
  await page.waitForSelector('body[data-ready][data-settled=person]', { timeout: 35000 });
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
        // WebGL clears to transparent outside the walls. Composite against
        // the page's warm paper before JPEG encoding each independent frame.
        if (path.endsWith('.jpg')) {
          ctx.fillStyle = '#f5f1e8';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else ctx.clearRect(0, 0, canvas.width, canvas.height);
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

  const movie = process.argv.includes('--movie');
  const dir = folder + look.person + '/';
  const frames = (jianghu ? '.cache/jianghu-roll/' : '.cache/portrait-roll/') + look.person + '/';
  mkdirSync(dir, { recursive: true });
  mkdirSync(frames, { recursive: true });
  // The silver bob uses the original greeting's second blink. The other
  // five sitters close their fitted lids earlier, during the second wave.
  const blink = look.person === '06' ? 131 : 115;
  const moments = new Map([
    [16, 'typing'],
    [74, 'eyes'],
    [94, 'wave'],
    [blink - (look.person === '06' ? 2 : 4), 'closing'],
    [blink, 'smile'],
    [blink + 2, 'reopen'],
    [blink + 7, 'look'],
    [163, 'return'],
  ]);
  if (extraShot) {
    moments.clear();
    moments.set(94, extraShot);
  }
  for (let i = 0; i < (extraShot ? 95 : 166); i++) {
    if (i === 44) await click('button[data-view=person]');
    const name = moments.get(i);
    const path = movie ? frames + String(i).padStart(4, '0') + '.jpg' : name ? dir + name + '.png' : null;
    const action = await page.evaluate((p) => window.frame(p), path);
    if (i === 94) assert.equal(action, 'Greeting');
    if (i === 163 || i === 16) assert.equal(action, 'Typing');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Checked', look.person, extraShot || 'default');
}
try {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const ids = process.argv.slice(2).filter((x) => /^0[1-6]$/.test(x));
  const queue = (
    jianghu ? ['ink-crane', 'ink-pine'].map((k) => wardrobeChoice(roomLooks[k])) : outfits
  ).filter((l) => !ids.length || ids.includes(l.person));
  async function worker() {
    while (queue.length) await portrait(queue.shift());
  }
  const braid = queue.find((l) => l.person === '03');
  const bob = queue.find((l) => l.person === '06');
  await Promise.all([worker(), worker()]);
  // Keep the wardrobe preset for the film and the blink review. The
  // standing reference wears 01's navy outfit, so also shoot it once.
  if (!jianghu && !process.argv.includes('--movie')) {
    if (braid) await portrait({ ...outfits[0], person: braid.person }, 'hoodie');
    if (bob) await Promise.all(['silver', 'tea'].map((hair) => portrait({ ...bob, hair }, hair)));
  }
} finally {
  await browser.close();
  server.close();
}
