import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { join, relative } from 'node:path';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { rooms } from '../tools/study/rooms/catalog.mjs';
import { ready } from './scene-checks.mjs';
const root = 'dist/rooms',
  out = 'artifacts/12/themes/';
mkdirSync(out, { recursive: true });
const paths = new Map();
for (const entry of readdirSync(root, { withFileTypes: true, recursive: true })) {
  if (entry.isFile()) {
    const p = join(entry.parentPath, entry.name);
    paths.set('/' + relative(root, p).replaceAll('\\', '/'), p);
  }
}
const types = {
  js: 'text/javascript',
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  json: 'application/json',
};
const server = createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const path = paths.get(pathname === '/' ? '/index.html' : pathname);
  if (!path) return res.writeHead(404).end();
  res
    .writeHead(200, { 'Content-Type': types[path.split('.').at(-1)] || 'application/octet-stream' })
    .end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const colors = new Set();
try {
  for (const { id } of rooms) {
    const p = await browser.newPage({ viewport: { width: 1420, height: 920 }, reducedMotion: 'reduce' });
    const bad = [],
      bins = [];
    p.on('pageerror', (e) => bad.push(e.message));
    p.on('response', (r) => {
      if (!r.ok()) bad.push(r.url());
      if (r.url().endsWith('.bin')) bins.push(r.url());
    });
    await p.goto(url + '?preset=' + id);
    await ready(p);
    const shot = async (suffix = '') => {
      await p.waitForTimeout(280);
      assert.equal(await p.getAttribute('html', 'data-theme'), id);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.screenshot({ path: out + id + suffix + '.png', animations: 'disabled' });
    };
    const paper = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const light = await paper();
    colors.add(light);
    await shot();
    assert.equal(bins.filter((b) => b.includes('shared-')).length, 1);
    await p.click('#light');
    await p.waitForSelector('body[data-night=true]');
    await shot('-night');
    assert.notEqual(await paper(), light);
    await p.click('#readMode');
    await p.waitForSelector('.directory');
    await shot('-directory');
    const num = bins.length;
    await p.reload();
    await p.waitForSelector('.directory');
    assert.equal(await p.getAttribute('html', 'data-theme'), id);
    await p.click('.entry[data-id="about"]');
    await p.waitForSelector('article');
    await p.reload();
    await p.waitForSelector('article');
    assert.equal(await p.getAttribute('html', 'data-theme'), id);
    assert.equal(bins.length, num);
    await p.goto(url + '?room=' + id);
    await ready(p);
    await p.click('#light');
    await p.waitForSelector('body[data-night=false]');
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('-mobile');
    assert.deepEqual(bad, []);
    console.log('PASS', id, light, num);
    await p.close();
  }
  assert.equal(colors.size, rooms.length);
} finally {
  await browser.close();
  server.close();
}
