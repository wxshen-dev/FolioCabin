import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
const types = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2',
  json: 'application/json',
};
const server = createServer((req, res) => {
  let p = new URL(req.url, 'http://localhost/').pathname;
  if (p.endsWith('/')) p += 'index.html';
  if (!/^\/tea\/[\w.\/-]+$/.test(p) || p.includes('..')) return res.writeHead(404).end();
  try {
    const bytes = readFileSync('dist/tea-mobile/' + p.slice(5));
    res
      .writeHead(200, { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream' })
      .end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const errors = [];
try {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/tea/?hello=1#person';
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await p.goto(url);
  const wait = (action) =>
    p.waitForSelector('body[data-ready][data-room=study][data-settled=person][data-action=' + action + ']', {
      timeout: 25000,
    });
  await wait('Greeting');
  await p.waitForTimeout(1610);
  await p.screenshot({ path: 'artifacts/10/tea/phone.png' });
  await wait('Typing');
  const stage = await p.locator('#scene').boundingBox();
  await p.touchscreen.tap(stage.x + 0.54 * stage.width, stage.y + 0.33 * stage.height);
  await wait('Greeting');
  await wait('Typing');
  await p.tap('#light');
  await p.waitForSelector('body[data-night=true]');
  await p.tap('#leave');
  await p.waitForSelector('body[data-settled=room]');
  await p.screenshot({ path: 'artifacts/10/tea/room-phone.png' });
  assert.deepEqual(errors, []);
  console.log('390x844: automatic greeting, typing, tap to greet, typing, night and full room passed');
} finally {
  await browser.close();
  server.close();
}
