import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Object3D, Ray, Vector3 } from 'three';
import { bobDynamics, clipHair, warmGreeting } from '../tools/study/bob.js';
import { read } from '../tools/closet/assemble.mjs';
import { open } from '../tools/motion/glb.mjs';
import { lidKeys, lidWeight } from '../tools/motion/lid-pose.mjs';

test('both tea brows fit within the eye span and stay clear of the moving lashes', () => {
  const { g, data } = open('assets/studies/06-tea.glb');
  const mesh = (name) => g.meshes[g.nodes.find((n) => n.name === name).mesh];
  function bounds(name, side, morph) {
    const part = mesh(name);
    const prim = part.primitives[0];
    const xyz = data(prim.attributes.POSITION);
    const change = morph && data(prim.targets[part.extras.targetNames.indexOf(morph)].POSITION);
    let lo = Infinity,
      hi = -Infinity,
      top = -Infinity,
      bottom = Infinity;
    for (let j = 0; j < xyz.length; j += 3) {
      const x = side * xyz[j];
      if (x <= 0) continue;
      const y = xyz[j + 1] + (change ? change[j + 1] : 0);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
      top = Math.max(top, y);
      bottom = Math.min(bottom, y);
    }
    return { width: hi - lo, top, bottom };
  }
  for (const side of [-1, 1]) {
    const eye = bounds('Head_eye', side);
    const brow = bounds('Head_brow', side);
    assert.ok(brow.width > eye.width * 0.6 && brow.width < eye.width);
    const lashTop = Math.max(...[null, ...lidKeys].map((key) => bounds('Head_liner', side, key).top));
    for (const key of [null, 'Blink', 'Smile']) assert.ok(bounds('Head_brow', side, key).bottom > lashTop);
  }
});

for (const id of ['01', '02', '03', '04', '05', '06-tea'])
  test(id + ' keeps round eyes while upper and lower lids pass in front of both pupils', () => {
    const { g, data } = open('assets/' + (id === '06-tea' ? 'studies/' : 'wardrobe/') + id + '.glb');
    const high = ['02', '03', '06-tea'].includes(id);
    const mesh = (name) => g.meshes[g.nodes.find((n) => n.name === name).mesh];
    for (const name of ['Head_eye', 'Head_glint']) {
      const part = mesh(name);
      const delta = part.primitives[0].targets[part.extras.targetNames.indexOf('Blink')];
      assert.ok(
        data(delta.POSITION).every((v) => v === 0),
        name + ' moved during blink',
      );
    }
    for (const name of ['Head_lids', 'Head_liner']) {
      const part = mesh(name);
      assert.deepEqual(part.extras.targetNames, lidKeys);
      for (const key of part.primitives[0].targets) assert.ok(data(key.NORMAL).every(Number.isFinite));
    }
    const lids = mesh('Head_lids').primitives[0];
    const closed = data(lids.targets.at(-1).POSITION);
    const eye = mesh('Head_eye').primitives[0];
    // The eyelid and cornea are tessellated differently. Sample both surfaces
    // with the same ray so a gap between vertex rows cannot register as a hole.
    function front(primitive, x, y, delta) {
      const xyz = data(primitive.attributes.POSITION),
        tris = data(primitive.indices);
      const ray = new Ray(new Vector3(x, y, 1), new Vector3(0, 0, -1));
      const triangle = [new Vector3(), new Vector3(), new Vector3()],
        hit = new Vector3();
      let z = -Infinity;
      for (let i = 0; i < tris.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          const p = 3 * tris[i + j];
          triangle[j].fromArray(xyz, p);
          if (delta) triangle[j].add(hit.fromArray(delta, p));
        }
        if (ray.intersectTriangle(...triangle, false, hit)) z = Math.max(z, hit.z);
      }
      return z;
    }
    for (const s of [-1, 1]) {
      for (const dx of [-0.012, 0, 0.012]) {
        // Sample the painted iris centre in expression.py. It is offset
        // from the pole of the radial cornea grid, especially on the braid.
        const center = id === '06-tea' ? 0.0552 : high ? 0.0544 : 0.0576;
        const x = s * (center + dx),
          y = high ? 1.1842 : 1.18535;
        const depth = front(eye, x, y);
        assert.ok(Number.isFinite(depth) && front(lids, x, y) < depth);
        assert.ok(front(lids, x, y, closed) > depth + 0.00035, 'the closed lid must sit over the eye');
      }
    }
  });

test('a downward gaze or smile cannot reopen the lids during a blink', () => {
  for (const down of [-0.12, 0.65, 1])
    for (const smile of [0, 0.9]) {
      let last = 0;
      for (let i = 0; i <= 100; i++) {
        const weights = lidKeys.map((_, j) => lidWeight(j, i / 100, down, smile));
        const amount = weights.reduce((a, w, j) => a + (w * (j + 1)) / 4, 0);
        assert.ok(amount >= last && amount <= 1);
        last = amount;
      }
      assert.equal(last, 1);
    }
});

