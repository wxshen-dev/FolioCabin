import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { assemble, read } from '../tools/closet/assemble.mjs';
import {
  looks,
  ids,
  code,
  slots,
  hairstyles,
  bags,
  outfits,
  naturalHair,
  fitCases,
} from '../tools/closet/catalog.mjs';

const files = Object.fromEntries(ids.map((id) => [id, read(readFileSync('assets/wardrobe/' + id + '.glb'))]));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const out = 'artifacts/10/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const url = pathToFileURL('dist/closet.html').href;
  const errors = [],
    external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  await page.goto(url);
  const ready = () => page.waitForSelector('body[data-loaded=true]', { timeout: 20000 });
  await ready();
  const stage = page.locator('canvas');
  const wait = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
  const snap = async (name) => {
    await wait();
    await page.screenshot({ path: out + name + '.png' });
  };
  const click = (id) => page.locator('#' + id).click();
  const act = (name) => page.locator('[data-act="' + name + '"]').click();
  const item = async (id) => {
    const button = page.locator('[data-item="' + id + '"]');
    const tab = await button.evaluate((b) => b.closest('section').dataset.slot);
    if (!(await button.isVisible())) await page.locator('[data-tab="' + tab + '"]').click();
    await button.click();
    await ready();
  };
  const seek = (t) =>
    page.locator('#timeline').evaluate((slider, t) => {
      slider.value = t;
      slider.dispatchEvent(new Event('input'));
    }, t);
  async function check(look) {
    await ready();
    assert.equal(page.url(), url + '#' + code(look));
    const active = await page
      .locator('[data-item][aria-pressed="true"]')
      .evaluateAll((items) => items.map((b) => b.dataset.item));
    assert.deepEqual(active, [
      look.person,
      naturalHair(look.person),
      look.top,
      look.bottom,
      look.shoes,
      'satchel',
    ]);
  }
  async function compareExport(look, desk) {
    const pending = page.waitForEvent('download');
    await click('save');
    const file = await pending;
    assert.equal(file.suggestedFilename(), 'FolioCabin-' + code(look) + (desk ? '-desk' : '') + '.glb');
    assert.equal(sha(readFileSync(await file.path())), sha(assemble(files, look, desk)));
    await file.delete();
  }
  await check(outfits[1]);
  await snap('closet');
  const shots = [];
  async function wear(look) {
    for (const id of Object.values(look)) {
      if ((await page.locator('[data-item="' + id + '"]').getAttribute('aria-pressed')) !== 'true')
        await item(id);
    }
  }
  for (const look of fitCases) {
    await wear(look);
    await check(look);
    await wait();
    const shot = await stage.screenshot();
    assert.ok(shot.length > 25000);
    shots.push(shot);
  }
  assert.equal(new Set(shots.map(sha)).size, fitCases.length);
  await board(shots);
  await wear(looks[0]);
  await click('next');
  await check(looks[1]);
  await click('prev');
  await check(looks[0]);
  await item('bob');
  await click('closeup');
  await snap('hair-swap');
  const custom = page.url();
  await page.reload();
  await ready();
  assert.equal(page.url(), custom);
  for (const { id } of hairstyles.items) await item(id);
  await item('wave');
  for (const { id } of [...bags.items, bags.items[0]]) await item(id);
  await snap('bags');
  await page.locator('[data-tab="person"]').click();
  await ready();
  await click('compare');
  await snap('pair');
  await item('03');
  const copper = looks.find((l) => l.person === '03');
  await check(copper);
  await compareExport(copper, false);
  await act('Seated');
  const frames = new Set();
  for (const name of ['Idle', 'Typing', 'Drink']) {
    await act(name);
    await page.waitForFunction(() => Number(document.querySelector('#timeline').value) > 0);
    await click('play');
    await page.locator('#speed').selectOption('.5');
    await seek(name === 'Drink' ? 3.6 : 1.4);
    assert.equal(await page.locator('#play').getAttribute('aria-label'), 'Play');
    await wait();
    frames.add(sha(await stage.screenshot()));
  }
  assert.equal(frames.size, 3);
  for (const id of ['cable', 'wide', 'canvas']) await item(id);
  assert.equal(await page.locator('#timeline').inputValue(), '3.6');
  await page.locator('#toast').waitFor({ state: 'hidden' });
  await snap('coffee');
  await click('compare');
  const orbit = { person: '03', top: 'cable', bottom: 'wide', shoes: 'canvas' };
  await check(orbit);
  await compareExport(orbit, true);
  await act('Typing');
  await seek(1.82);
  for (const look of outfits) {
    await wear(look);
    await check(look);
    await wait();
    assert.equal(await page.locator('#timeline').inputValue(), '1.82');
  }
  await snap('typing');
  await act('Stand');
  await click('rotate');
  await click('zoomIn');
  await click('reset');
  assert.equal(await page.locator('#rotate').getAttribute('aria-pressed'), 'false');
  await click('shuffle');
  await ready();
  assert.notEqual(page.url(), url + '#' + code(looks.at(-1)));
  const chosen = page.url();
  await page.reload();
  await ready();
  assert.equal(page.url(), chosen);
  await item('03');
  await item('cable');
  await item('denim');
  await item('loafers');
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await wait();
    if (width < 500) await page.locator('[data-tab="shoes"]').click();
    await item('trainers');
    await item('loafers');
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
      'layout ' + width,
    );
    if (width === 1280)
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector('aside').scrollHeight <= document.querySelector('aside').clientHeight + 1,
        ),
      );
    if (width === 390) await snap('mobile');
    await click('compare');
    await ready();
    await act('Drink');
    await seek(3.6);
    assert.ok(
      await page.evaluate(() =>
        [
          document.querySelector('canvas'),
          document.querySelector('#play'),
          document.querySelector('#save'),
          document.querySelector('#timeline'),
        ].every((e) => {
          const b = e.getBoundingClientRect();
          return (
            b.width > 10 &&
            b.height > 0 &&
            b.x >= 0 &&
            b.right <= innerWidth + 1 &&
            b.y >= 0 &&
            b.bottom <= innerHeight + 1
          );
        }),
      ),
      'playback controls ' + width,
    );
    await act('Stand');
    await click('compare');
  }
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log(
    '100 standing, 6 typing outfits, 8 hair options and ' + bags.items.length + ' bags, both GLB exports, compare, playback, controls, URL, 4 viewports, no network requests or errors',
  );
} finally {
  await browser.close();
}

