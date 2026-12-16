import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { unpackModel } from '../transport/unpack.mjs';

// A development checkout already has ordinary GLBs. Only a compact source
// distribution needs restoration. Never replace an artist's working file.
const root = fileURLToPath(new URL('../../assets/', import.meta.url));
const index = join(root, 'packed', 'index.json');
if (existsSync(index)) {
  const models = JSON.parse(readFileSync(index, 'utf8'));
  const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const read = (id) => gunzipSync(readFileSync(join(root, 'packed', id + '.gz')));
  let bank,
    restored = 0;
  function shared(id) {
    if (!bank) bank = read(id);
    assert.equal('shared-' + sha(bank).slice(0, 16), id);
    return bank;
  }
  assert(!lstatSync(root).isSymbolicLink());
  for (const { file, sha256 } of models) {
    assert(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.glb$/.test(file) && /^[a-f0-9]{64}$/.test(sha256));
    let dir = root;
    for (const folder of file.split('/').slice(0, -1)) {
      dir = join(dir, folder);
      if (!existsSync(dir)) mkdirSync(dir);
      assert(!lstatSync(dir).isSymbolicLink());
    }
    const target = join(root, file);
    if (existsSync(target)) continue;
    const glb = await unpackModel(read(sha256), shared);
    assert.equal(sha(glb), sha256, 'Model integrity check failed for ' + file);
    writeFileSync(target, glb, { flag: 'wx' });
    restored++;
  }
  console.log('FolioCabin restored', restored, 'models from local files.');
}
