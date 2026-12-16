import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import validator from 'gltf-validator';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Texture, Vector3 } from 'three';

const out = new URL('../assets/characters/01/', import.meta.url);
const get = (name) => readFile(new URL(name, out));
const record = JSON.parse(await get('model.json'));
const file = await get('character.glb');
// Node has no browser image decoder. Validator checks the actual PNGs,
// and the offline Chrome run exercises loading and shading them.
const loader = new GLTFLoader().register(() => ({
  name: 'nodeTexture',
  loadTexture: async () => new Texture(),
}));
const model = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '');
const root = model.scene.getObjectByName('FC01');

test('GLB matches its record, validates and has no external resources', async () => {
  assert.equal(createHash('sha256').update(file).digest('hex'), record.sha256);
  assert.equal(file.length, record.bytes);
  const result = await validator.validateBytes(file, { maxIssues: 12 });
  assert.equal(result.issues.numErrors + result.issues.numWarnings, 0, JSON.stringify(result.issues));
  assert.equal(file.readUInt32LE(0), 0x46546c67);
  const json = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  assert(json.buffers.every((b) => !b.uri));
  assert(!json.cameras && !json.animations && !json.skins);
  assert.equal(json.images.length, record.textures);
  assert(json.images.every((t) => t.mimeType === 'image/png' && Number.isInteger(t.bufferView) && !t.uri));
  for (const name of ['chestnut', 'fabric', 'eye']) {
    const material = json.materials.find((m) => m.name === name);
    assert(material.pbrMetallicRoughness.baseColorTexture);
    if (name !== 'eye') assert(material.normalTexture);
  }
  assert(!/(?:[A-Za-z]:[\\/]|https?:|data:|@)/i.test(JSON.stringify(json)));
});
test('all six modeled parts are present, indexed and bounded', () => {
  assert.deepEqual(root.children.map((p) => p.name).sort(), [
    'Body',
    'Bottom',
    'Hair',
    'Head',
    'Shoes',
    'Top',
  ]);
  assert.deepEqual(
    root.children.map((p) => p.name),
    record.parts,
  );
  let vertices = 0,
    triangles = 0,
    primitives = 0;
  for (const part of root.children) {
    assert(part.children.length > 0);
    part.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      assert(g.index && g.index.count % 3 === 0);
      const { position, normal, color, uv, tangent } = g.attributes;
      if (o.material.map) {
        assert.equal(uv.count, position.count);
        assert(uv.array.every(Number.isFinite));
      }
      if (o.material.normalMap) {
        assert.equal(tangent.count, position.count);
        assert(tangent.array.every(Number.isFinite));
      }
      assert.equal(normal.count, position.count);
      assert.equal(color.count, position.count);
      for (const attr of [position, normal, color]) assert(attr.array.every(Number.isFinite));
      assert(g.index.array.every((i) => i < position.count));
      vertices += position.count;
      triangles += g.index.count / 3;
      primitives++;
    });
  }
  assert.deepEqual([vertices, triangles, primitives], [record.vertices, record.triangles, record.primitives]);
  assert(triangles < 350000 && file.length < 12 * 1024 * 1024);
});
test('hands and ears are each a single connected, watertight mesh', () => {
  for (const name of ['Hand_L', 'Hand_R', 'Ear_L', 'Ear_R']) {
    const obj = root.getObjectByName(name);
    assert.equal(obj.parent.name, name.startsWith('Hand') ? 'Body' : 'Head');
    const { index, attributes } = obj.geometry;
    const count = attributes.position.count;
    const neighbors = Array.from({ length: count }, () => new Set());
    const edges = new Map();
    for (let i = 0; i < index.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const a = index.getX(i + k),
          b = index.getX(i + ((k + 1) % 3));
        neighbors[a].add(b);
        const key = Math.min(a, b) * count + Math.max(a, b);
        edges.set(key, (edges.get(key) || 0) + 1);
      }
    }
    assert(
      [...edges.values()].every((n) => n === 2),
      name,
    );
    const seen = new Set([0]);
    for (const i of seen) for (const j of neighbors[i]) seen.add(j);
    assert.equal(seen.size, count, name);
    assert.equal(count - edges.size + index.count / 3, 2, name);
  }
});
test('standalone hands have wrist pivots and match the assembled geometry', async () => {
  for (const side of ['L', 'R']) {
    const name = 'Hand_' + side;
    const bytes = await readFile(new URL('../assets/shared/hands/' + name + '.glb', import.meta.url));
    const { issues } = await validator.validateBytes(bytes);
    assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues));
    const { scene } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    );
    assert.equal(scene.children.length, 1);
    const part = scene.children[0],
      assembled = root.getObjectByName(name);
    assert.equal(part.name, name);
    assert.equal(part.position.length(), 0);
    assert.equal(Math.sign(assembled.position.x), side === 'L' ? 1 : -1);
    const bounds = new Box3().setFromObject(part);
    assert(bounds.max.y > 0 && bounds.max.y < 0.03 && bounds.min.y < -0.12);
    assert.deepEqual(part.geometry.attributes.position.array, assembled.geometry.attributes.position.array);
    assert.deepEqual(part.geometry.index.array, assembled.geometry.index.array);
  }
});
test('scale, head ratio, forward direction and both feet are within tolerance', () => {
  const bounds = new Box3().setFromObject(root),
    size = bounds.getSize(new Vector3());
  const head = new Box3()
    .setFromObject(root.getObjectByName('Head'))
    .union(new Box3().setFromObject(root.getObjectByName('Hair')));
  const headHeight = head.getSize(new Vector3()).y;
  console.log(
    'Dimensions in metres',
    size.toArray().map((n) => n.toFixed(4)),
    'head height',
    headHeight.toFixed(4),
  );
  assert(size.x > 0.47 && size.x < 0.6 && size.y > 1.4 && size.y < 1.52 && size.z > 0.3 && size.z < 0.5);
  assert(headHeight / size.y > 0.25 && headHeight / size.y < 0.32);
  assert(new Box3().setFromObject(root.getObjectByName('Head_eye')).min.z > 0.07);
  const soles = [Infinity, Infinity];
  root.getObjectByName('Shoes').traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const j = Number(a.getX(i) > 0);
      soles[j] = Math.min(soles[j], a.getY(i));
    }
  });
  assert(soles.every((y) => Math.abs(y) < 0.001));
  assert(Math.abs(soles[0] - soles[1]) <= 0.003);
});
