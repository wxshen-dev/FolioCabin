import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Vector3, Quaternion } from 'three';
import validator from 'gltf-validator';
import { reader } from '../tools/motion/sample.mjs';

const dir = 'assets/characters/01/motion/';
const record = JSON.parse(readFileSync(dir + 'model.json'));
const r = reader(),
  { g, names } = r;
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const range = (n) => Array.from({ length: n }, (_, i) => i);
const mm = (n) => Math.round(n * 100) / 100;
const digits = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];

test('the animated GLB matches the accepted portrait and uses an embedded normalized skin', async () => {
  const file = dir + 'workbench.glb';
  assert.equal(hash(file), record.sha256);
  assert.equal(hash('assets/characters/01/character.glb'), record.source);
  const { issues } = await validator.validateBytes(readFileSync(file));
  assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok([...g.images, ...g.buffers].every((asset) => !asset.uri));
  assert.equal(names.length, 55);
  for (const s of ['L', 'R'])
    for (const d of digits) for (const j of [0, 1, 2]) assert.ok(names.includes(d + j + s));
  const bound = g.nodes.filter((n) => n.skin === 0);
  assert.equal(bound.length, 36);
  for (const n of bound) {
    const { w, j, count } = r.mesh(n.name);
    for (let i = 0; i < 4 * count; i += 4) {
      assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5);
      for (let k = i; k < i + 4; k++) assert.ok(j[k] < names.length && w[k] >= 0 && w[k] <= 1);
    }
  }
});

test('01 smiles with a small lip movement while still lifting the cheeks', () => {
  const head = g.meshes[g.nodes[r.index.get('Head_skin')].mesh];
  const prim = head.primitives[0];
  const pos = r.data(prim.attributes.POSITION);
  const delta = r.data(prim.targets[head.extras.targetNames.indexOf('Smile')].POSITION);
  let spread = 0,
    lift = 0,
    cheek = 0;
  for (let j = 0; j < pos.length; j += 3) {
    if (pos[j + 2] < 0.08) continue;
    const height = pos[j + 1] * 1000;
    if (Math.abs(height - 1100) < 10) {
      spread = Math.max(spread, Math.abs(delta[j]) * 1000);
      lift = Math.max(lift, delta[j + 1] * 1000);
    }
    if (Math.abs(height - 1138) < 9) cheek = Math.max(cheek, delta[j + 1] * 1000);
  }
  assert.ok(spread > 0.5 && spread < 1.5);
  assert.ok(lift > 2 && lift < 3.2);
  assert.ok(cheek > lift);
});

test('shared loop seams, continuous joint rotations, blink and gaze tracks', () => {
  assert.deepEqual(
    r.clips.map((c) => c.name),
    ['Seated', 'Idle', 'Typing', 'Drink'],
  );
  const start = new Map();
  for (const c of r.clips) {
    for (const { node, path, v, t, size } of c.tracks) {
      const id = node + '/' + path;
      assert.equal(t.length, 1 + record.fps * record.durations[c.name]);
      if (!start.has(id)) start.set(id, v.slice(0, size));
      for (const offset of [0, v.length - size]) {
        for (let i = 0; i < size; i++) assert.ok(Math.abs(v[i + offset] - start.get(id)[i]) < 1e-5, id);
      }
      if (path === 'rotation') {
        for (let i = 4; i < v.length; i += 4) {
          const angle = new Quaternion().fromArray(v, i - 4).angleTo(new Quaternion().fromArray(v, i));
          assert.ok(angle < 0.3, 'joint jump ' + id);
        }
      }
    }
    if (c.name !== 'Seated') {
      const eye = c.tracks.find((a) => a.node === r.index.get('Head_eye') && a.path === 'weights');
      const fields = g.meshes[g.nodes[eye.node].mesh].extras.targetNames;
      assert.deepEqual(fields, ['Blink', 'LookDown', 'LookSide', 'Smile']);
      const peak = (field) => Math.max(...eye.v.filter((_, i) => i % eye.size === fields.indexOf(field)));
      assert.ok(peak('Blink') > 0.999);
      assert.ok(peak('LookSide') > 0.1);
      assert.ok(peak('Smile') > 0.2);
    }
  }
});

test('furniture has real supports at the declared contact heights', () => {
  const { seat, desk, floor } = g.scenes[0].extras.contacts;
  const { pads } = g.scenes[0].extras.contacts;
  assert.equal(pads.length, 9);
  assert.equal(floor, 0);
  assert.equal(seat, 346.44);
  assert.equal(desk, 601.9);
  assert.ok(!g.nodes.some((n) => n.name?.startsWith('Footrest')));
  for (const [name, supports] of [
    ['Chair_34303c', pads.slice(0, 5)],
    ['WritingDesk_896843', pads.slice(5)],
  ]) {
    const mesh = g.meshes[g.nodes[r.index.get(name)].mesh];
    const points = r.data(mesh.primitives[0].attributes.POSITION);
    for (const [x, z] of supports) {
      let low = Infinity;
      for (let j = 0; j < points.length; j += 3) {
        if (Math.hypot(points[j] * 1000 - x, points[j + 2] * 1000 - z) < 50)
          low = Math.min(low, points[j + 1] * 1000);
      }
      assert.ok(Math.abs(low) < 0.05, 'lifted support ' + name);
    }
  }
  for (const [name, expected] of [
    ['Seat_594856', seat],
    ['WritingDesk_fffdf6', desk],
  ]) {
    const node = g.nodes[r.index.get(name)];
    const pos = r.data(g.meshes[node.mesh].primitives[0].attributes.POSITION);
    let top = -Infinity;
    for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i] * 1000);
    assert.ok(Math.abs(top - expected) < 0.01, name);
  }
});

