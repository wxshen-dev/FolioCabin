import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { outfits } from '../tools/closet/catalog.mjs';
import { reader } from '../tools/motion/sample.mjs';
import { fitLaptopCup, laptopCup } from '../tools/study/desk-motion.js';
import { keyLayout } from '../tools/study/keyboard.js';

test('both hands follow the forearms throughout all six typing clips', () => {
  for (const { person } of outfits) {
    const rig = reader(`assets/wardrobe/${person}.glb`);
    const clip = rig.clips.find((c) => c.name === 'Typing');
    const point = (name) => new Vector3().setFromMatrixPosition(rig.transforms[rig.index.get(name)].mat);
    for (const i of clip.tracks[0].t.keys()) {
      rig.frame(clip.name, i);
      for (const side of ['L', 'R']) {
        // Measure inward angles in the plane of the keyboard, mirrored about its centre.
        const angle = (from, to) => {
          const d = point(to + side).sub(point(from + side));
          return (Math.atan2(side === 'L' ? -d.x : d.x, d.z) * 180) / Math.PI;
        };
        const arm = angle('Forearm', 'Wrist');
        let previous = angle('Thumb0', 'Thumb2');
        for (const digit of ['Index', 'Middle', 'Ring', 'Little']) {
          const turn = angle(digit + '0', digit + '2');
          assert.ok(
            turn > 0 && turn < previous && Math.abs(turn - arm) < 8,
            `${person} ${digit}${side} at ${i} (finger ${turn}°, forearm ${arm}°)`,
          );
          previous = turn;
        }
      }
    }
  }
});

test('the laptop fits all 17 authored presses on six separate keycaps', () => {
  const rig = reader();
  const contacts = rig.g.scenes[0].extras.contacts;
  const zs = contacts.keys.map((p) => p[2]);
  const keys = keyLayout((Math.max(...zs) + Math.min(...zs)) / 2);
  assert.equal(keys.length, 78);
  assert.equal(keys.filter((k) => k.driver).length, 6);
  assert.equal(
    keys
      .filter((k) => k.r === 2 && /^[A-Z]$/.test(k.label))
      .map((k) => k.label)
      .join(''),
    'QWERTYUIOP',
  );
  for (const [i, k] of keys.entries()) {
    for (const other of keys.slice(i + 1))
      assert.ok(
        Math.abs(k.x - other.x) >= (k.w + other.w) / 2 || Math.abs(k.z - other.z) >= (k.h + other.h) / 2,
        'overlapping keycaps',
      );
  }
  let count = 0;
  for (const tr of rig.clips.find((clip) => clip.name === 'Typing').tracks) {
    const name = rig.g.nodes[tr.node].name;
    if (!name.startsWith('Key')) continue;
    const digit = name.slice(3),
      cap = keys.find((k) => k.driver === digit);
    const hand = rig.mesh('Hand_' + digit.at(-1));
    const pad = Array.from({ length: hand.count }, (_, i) => i).filter(
      (i) => hand.dominant(i).replace(/[012]/, '') === digit,
    );
    for (let i = 0; i < tr.t.length; i++) {
      const travel = tr.v[3 * i + 1] * 1000;
      if (travel > -1.99) continue;
      rig.frame('Typing', i);
      const finger = new Vector3(0, Infinity, 0);
      for (const j of pad) {
        const p = hand.point(j);
        if (p.y < finger.y) finger.copy(p);
      }
      assert.ok(Math.abs(finger.x - cap.x) < cap.w / 2 && Math.abs(finger.z - cap.z) < cap.h / 2, name);
      assert.ok(Math.abs(finger.y - (contacts.keysTop + travel)) < 5);
      count++;
    }
  }
  assert.equal(count, 17);
});

test('laptop drink tracks keep the grip and clear the palm rest on pickup and return', () => {
  const rig = reader();
  const mug = new Group();
  mug.name = 'Mug';
  const animations = rig.clips.map((clip) => ({
    name: clip.name,
    tracks: clip.tracks.map(({ node, path, t, v }) => ({
      name:
        rig.g.nodes[node].name + '.' + ({ translation: 'position', rotation: 'quaternion' }[path] ?? path),
      times: t,
      values: v,
    })),
  }));
  fitLaptopCup({ scene: mug, animations });
  const contacts = rig.g.scenes[0].extras.contacts;
  for (const clip of animations) {
    const frames = clip.tracks[0].times.length;
    for (let i = 0; i < frames; i++) {
      const { p, r } = rig.frame(clip.name, i);
      const center = p.clone().multiplyScalar(1000);
      if (clip.name !== 'Drink' || i <= 57 || i >= 151) assert.ok(center.distanceTo(laptopCup.home) < 0.01);
      if (center.y - 57 < contacts.keysTop) assert.ok(center.x + 55 < -300, 'mug above deck at low height');
      if (clip.name === 'Drink' && i >= 57 && i <= 151) {
        const wrist = new Vector3()
          .setFromMatrixPosition(rig.transforms[rig.index.get('WristR')].mat)
          .multiplyScalar(1000);
        const grip = laptopCup.grip.clone().applyQuaternion(r).add(center);
        assert.ok(grip.distanceTo(wrist) < 0.1, 'grip drift at frame ' + i);
      }
    }
  }
});
