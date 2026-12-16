import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Vector3 } from 'three';
import validator from 'gltf-validator';
import { reader } from '../tools/motion/sample.mjs';
import { open, islands } from '../tools/motion/glb.mjs';
import { assemble, read } from '../tools/closet/assemble.mjs';
import {
  looks,
  ids,
  code,
  slots,
  highHead,
  fitCases,
  hairstyles,
  bags,
  parseLook,
  wardrobeChoice,
  assetIds,
} from '../tools/closet/catalog.mjs';

const root = 'assets/wardrobe/';
const manifest = JSON.parse(readFileSync(root + 'manifest.json'));
const data = Object.fromEntries(ids.map((id) => [id, readFileSync(root + id + '.glb')]));
const files = Object.fromEntries(ids.map((id) => [id, read(data[id])]));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
test('the six seated portraits share an eye line and the four new styles retain flow tangents', () => {
  for (const { id } of slots[0].items) {
    const { g } = files[id];
    const part = (name) => g.meshes[g.nodes.find((n) => n.name === name).mesh].primitives[0];
    const eye = g.accessors[part('Head_eye').attributes.POSITION];
    const height = (eye.min[1] + eye.max[1]) / 2;
    assert.ok(Math.abs(height - 1.186) < 0.003, id + ' bind eye height ' + height);
    if (id === '01' || id === '03') continue;
    for (const name of ['Hair_roots', 'Hair_locks', 'Hair_wisps']) {
      const { material, attributes } = part(name);
      const m = g.materials[material];
      assert.ok(m.extensions?.KHR_materials_anisotropy?.anisotropyStrength > 0);
      assert.ok(m.normalTexture && m.pbrMetallicRoughness.baseColorTexture);
      assert.equal(g.accessors[attributes.TANGENT].count, g.accessors[attributes.POSITION].count);
      assert.equal(g.accessors[attributes.TEXCOORD_0].count, g.accessors[attributes.POSITION].count);
    }
  }
});
async function validate(bytes) {
  const { issues } = await validator.validateBytes(bytes);
  assert.equal(
    issues.numErrors + issues.numWarnings,
    0,
    JSON.stringify(issues.messages.filter((m) => m.severity < 2).slice(0, 3)),
  );
}
test('03 is within the portrait budget and all modular files are self-contained', async () => {
  const path = 'assets/characters/03/';
  const raw = readFileSync(path + 'character.glb'),
    meta = JSON.parse(readFileSync(path + 'model.json'));
  assert.equal(sha(raw), meta.sha256);
  assert.ok(raw.length < 12 * 1024 ** 2 && meta.triangles < 350000);
  await validate(raw);
  assert.deepEqual(
    manifest.files.map((x) => x.id),
    ids,
  );
  for (const { id, slot, sha256, bytes } of manifest.files) {
    assert.equal(sha(data[id]), sha256);
    assert.equal(data[id].length, bytes);
    await validate(data[id]);
    const { g } = files[id],
      info = g.scenes[0].extras;
    assert.equal(info.slot, slot);
    assert.equal(info.rigVersion, manifest.rigVersion);
    assert.ok([...(g.images || []), ...g.buffers].every((x) => !x.uri));
    if (slot !== 'desk') {
      if (slot === 'hair')
        assert.ok(g.nodes.filter((n) => n.mesh !== undefined).every((n) => n.name.startsWith('Hair_')));
      assert.equal(g.skins[0].joints.length, 55);
      if (slot !== 'hair')
        assert.equal(readFileSync(root + 'thumbs/' + id + '.png').toString('ascii', 1, 4), 'PNG');
    }
  }
});
test('all ten shirts join both sleeves to the chest and share weights through the shoulder', () => {
  for (const { id } of slots.find((slot) => slot.key === 'top').items) {
    const doc = open(data[id]),
      { g } = doc;
    const primitive = g.meshes[g.nodes.find((node) => node.name === 'Top_fabric').mesh].primitives[0];
    const attr = (key) => doc.data(primitive.attributes[key]);
    const pos = attr('POSITION'),
      joints = attr('JOINTS_0'),
      weights = attr('WEIGHTS_0');
    const names = g.skins[0].joints.map((i) => g.nodes[i].name);
    const shell = islands(pos, doc.data(primitive.indices)).find(
      (group) => group.some((i) => pos[i * 3] > 0.22) && group.some((i) => pos[i * 3] < -0.22),
    );
    assert.ok(shell, id + ' has a disconnected sleeve');
    if (id === 'pine') {
      // The green yoke must be sewn into the shell, including the two shoulder tips.
      const colors = attr('COLOR_0'),
        sewn = new Set(shell);
      for (const side of [-1, 1]) {
        let matched = 0;
        for (let i = 0; i < pos.length / 3; i++) {
          if (
            side * pos[3 * i] > 0.105 &&
            pos[3 * i + 1] > 0.91 &&
            colors[3 * i + 1] > colors[3 * i] * 1.12
          ) {
            assert.ok(sewn.has(i), 'floating pine shoulder at ' + i);
            matched++;
          }
        }
        assert.ok(matched > 100, 'missing yoke on side ' + side);
      }
    }
    for (const side of [-1, 1]) {
      const blended = shell.filter((i) => {
        if (side * pos[i * 3] < 0.115 || pos[i * 3 + 1] < 0.87) return false;
        let arm = 0;
        for (let k = 4 * i; k < 4 * i + 4; k++) if (names[joints[k]].startsWith('Arm')) arm += weights[k];
        return arm > 0.15 && arm < 0.85;
      });
      assert.ok(blended.length > 100, id + ' needs a gradual shoulder transition on side ' + side);
    }
  }
});

