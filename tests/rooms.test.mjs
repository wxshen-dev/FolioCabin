import test from 'node:test';
import assert from 'node:assert/strict';
import { reader } from '../tools/motion/sample.mjs';
import { rooms, roomLooks, resolveStudio, deskPlan } from '../tools/study/rooms/catalog.mjs';
import { applySelection } from '../tools/study/rooms/switcher.js';
import { slots, bags } from '../tools/closet/catalog.mjs';

test('the ten starter looks cover the wardrobe and allow explicit overrides including no bag or pet', () => {
  assert.equal(rooms.length, 7);
  for (const slot of [...slots, bags]) {
    const key = slot.key === 'person' ? 'character' : slot.key;
    assert.deepEqual(
      new Set(
        Object.values(roomLooks)
          .map((s) => s[key])
          .filter(Boolean),
      ),
      new Set(slot.items.map((i) => i.id)),
    );
  }
  assert.deepEqual(resolveStudio({ preset: 'ink' }), {
    room: 'ink',
    character: '06',
    hair: 'tea',
    top: 'plum',
    bottom: 'pearl',
    shoes: 'petal',
    bag: null,
    pet: 'cat',
  });
  assert.deepEqual(resolveStudio({ preset: 'ink-bamboo' }), {
    room: 'ink',
    character: '05',
    top: 'bamboo',
    bottom: 'slate',
    shoes: 'linen',
    bag: null,
    pet: 'cat',
  });
  assert.throws(() => resolveStudio({ preset: 'constructor' }), /studio.preset/);
  const patch = {
    room: 'loft',
    character: '06',
    hair: 'tea',
    top: 'worker',
    shoes: 'canvas',
    bag: null,
    pet: null,
  };
  assert.deepEqual(resolveStudio({ preset: 'forest', ...patch }), { ...roomLooks.forest, ...patch });
  assert.equal(resolveStudio({ preset: 'forest' }).pet, 'retriever');
  assert.throws(() => resolveStudio({ preset: 'basement' }), /studio.preset/);
});
test('room switching preserves the selected actor, wardrobe and pet across all 70 preset and room pairs', () => {
  for (const id of Object.keys(roomLooks))
    for (const { id: room } of rooms) {
      const current = { ...roomLooks.study, hair: 'silver' };
      const url = new URL('https://test.invalid/?preset=' + id + '&room=' + room);
      const saved = applySelection(current, url, {}, true);
      assert.deepEqual(current, { ...roomLooks[id], room, hair: roomLooks[id].hair });
      const restored = { ...roomLooks.study };
      applySelection(
        restored,
        new URL('https://test.invalid/'),
        { ...saved, room, configuredRoom: 'study' },
        true,
      );
      assert.deepEqual(restored, current);
    }
});
test('explicit try-on wins over a preset, portable pages keep the assembled character', () => {
  const url = new URL('https://test.invalid/?preset=loft&look=06-stripe-wide-canvas~tea~mini&room=garden');
  const current = { ...roomLooks.study };
  applySelection(current, url, {}, true);
  assert.deepEqual(current, { ...roomLooks.orbital, room: 'garden', hair: 'tea', pet: null });
  const fixed = { ...roomLooks.nordic };
  applySelection(fixed, url, {}, false);
  assert.deepEqual(fixed, { ...roomLooks.nordic, room: 'garden' });
});
test('each tabletop meets the verified rig plane and leaves knee clearance', () => {
  const contacts = reader().g.scenes[0].extras.contacts;
  const heights = new Set();
  for (const { id } of rooms.filter((r) => r.height)) {
    const { work, pad, top, under } = deskPlan(id, contacts);
    heights.add(top);
    assert.equal(work, top + pad);
    assert(under - contacts.seat / 1000 >= 0.17);
    assert(Math.abs((top + pad) * 1000 + 23 - contacts.keysTop) < 0.001);
    assert(Math.abs((top + pad) * 1000 + 57 - contacts.cupHome[1]) < 0.001);
    assert.throws(() => deskPlan(id, { ...contacts, seat: 411 }), /reach/);
  }
  assert.equal(heights.size, 5);
});
