import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { buildSite } from '../tools/site/build.mjs';

const root = mkdtempSync(join(tmpdir(), 'cabin-browser-')),
  out = 'artifacts/07/';
mkdirSync(out, { recursive: true });
const mime = {
  html: 'text/html; charset=utf-8',
  woff2: 'font/woff2',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
};
const published = new Map();
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = published.get(path.endsWith('/') ? path + 'index.html' : path);
  if (!file) return res.writeHead(404).end();
  res
    .writeHead(200, { 'content-type': mime[file.split('.').pop()] || 'application/octet-stream' })
    .end(readFileSync(file));
});
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
});
const errors = [];
let visits = 0;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const profile of ['portfolio', 'examples/sound']) {
    for (const base of ['/', '/nested/studio/']) {
      published.clear();
      const { target } = buildSite({ dist: root, profile, base });
      const items = readdirSync(target, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
      for (const f of items) {
        const file = join(f.parentPath, f.name);
        published.set(base + file.slice(target.length + 1).replaceAll('\\', '/'), file);
      }
      const url = origin + base;
      const index = await (await fetch(url + 'navigation.json')).json();
      assert.equal(index.basePath, base);
      for (const item of index.navigation) if (!item.external) assert.ok(published.has(item.href), item.href);
      const tiny = base !== '/';
      const ctx = await browser.newContext({
        javaScriptEnabled: !tiny,
        viewport: tiny ? { width: 320, height: 640 } : { width: 1366, height: 940 },
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(6000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      page.on('request', (r) => {
        if (!r.url().startsWith(url) || /\.glb\b/.test(r.url())) errors.push(r.url());
      });
      for (const path of published.keys()) {
        if (!path.endsWith('.html')) continue;
        await page.goto(origin + path);
        visits++;
        assert.equal(await page.locator('h1').count(), 1);
        const problems = await page.evaluate(async () => {
          await document.fonts.ready;
          const issues = [];
          if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
          for (const a of document.links) {
            if (!a.textContent.trim() && !a.getAttribute('aria-label')) issues.push('unnamed');
            if (a.hash && !document.getElementById(a.hash.slice(1))) issues.push(a.hash);
          }
          for (const im of document.images) {
            im.loading = 'eager';
            await im.decode();
            if (!im.naturalWidth) issues.push(im.src);
          }
          return issues;
        });
        assert.deepEqual(problems, [], path);
        const links = await page.locator('a').evaluateAll((els) => els.map((a) => a.href));
        for (const link of links)
          if (link.startsWith(origin)) assert.ok(published.has(new URL(link).pathname), path + ' → ' + link);
        if (tiny) assert.equal(await page.locator('button:visible').count(), 0);
      }
      await page.goto(url);
      await page.keyboard.press('Tab');
      assert.ok(await page.locator('.skip:focus').count());
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('main:focus').count());
      const main = profile === 'portfolio';
      const listing = page.locator('.journal a:not([href^="https:"])').first();
      if (await listing.count()) {
        const destination = await listing.getAttribute('href');
        await listing.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(new URL(destination, url).href);
        assert.ok(await page.locator('article h1').isVisible());
        await page.reload();
        assert.ok(await page.locator('.story .prose').isVisible());
        if (tiny && main) await page.screenshot({ path: out + 'article-no-js.png' });
        if (await page.locator('a[rel=next]').count()) {
          await page.locator('a[rel=next]').focus();
          await page.keyboard.press('Enter');
          await page.waitForSelector('a[rel=prev]');
          await page.locator('.back').click();
          await page.waitForSelector('.journal');
        }
      }
      if (!tiny) {
        await page.goto(url);
        await page.screenshot({ path: out + (main ? 'home' : 'alt') + '.png', fullPage: true });
        for (const [width, height] of [
          [768, 1024],
          [390, 844],
          [320, 568],
        ]) {
          await page.setViewportSize({ width, height });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (width === 390 && main) await page.screenshot({ path: out + 'mobile.png' });
        }
        if (main && (await page.locator('#selected .section-top a').count())) {
          await page.locator('#selected .section-top a').click();
          const filters = page.locator('.filters button');
          if ((await filters.count()) > 1) {
            await filters.nth(1).focus();
            await page.keyboard.press('Space');
            const key = await filters.nth(1).getAttribute('data-value');
            const visible = await page
              .locator('.gallery li:visible')
              .evaluateAll((els) => els.map((e) => e.dataset.category));
            assert.ok(visible.length && visible.every((c) => c === key));
            await filters.first().click();
            assert.equal(await page.locator('.gallery li[hidden]').count(), 0);
          }
        }
        if (await page.locator('.contact').count()) {
          await page.locator('.contact').click();
          await page.waitForSelector('a[href^="mailto:"]');
          // Stub the clipboard in this context to leave the user's clipboard intact.
          await page.evaluate(() => {
            navigator.clipboard.writeText = async (value) => (window.copied = value);
          });
          await page.locator('.copy').click();
          assert.equal(
            await page.evaluate(() => window.copied),
            await page.locator('.address a').textContent(),
          );
        }
      }
      await ctx.close();
      const local = await browser.newPage({ javaScriptEnabled: false });
      await local.goto(pathToFileURL(join(target, 'index.html')).href);
      if (await local.locator('.gallery a:not([href^="https:"])').count()) {
        await local.locator('.gallery a:not([href^="https:"])').first().click();
        assert.ok(await local.locator('article').count());
      }
      await local.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    'Verified',
    visits,
    'page loads, both profiles, local files, root, nested paths, keyboard, filters, copy, no JS, images and links.',
  );
} finally {
  await browser.close();
  server.close();
  if (existsSync(root)) rmSync(root, { recursive: true, force: true });
}