test('rejects a wrong clothing slot or a different bind pose', () => {
  assert.throws(() => assemble(files, { ...looks[0], top: 'loafers' }), /Wrong asset/);
  const hoodie = { ...files.hoodie, g: structuredClone(files.hoodie.g) };
  hoodie.g.nodes[hoodie.g.skins[0].joints[1]].translation = [2, 0, 0];
  assert.throws(() => assemble({ ...files, hoodie }, looks[0]), /Incompatible bind pose/);
});
test('item links accept only catalog values and preserve legacy look codes', () => {
  const thumbs = [...slots, hairstyles, bags].flatMap((slot) => slot.items.map((item) => item.id));
  assert.equal(new Set(thumbs).size, thumbs.length, 'Every wardrobe thumbnail needs its own key');
  assert.equal(parseLook('01-hoodie-joggers-trainers').person, '01');
  assert.equal(parseLook('02-bomber-cargo-runners~bun~camera').hair, 'bun');
  assert.equal(parseLook('02-bomber-cargo-runners~~camera').bag, 'camera');
  for (const tail of ['~../invalid', '~~unknown', '~coils~mini~bad'])
    assert.equal(parseLook(code(looks[0]) + tail), undefined);
  for (const { id } of [...hairstyles.items, ...bags.items])
    assert.equal(readFileSync(root + 'thumbs/' + id + '.png').toString('ascii', 1, 4), 'PNG');
});
const original = reader();
const digests = new Set();
function checkContacts(r) {
  const contacts = r.g.scenes[0].extras.contacts;
  assert.equal(contacts.floor, 0);
  assert.ok(!r.index.has('Footrest'));
  const bottom = r.mesh('Bottom_fabric'),
    shoe = r.mesh('Shoes_leather');
  for (const c of r.clips) {
    const frame = Math.floor(c.tracks[0].t.length / 2);
    r.frame(c.name, frame);
    original.frame(c.name, frame);
    // Lock the accepted side profile independently of the pose generator.
    for (const side of ['L', 'R']) {
      const knee = r.transforms[r.index.get('Shin' + side)].mat.elements;
      const ankle = r.transforms[r.index.get('Foot' + side)].mat.elements;
      assert.ok(Math.abs((knee[13] - ankle[13]) * 1000 - 301.78) < 0.1, 'seated shin length');
      assert.ok(Math.abs(knee[14] * 1000 - 268.68) < 0.1, 'seated knee reach');
    }
    for (const hand of ['Hand_L', 'Hand_R']) {
      const a = r.mesh(hand),
        b = original.mesh(hand);
      assert.equal(a.count, b.count);
      for (let i = 0; i < a.count; i += 137)
        assert.ok(a.point(i).distanceTo(b.point(i)) < 0.01, hand + ' / ' + c.name);
    }
    const soles = [Infinity, Infinity];
    const seatBands = [Infinity, Infinity, Infinity];
    for (let i = 0; i < shoe.count; i++) {
      const { x, y, z } = shoe.point(i),
        s = Number(x > 0);
      soles[s] = Math.min(y, soles[s]);
      if (y < 0.1) assert.ok(z > contacts.seatFront, 'sole behind chair front');
    }
    for (let i = 0; i < bottom.count; i++) {
      const { y, z } = bottom.point(i);
      if (z < contacts.seatFront) {
        assert.ok(y >= contacts.seat - 0.1, 'trousers below cushion');
        const band = Math.floor((z + 60) / 40);
        if (band >= 0 && band < 3) seatBands[band] = Math.min(y, seatBands[band]);
      }
      if (y > contacts.seat - 74 && y < contacts.seat && bottom.pos[i * 3 + 1] < 0.32)
        assert.ok(z > contacts.seatFront, 'calf overlaps seat');
      if (z > 164) assert.ok(y < contacts.desk - 46, 'knee intersects desk');
    }
    assert.ok(
      soles.every((y) => Math.abs(y) < 0.1),
      'soles ' + soles,
    );
    assert.ok(
      seatBands.every((y) => Math.abs(y - contacts.seat) < 0.1),
      'seat ' + seatBands,
    );
  }
  const head = r.mesh('Head_skin'),
    lip = [],
    plait = highHead(r.g.scenes[0].extras.person),
    rim = new Vector3(0, 57, -53);
  for (let i = 0; i < head.count; i++)
    if (
      Math.abs(head.pos[i * 3]) < 0.001 &&
      Math.abs(head.pos[i * 3 + 1] - (plait ? 1.106 : 1.099)) < 0.002 &&
      head.pos[i * 3 + 2] > (plait ? 0.118 : 0.119)
    )
      lip.push(i);
  assert.ok(lip.length, 'Found the projecting lip edge in the rest mesh');
  for (let i = 100; i <= 115; i++) {
    const { p, r: rotation } = r.frame('Drink', i);
    const target = rim.clone().applyQuaternion(rotation).addScaledVector(p, 1000);
    const gap = Math.min(...lip.map((j) => head.point(j).distanceTo(target)));
    assert.ok(gap < 8, 'rim to lips ' + gap);
  }
}
test('6000 distinct combinations use the tested contact pairs', () => {
  assert.equal(new Set(looks.map(code)).size, 6000);
  for (const look of looks) {
    for (const [a, b] of [
      ['person', 'top'],
      ['top', 'bottom'],
      ['person', 'bottom'],
      ['bottom', 'shoes'],
    ]) {
      assert.ok(
        fitCases.some((c) => c[a] === look[a] && c[b] === look[b]),
        code(look),
      );
    }
    const g = read(assemble(files, look, true)).g;
    assert.equal(g.skins.length, 1);
    assert.equal(g.animations.length, 4);
    assert.equal(code(g.scenes[0].extras), code(look));
    assert.equal(g.nodes.filter((x) => x.name === 'Head_eye').length, 1);
    assert.equal(g.nodes.filter((x) => x.name === 'Bottom_fabric').length, 1);
  }
});
test('eight hair options on each portrait transfer hair geometry and shape tracks only', async () => {
  for (const { id: person } of slots[0].items)
    for (const { id: hair, source } of hairstyles.items) {
      const choice = wardrobeChoice({ ...looks[0], person, hair });
      const inputs = Object.fromEntries(assetIds(choice, true).map((k) => [k, files[k]]));
      const bytes = assemble(inputs, choice, true);
      await validate(bytes);
      const { g } = read(bytes);
      const names = (g) => g.nodes.map((n) => n.name).filter((n) => n.startsWith('Hair_'));
      assert.deepEqual(names(g), names(files[source].g));
      assert.equal(
        g.nodes.some((n) => n.name === 'Head_beard'),
        person === '04',
      );
      if (source === '03')
        assert.ok(
          g.animations.every((a) => a.channels.some((c) => g.nodes[c.target.node].name === 'Hair_plait')),
        );
    }
});
test('both fringe dyes share a single accessory and preserve the host face and the cached buffer', () => {
  const originalHair = sha(data.fringe);
  const look = { ...looks[0], person: '06' };
  const bytes = (hair) => assemble(files, { ...look, hair });
  const tea = bytes('tea');
  const silver = bytes('silver');
  assert.notEqual(sha(silver), sha(tea));
  assert.equal(sha(bytes('tea')), sha(tea));
  assert.equal(sha(data.fringe), originalHair);
  for (const hair of ['silver', 'tea']) {
    const choice = wardrobeChoice(parseLook(code(look) + '~' + hair));
    assert.deepEqual(assetIds(choice), [...Object.values(look), 'fringe']);
    const { g } = read(bytes(hair));
    const head = g.nodes.find((n) => n.name === 'Head_skin');
    const face = files['06'].g;
    assert.deepEqual(
      g.meshes[head.mesh].extras,
      face.meshes[face.nodes.find((n) => n.name === 'Head_skin').mesh].extras,
    );
    assert.equal(g.nodes.filter((n) => n.name === 'Hair_fringe').length, 1);
    assert.equal(
      g.nodes.some((n) => n.name === 'Hair_locks'),
      false,
    );
    assert.deepEqual(g.meshes[g.nodes.find((n) => n.name === 'Hair_fringe').mesh].extras.targetNames, [
      'Sway',
      'Follow',
    ]);
  }
});
test('the silver pin stays with the blunt fringe and is parented to the head', async () => {
  for (const hair of ['tea', 'silver', 'wave']) {
    const raw = assemble(files, { person: '06', hair, top: 'lilac', bottom: 'crane', shoes: 'cloud' }, true);
    await validate(raw);
    const r = reader(raw);
    assert.equal(r.index.has('Top_cloudpin'), hair !== 'wave');
    if (hair !== 'wave') {
      const pin = r.mesh('Top_cloudpin');
      for (let i = 0; i < pin.count; i++) {
        assert.equal(r.names[pin.j[4 * i]], 'HeadPivot');
        assert.equal(pin.w[4 * i], 1);
      }
    }
    checkContacts(r);
  }
  checkContacts(
    reader(assemble(files, { person: '05', top: 'pine', bottom: 'ranger', shoes: 'wraps' }, true)),
  );
});
const previous = looks.filter(
  (l) =>
    ['01', '03'].includes(l.person) &&
    ['hoodie', 'cable'].includes(l.top) &&
    ['joggers', 'denim', 'wide'].includes(l.bottom) &&
    ['trainers', 'loafers', 'canvas'].includes(l.shoes),
);
for (const look of new Map([...previous, ...fitCases].map((l) => [code(l), l])).values())
  test(code(look) + ' / both GLBs, one rig, original motion and contacts', async () => {
    for (const desk of [false, true]) {
      const raw = assemble(files, look, desk);
      await validate(raw);
      const r = reader(raw),
        { g } = r;
      assert.equal(g.skins.length, 1);
      assert.deepEqual(r.names, original.names);
      assert.deepEqual(
        r.clips.map((x) => x.name),
        ['Seated', 'Idle', 'Typing', 'Drink'],
      );
      assert.equal(r.index.has('Mug'), desk);
      const trousers = g.nodes[r.index.get('Bottom_fabric')];
      const fabric = g.meshes[trousers.mesh];
      const fit = fabric.extras.targetNames.indexOf('SeatFit');
      assert.notEqual(fit, -1);
      assert.equal((trousers.weights ?? fabric.weights)[fit], Number(desk), 'default trouser pose');
      assert.equal(r.index.has('Hair_plait'), look.person === '03');
      assert.equal(r.index.has('Shoes_fabric'), look.shoes !== 'loafers');
      for (const { key } of slots) {
        assert.equal(g.scenes[0].extras[key], look[key]);
        for (const n of files[look[key]].g.nodes.filter((n) => n.mesh != null)) {
          if (n.name === 'Shoes_gaiter') {
            assert.equal(r.index.has(n.name), ['ranger', 'crane', 'wide', 'pearl'].includes(look.bottom));
            continue;
          }
          if (n.name === 'Top_cloudpin') {
            assert.equal(r.index.has(n.name), look.person === '06' && ['tea', 'silver'].includes(look.hair));
            continue;
          }
          const node = g.nodes[r.index.get(n.name)];
          assert.equal(node.skin, 0);
          assert.equal(
            g.meshes[node.mesh].primitives.length,
            files[look[key]].g.meshes[n.mesh].primitives.length,
          );
        }
      }
      assert.ok(!digests.has(sha(raw)));
      digests.add(sha(raw));
      if (desk) checkContacts(r);
    }
  });

