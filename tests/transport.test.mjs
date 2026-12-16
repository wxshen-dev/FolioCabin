import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { packItems, packModel } from '../tools/transport/pack.mjs';
import { unpackModel } from '../tools/transport/unpack.mjs';
import { modelLoader } from '../tools/transport/load.js';
import { read, assemble } from '../tools/closet/assemble.mjs';
import { assetIds, ids } from '../tools/closet/catalog.mjs';

const get = (id) => readFileSync('assets/wardrobe/' + id + '.glb');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
test('all wardrobe GLBs round trip exactly and share a single in-flight image request', async () => {
  const inputs = Object.fromEntries(ids.map((id) => [id, get(id)]));
  const packed = new Map();
  packItems(inputs, (id, bytes) => packed.set(id, bytes));
  const requests = [];
  const open = modelLoader(async (id) => {
    requests.push(id);
    return new Blob([packed.get(id)]).stream();
  });
  const decode = async (id) => {
    const bytes = await open(id);
    assert.equal(bytes.byteLength, bytes.buffer.byteLength);
    assert.equal(sha(bytes), sha(inputs[id]), id);
  };
  await Promise.all(['hoodie', 'joggers', 'trainers'].map(decode));
  for (const id of ids) if (!requests.includes(id)) await decode(id);
  assert.equal(requests.filter((id) => id.startsWith('shared-')).length, 1);
  assert.equal(packed.size, ids.length + 1);
});
test('the offline and web payloads preserve both full GLBs and do not mutate their inputs', async () => {
  for (const look of [
    { person: '03', top: 'hoodie', bottom: 'joggers', shoes: 'trainers' },
    { person: '06', hair: 'tea', top: 'lilac', bottom: 'crane', shoes: 'cloud' },
  ]) {
    const model = assemble(
      Object.fromEntries(assetIds(look, true).map((id) => [id, read(get(id))])),
      look,
      true,
    );
    const before = sha(model),
      packed = packModel(model);
    assert.equal(sha(model), before);
    assert(packed.length < gzipSync(model).length * 0.8);
    const bytes = await unpackModel(gunzipSync(packed));
    assert.equal(sha(bytes), before);
  }
});
test('earlier gzip-only files still load and a failed shared download can be retried', async () => {
  const original = get('pine');
  assert.equal(sha(await unpackModel(gunzipSync(gzipSync(original)))), sha(original));
  const files = new Map();
  packItems({ pine: original, lilac: get('lilac') }, (id, data) => files.set(id, data));
  let fail = true;
  const load = modelLoader(async (id) => {
    if (fail && id.startsWith('shared-')) throw Error('offline');
    return new Blob([files.get(id)]).stream();
  });
  await assert.rejects(load('pine'), /offline/);
  fail = false;
  assert.equal(sha(await load('pine')), sha(original));
  await assert.rejects(unpackModel(new Uint8Array(48)), /Invalid/);
});
