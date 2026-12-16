// Exercise the same shared assets and renderer as the hosted try-on link.
// Pause via the public controls to compare both lights on exactly one pose.
import { roomServer } from './room-server.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { outfits, code, bags, assetIds, wardrobeChoice } from '../tools/closet/catalog.mjs';
import { ready } from './scene-checks.mjs';

import { roomLooks } from '../tools/study/rooms/catalog.mjs';
const stage11 = process.argv.includes('--presets');
const folder = stage11 ? 'artifacts/11/actions/' : 'artifacts/10/rooms/';
mkdirSync(folder, { recursive: true });
const { browser, server, url } = await roomServer('review-rooms');
const rooms = stage11 ? Object.keys(roomLooks) : ['study', 'orbital'];
const results = [];
async function review(look, room) {
  const id = look.person;
  const base = folder + id + '-' + room + '-';
  const page = await browser.newPage({ viewport: { width: 1120, height: 820 } });
  const errors = [],
    bins = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID_')) errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.url().endsWith('.bin') && r.ok()) bins.push(r.url().split('/').at(-1));
  });
  const bag = stage11 ? roomLooks[room].bag : bags.items[Number(id) - 1].id;
  const choice = code(look) + '~' + (look.hair || '') + (bag ? '~' + bag : '');
  await page.goto(url + '?' + (stage11 ? 'preset=' + room : 'room=' + room + '&look=' + choice));
  await ready(page);
  assert.equal(await page.getAttribute('body', 'data-room'), stage11 ? roomLooks[room].room : room);
  assert.deepEqual(
    bins.sort(),
    assetIds(look, true)
      .map((x) => x + '.bin')
      .sort(),
  );
  const canvas = page.locator('#scene');
  const stage = await canvas.boundingBox();
  await page.mouse.click(stage.x + 0.5 * stage.width, stage.y + 0.42 * stage.height);
  await page.mouse.move(0, 0);
  await ready(page, 'person');
  const action = () => page.getAttribute('body', 'data-action');
  const wait = async (name) => page.waitForSelector('body[data-action="' + name + '"]', { timeout: 60000 });
  const click = async (id) => page.locator('#' + id).evaluate((b) => b.click());
  const pair = async (name, delay) => {
    await wait(name);
    // The viewer caps long frames. Advance the sampling clock by the
    // same bounded steps so a busy GPU still reaches the sip before pausing.
    await page.evaluate(
      (ms) =>
        new Promise((resolve) => {
          let previous;
          function sample(now) {
            if (previous === undefined) previous = now;
            const step = now - previous;
            if (step >= 30) {
              ms -= Math.min(72, step);
              previous = now;
            }
            if (ms <= 0) {
              document.querySelector('#motion').click();
              resolve();
            } else requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        }),
      delay,
    );
    assert.equal(await action(), name);
    const shot = async () => {
      const light = (await page.getAttribute('body', 'data-night')) === 'true' ? 'night' : 'day';
      const path = base + name + '-' + light + '.png';
      return canvas.screenshot({ path });
    };
    const one = await shot();
    await click('light');
    await page.waitForTimeout(650);
    const two = await shot();
    assert(!one.equals(two), id + ' ' + room + ' did not change light in ' + name);
    assert.equal(await action(), name);
    await click('motion');
  };
  await pair('Greeting', 690);
  await pair('Typing', 610);
  await pair('Drink', 3520);
  await wait('Typing');
  assert.deepEqual(errors, []);
  results.push({
    id,
    room,
    choice,
    actions: ['Greeting', 'Typing', 'Drink', 'Typing'],
    lights: ['day', 'night'],
  });
  console.log('PASS', room, id, choice);
  await page.close();
}
try {
  const people = outfits.filter(
    (l) => stage11 || process.argv.length === 2 || process.argv.slice(2).includes(l.person),
  );
  assert(people.length);
  const queue = stage11
    ? rooms.map((room) => [wardrobeChoice(roomLooks[room]), room])
    : people.flatMap((look) => rooms.map((room) => [look, room]));
  async function worker() {
    while (queue.length) await review(...queue.shift());
  }
  await Promise.all(Array.from({ length: Number(process.env.ROOM_WORKERS || 2) }, worker));
  assert.equal(results.length, stage11 ? rooms.length : people.length * 2);
  if (people.length === 6) writeFileSync(folder + 'results.json', JSON.stringify(results, null, 2) + '\n');
} finally {
  await browser.close();
  server.close();
}