test('soles and seat contact on the skinned model', () => {
  const { seat, seatFront, floor } = g.scenes[0].extras.contacts;
  const bottom = r.mesh('Bottom_fabric'),
    shoe = r.mesh('Shoes_leather');
  for (const c of r.clips) {
    r.frame(c.name, Math.floor(c.tracks[0].t.length / 2));
    const soles = [Infinity, Infinity];
    let butt = Infinity;
    for (let i = 0; i < shoe.count; i++) {
      const { x, y } = shoe.point(i),
        s = Number(x > 0);
      soles[s] = Math.min(soles[s], y);
    }
    for (let i = 0; i < bottom.count; i++) {
      const { y, z } = bottom.point(i);
      if (z < seatFront) butt = Math.min(butt, y);
    }
    assert.ok(soles.every((h) => Math.abs(h - floor) < 0.1));
    assert.ok(Math.abs(butt - seat) < 0.1);
  }
});

// Find actual presses from the animated key nodes. Compare the moving fingertip
// to the top of the corresponding keycap, not the desired hand target.
test('17 fingertip contacts within 5 mm, on the correct keys', () => {
  const distances = [];
  for (const tr of r.clips.find((c) => c.name === 'Typing').tracks) {
    const n = g.nodes[tr.node];
    if (!n.name.startsWith('Key')) continue;
    const id = n.name.slice(3),
      hand = r.mesh('Hand_' + id.at(-1));
    const pad = range(hand.count).filter((i) => hand.dominant(i).replace(/[012]/, '') === id);
    const mesh = g.meshes[g.nodes[n.children[0]].mesh],
      box = g.accessors[mesh.primitives[0].attributes.POSITION];
    for (const i of range(tr.t.length)) {
      if (tr.v[3 * i + 1] > -0.00199) continue;
      r.frame('Typing', i);
      const y = 1000 * (box.max[1] + tr.v[3 * i + 1]);
      let finger;
      for (const j of pad) {
        const p = hand.point(j);
        if (!finger || p.y < finger.y) finger = p.clone();
      }
      for (const k of [0, 2]) {
        assert.ok(
          finger.getComponent(k) >= 1000 * box.min[k] && finger.getComponent(k) <= 1000 * box.max[k],
          id + ' ' + i,
        );
      }
      distances.push(Math.abs(y - finger.y));
    }
  }
  console.log('Key presses', distances.length, 'max mm', mm(Math.max(...distances)));
  assert.equal(distances.length, 17);
  assert.ok(Math.max(...distances) < 5);
});

test('grip through lift and return, lip distance at sip, mug placement', () => {
  const h = r.mesh('Hand_R'),
    head = r.mesh('Head_skin');
  const face = range(head.count).filter(
    (i) =>
      Math.abs(head.pos[3 * i]) < 0.001 &&
      Math.abs(head.pos[3 * i + 1] - 1.099) < 0.002 &&
      head.pos[3 * i + 2] > 0.119,
  );
  const surface = r.data(g.meshes[g.nodes[r.index.get('Mug_cf6041')].mesh].primitives[0].attributes.POSITION);
  const vertices = new Map();
  for (let i = 0; i < surface.length; i += 3) {
    const p = new Vector3().fromArray(surface, i).multiplyScalar(1000);
    if (p.x < -59) vertices.set(p.toArray().join(','), p);
  }
  const grip = [...vertices.values()],
    rim = new Vector3(0, 57, -53);
  const group = range(h.count).map((i) => digits.indexOf(h.dominant(i).replace(/[012]R/, '')));
  const cache = [];
  let maxDrift = 0,
    maxLip = 0;
  const gaps = digits.map(() => Infinity);
  for (let f = 0; f <= 210; f++) {
    const { p, r: rot } = r.frame('Drink', f),
      inv = rot.clone().invert();
    const toCup = (pt) => pt.addScaledVector(p, -1000).applyQuaternion(inv);
    if (f <= 57 || f >= 151) {
      assert.ok(
        p.distanceTo(new Vector3(-0.229, (g.scenes[0].extras.contacts.desk + 57) / 1000, 0.278)) < 0.00001,
      );
      assert.ok(rot.angleTo(new Quaternion()) < 0.001);
    }
    if (f >= 57 && f <= 151) {
      for (let i = 0; i < h.count; i++) {
        const a = toCup(h.point(i)),
          k = group[i];
        if (f === 57) {
          cache.push(a.clone());
          if (k >= 0) for (const b of grip) gaps[k] = Math.min(gaps[k], a.distanceTo(b));
        } else maxDrift = Math.max(maxDrift, a.distanceTo(cache[i]));
      }
    }
    if (f >= 100 && f <= 115) {
      const d = Math.min(...face.map((i) => toCup(head.point(i)).distanceTo(rim)));
      maxLip = Math.max(d, maxLip);
    }
  }
  console.log('Mug handle gaps mm', gaps.map(mm), 'max drift mm', mm(maxDrift), 'rim to lips mm', mm(maxLip));
  assert.ok(Math.max(...gaps) < 5);
  assert.ok(maxDrift < 0.1);
  assert.ok(maxLip < 8);
});