async function board(shots) {
  const page = await browser.newPage({ viewport: { width: 1890, height: 2150 } });
  const html = shots
    .map(
      (shot, i) =>
        '<figure><img src="data:image/png;base64,' +
        shot.toString('base64') +
        '"><figcaption>LOOK ' +
        String(looks.findIndex((l) => code(l) === code(fitCases[i])) + 1).padStart(4, '0') +
        '</figcaption></figure>',
    )
    .join('');
  await page.setContent(
    '<!doctype html><style>*{box-sizing:border-box}body{margin:0;padding:22px 30px 30px;color:#214c44;background:#fffcf6;font:15px "Segoe UI","Segoe UI",sans-serif}header{display:flex;align-items:center;justify-content:space-between;height:55px;margin:0 1px 15px}em{font:italic 33px Georgia;margin-right:26px}b{font-size:20px}section{display:grid;grid-template-columns:repeat(8,1fr);gap:18px 8px}figure{margin:0;min-width:0}img{display:block;width:100%;height:460px;object-fit:cover;border-radius:12px}figcaption{margin-top:6px;text-align:center;font:bold 14px monospace;letter-spacing:2px;color:#934d2f}</style><header><div><em>FolioCabin</em><b>Shared wardrobe</b></div><span>01 – 06 Outfit motion review</span></header><section>' +
      html +
      '</section>',
  );
  await page.screenshot({ path: out + 'all-' + fitCases.length + '.png', fullPage: true });
  await page.close();
}
