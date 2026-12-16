import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { buildSite } from '../tools/site/build.mjs';
import { unpackModel } from '../tools/transport/unpack.mjs';
import { gunzipSync } from 'node:zlib';
import { open as parseGlb } from '../tools/motion/glb.mjs';
import { ready } from './scene-checks.mjs';

const out = resolve('artifacts/12');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const mime = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  json: 'application/json',
};
const report = { browser: browser.version(), node: process.version, tests: [] };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const desktop = { viewport: { width: 1366, height: 900 } };

async function visit(profile, base, mobile) {
  const options = mobile ? phone : desktop;
  const key = profile.split('/').at(-1) + (mobile ? '-mobile' : '-desktop');
  const { target } = buildSite({ profile, base, studio: true, dist: resolve('.cache/release'), out: key });
  const source = JSON.parse(readFileSync(join(profile, 'site.json')));
  const index = JSON.parse(readFileSync(join(target, 'navigation.json')));
  assert.equal(index.basePath, base);
  const files = new Map();
  for (const f of readdirSync(target, { recursive: true, withFileTypes: true })) {
    if (!f.isFile()) continue;
    const path = join(f.parentPath, f.name);
    files.set(base + relative(target, path).replaceAll('\\', '/'), path);
  }
  const requests = [],
    errors = [];
  const server = createServer((req, res) => {
    let path = new URL(req.url, 'http://localhost').pathname;
    if (path.endsWith('/')) path += 'index.html';
    if (!files.has(path)) return res.writeHead(404).end();
    const buf = readFileSync(files.get(path));
    requests.push({ name: path.slice(base.length), bytes: buf.length });
    res
      .writeHead(200, {
        'Content-Type': mime[path.split('.').at(-1)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      .end(buf);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port,
    url = origin + base;
  const sum = () => requests.reduce((s, f) => s + f.bytes, 0);
  const open = async (js = true) => {
    const page = await browser.newPage({ ...options, javaScriptEnabled: js });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) errors.push(r.url());
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    return page;
  };
  const fits = async (p) =>
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.url());
  try {
    const reading = await open(false);
    await reading.goto(url + 'portfolio/index.html');
    assert.equal(await reading.locator('.entry').count(), index.navigation.length);
    await fits(reading);
    const directoryBytes = sum();
    const collection = source.navigation.find((row) => row.items?.some((item) => item.page));
    const item = collection.items.find((row) => row.page);
    const article = url + collection.id + '/' + item.id + '/index.html';
    await reading.goto(article);
    assert.ok((await reading.locator('article').innerText()).includes(item.title));
    await fits(reading);
    assert(
      !requests.some((f) => f.name.startsWith('study/') && f.name !== 'study/study.css'),
      '3D on a reading page',
    );
    await reading.close();
    requests.length = 0;
    const p = await open();
    await p.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.body?.dataset.ready) {
          window.firstRoom = Math.round(performance.now());
          observer.disconnect();
        }
      });
      observer.observe(document, { attributes: true, attributeFilter: ['data-ready'], subtree: true });
    });
    await p.goto(url);
    await ready(p);
    await fits(p);
    assert.equal(await p.getAttribute('body', 'data-room'), index.studio.room);
    const readyMs = await p.evaluate(() => window.firstRoom);
    assert(readyMs > 0);
    const sceneBytes = sum();
    const models = requests.filter((f) => f.name === 'study/model.bin');
    assert.equal(models.length, 1, 'only the selected assembly');
    const views = requests.filter((f) => /^study\/views\//.test(f.name)).map((f) => f.name);
    assert.deepEqual(
      views.sort(),
      index.studio.room === 'ink' ? ['study/views/ink-day.webp', 'study/views/ink-night.webp'] : [],
    );
    assert(
      !requests.some((f) => /^study\/(items|cards|offline)\//.test(f.name)),
      'no unused wardrobe or room thumbnails',
    );
    const packed = readFileSync(join(target, 'study/model.bin'));
    const { g } = parseGlb(await unpackModel(gunzipSync(packed)));
    const meshTriangles = g.meshes
      .flatMap((m) => m.primitives)
      .reduce((sum, prim) => sum + g.accessors[prim.indices ?? prim.attributes.POSITION].count / 3, 0);
    const frameMs = await p.evaluate(async () => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const start = await frame();
      let last = start;
      const intervals = [];
      for (let i = 0; i < 60; i++) {
        const t = await frame();
        intervals.push(t - last);
        last = t;
      }
      return intervals.sort((a, b) => a - b)[29];
    });
    // Count calls submitted in one animated WebGL frame, including shadow and post passes.
    const draws = await p.evaluate(async () => {
      const gl = document.querySelector('#scene').getContext('webgl2');
      const methods = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'];
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      let calls = 0;
      try {
        for (const name of methods) {
          const draw = gl[name].bind(gl);
          gl[name] = (...args) => {
            calls++;
            return draw(...args);
          };
        }
        for (let i = 0; i < 12 && !calls; i++) await frame();
        return calls;
      } finally {
        for (const name of methods) delete gl[name];
      }
    });
    assert(draws > 0);
    const decals = p.locator('#decals a');
    if (mobile) await p.tap('.primary[data-view=computer]');
    else await p.press('.primary[data-view=computer]', 'Enter');
    await ready(p, 'computer');
    assert.equal(await decals.count(), index.navigation.length);
    for (const [i, row] of index.navigation.entries()) {
      assert.equal(await decals.nth(i).evaluate((a) => a.href), new URL(row.href, origin).href);
    }
    const entry = p.locator('#decals [data-id="' + collection.id + '"]');
    if (mobile) {
      await entry.tap();
      assert.equal(await p.textContent('#preview-name'), collection.label);
      await entry.tap();
    } else await entry.press('Enter');
    await p.waitForURL(url + collection.id + '/index.html');
    await p.waitForSelector('article:visible');
    assert.equal(await p.locator('link[rel=icon]').evaluate((el) => el.href), url + 'static/mark.svg');
    await fits(p);
    if (profile === 'examples/river') {
      assert.equal(index.studio.top, 'lilac');
      assert.equal(index.studio.hair, 'tea');
      assert.equal(index.studio.pet, null);
      assert.equal(index.navigation.length, 3);
      for (const path of files.values())
        if (/\.(html|json)$/.test(path))
          assert.doesNotMatch(
            readFileSync(path, 'utf8'),
            /Mina Lin|Jules Lee|mina@example|jules@example|One Frame/,
          );
      assert.equal([...files.keys()].filter((k) => k.startsWith(base + 'media/')).length, 1);
      await p.locator('.gallery a').first().click();
      await p.waitForURL(article);
      await p.waitForSelector('article:visible');
      await fits(p);
      await p.goto(url + 'contact/index.html');
      assert.equal(await p.getAttribute('a[href^="mailto:"]', 'href'), 'mailto:' + source.profile.email);
      await p.goto(url);
      await ready(p);
      await p.screenshot({ path: join(out, key + '.png'), animations: 'disabled' });
    }
    await p.close();
    assert.deepEqual(errors, []);
    const metrics = {
      profile,
      base,
      viewport: options.viewport,
      directoryBytes,
      sceneBytes,
      modelBytes: models[0].bytes,
      readyMs,
      meshTriangles,
      materials: g.materials.length,
      draws,
      medianRafMs: +frameMs.toFixed(2),
    };
    report.tests.push(metrics);
    console.log('PASS', key, JSON.stringify(metrics));
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
try {
  for (const name of ['portfolio', 'examples/sound']) {
    await visit(name, '/', false);
    await visit(name, '/nested/studio/', true);
  }
  await visit('examples/river', '/river/', true);
  writeFileSync(join(out, 'browser.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