test('tea and silver share the 06 skeleton, not the haircut', () => {
  const tea = read(readFileSync('assets/studies/06-tea.glb')).g;
  const silver = read(readFileSync('assets/wardrobe/06.glb')).g;
  for (const g of [tea, silver]) assert.equal(g.skins[0].joints.length, 55);
  const bones = (g) => g.skins[0].joints.map((i) => g.nodes[i].name);
  assert.deepEqual(bones(tea), bones(silver));
  assert(!silver.nodes.some((n) => n.name === 'Hair_tea'));
  for (const name of ['Hair_tea', 'Hair_filaments']) {
    const node = tea.nodes.find((n) => n.name === name);
    const mesh = tea.meshes[node.mesh];
    assert.deepEqual(mesh.extras.targetNames, ['Sway', 'Follow']);
    const prim = mesh.primitives[0];
    assert.equal(prim.targets.length, 2);
    for (const key of prim.targets)
      assert.ok(
        tea.accessors[key.POSITION].min.some((v) => v < 0) ||
          tea.accessors[key.POSITION].max.some((v) => v > 0),
      );
    assert.ok(tea.materials[prim.material].extensions.KHR_materials_anisotropy.anisotropyStrength > 0.5);
  }
});

test('all five wearable haircuts carry tangent frames and react to playback without moving the part at seeks', () => {
  for (const id of ['01', '02', '03', '04', '05']) {
    const { g, data } = open('assets/wardrobe/' + id + '.glb');
    const group = new Object3D(),
      head = new Object3D();
    head.name = 'HeadPivot';
    group.add(head);
    const locks = [];
    for (const { name, mesh } of g.nodes.filter((n) => n.name?.startsWith('Hair_') && n.mesh !== undefined)) {
      const m = g.meshes[mesh],
        p = m.primitives[0],
        material = g.materials[p.material];
      if (material.name === 'chestnut') {
        assert.ok(material.extensions.KHR_materials_anisotropy.anisotropyStrength > 0.4);
        assert.ok(data(p.attributes.TANGENT).every(Number.isFinite));
      }
      const names = m.extras?.targetNames;
      if (!names?.includes('Sway')) continue;
      const lock = new Object3D();
      lock.name = name;
      lock.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i]));
      lock.morphTargetInfluences = m.weights.slice();
      for (const axis of ['Sway', 'Follow']) {
        const values = data(p.targets[names.indexOf(axis)].POSITION);
        assert.ok(values.every((v) => Math.abs(v) < 0.012));
        assert.ok(
          values.some((v) => Math.abs(v) > 0.00001),
          id + ' ' + name + ' ' + axis,
        );
      }
      locks.push(lock);
      group.add(lock);
    }
    assert.ok(locks.length > 1);
    const tick = clipHair(group);
    tick('Typing', 0, true);
    head.rotation.set(0.08, 0.14, 0);
    tick('Typing', 1 / 30, true);
    for (const layer of locks)
      assert.ok(Math.abs(layer.morphTargetInfluences[layer.morphTargetDictionary.Sway]) > 0);
    tick('Drink', 2.7, false);
    for (const layer of locks) assert.equal(layer.morphTargetInfluences[layer.morphTargetDictionary.Sway], 0);
  }
});

test('tips respond to the turn and settle at 30 and 60 fps', () => {
  for (const fps of [30, 60]) {
    const head = new Object3D(),
      group = new Object3D();
    assert.equal(bobDynamics(group, head), null);
    const lock = new Object3D();
    Object.assign(lock, {
      name: 'Hair_tea',
      morphTargetInfluences: [0, 0],
      morphTargetDictionary: { Sway: 0, Follow: 1 },
    });
    group.add(lock);
    const step = bobDynamics(group, head);
    for (let i = 1; i <= fps / 2; i++) {
      head.rotation.set((0.4 * i) / fps, (-0.5 * i) / fps, 0);
      step(1 / fps);
    }
    const weights = lock.morphTargetInfluences;
    assert(weights[0] < -0.08 && weights[1] > 0.08);
    assert(weights.every((w) => Math.abs(w) < 1));
    for (let i = 0; i < fps; i++) step(1 / fps);
    assert(weights.every((w) => Math.abs(w) < 0.001));
  }
  const smile = { Smile: 1, Blink: 0, LookSide: 0.03, LookDown: 0.02 };
  warmGreeting(2.39, smile);
  assert.equal(smile.Blink, 1);
  assert(smile.Smile > 0.7 && smile.Smile < 0.95);
});