for (const look of [
  { person: '05', top: 'pine', bottom: 'ranger', shoes: 'wraps' },
  { person: '06', top: 'lilac', bottom: 'crane', shoes: 'cloud' },
])
  test(look.top + ' keeps the waist covered around the seated body', () => {
    const model = reader(assemble(files, look, true));
    // Measure vertical overlap in a ring around the torso, excluding sleeves and knees.
    for (const [action, frame] of [
      ['Seated', 0],
      ['Typing', 60],
      ['Drink', 60],
    ]) {
      model.frame(action, frame);
      const [hem, belt] = ['Top_fabric', 'Bottom_fabric'].map((name, bottom) => {
        const mesh = model.mesh(name),
          levels = Array(16).fill(bottom ? -Infinity : Infinity);
        for (let i = 0; i < mesh.count; i++) {
          const { x, y, z } = mesh.point(i),
            radius = Math.hypot(x, z);
          if (y < 490 || y > 650 || radius < 75 || radius > 170) continue;
          const bin = Math.floor(((Math.atan2(z, x) + Math.PI) * 8) / Math.PI) % 16;
          levels[bin] = (bottom ? Math.max : Math.min)(levels[bin], y);
        }
        return levels;
      });
      for (let i = 0; i < 16; i++) assert.ok(belt[i] - hem[i] > 20, action + ' waist gap in sector ' + i);
    }
  });
