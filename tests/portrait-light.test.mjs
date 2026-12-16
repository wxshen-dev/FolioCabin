import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshStandardMaterial, Uniform, ShaderLib } from 'three';
import { isStudioPortrait, studioLight } from '../tools/study/portrait.js';
import { naturalHair } from '../tools/closet/catalog.mjs';
import { portraitContact } from '../tools/study/portrait-contact.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { read, assemble } from '../tools/closet/assemble.mjs';
import { readFileSync } from 'node:fs';

test('the five studio sitters follow the room light without changing the two 06 looks', () => {
  for (const id of ['01', '02', '03', '04', '05']) assert.equal(isStudioPortrait(id), true);
  for (const id of ['06', undefined, 'tea']) assert.equal(isStudioPortrait(id), false);
  const day = new Uniform(1);
  const keys = new Set();
  for (const name of ['skin', 'chestnut', 'beard', 'brow', 'eye', 'glint', 'liner']) {
    const material = new MeshStandardMaterial({ name });
    studioLight(material, day, 0.899);
    const shader = { uniforms: {}, fragmentShader: ShaderLib.standard.fragmentShader };
    material.onBeforeCompile(shader);
    assert.ok(shader.fragmentShader.includes('studioRadiance(soft)'));
    assert.ok(shader.fragmentShader.includes('#include <opaque_fragment>'));
    assert.equal(shader.uniforms.studioDay, day);
    assert.equal(shader.uniforms.studioExposure.value, 0.899);
    keys.add(material.customProgramCacheKey());
  }
  assert.equal(keys.size, 7);
});

async function shadow(hair) {
  const look = { person: '03', hair, top: 'hoodie', bottom: 'joggers', shoes: 'trainers' };
  const files = {};
  for (const id of new Set([...Object.values(look), 'desk'])) {
    const part = read(readFileSync('assets/wardrobe/' + id + '.glb'));
    part.g.materials = part.g.materials.map(({ name }) => ({ name }));
    files[id] = part;
  }
  const { scene } = await new GLTFLoader().parseAsync(
    assemble(files, { ...look, hair: naturalHair(hair) }, true).buffer,
    '',
  );
  const attr = (name) => scene.getObjectByName(name).geometry.attributes;
  const { color, position } = attr('Head_skin');
  const rest = position.array.slice();
  const base = color.array.slice();
  const eye = attr('Head_eye').color;
  const before = eye.array.slice();
  portraitContact(scene);
  assert.deepEqual(eye.array, before);
  assert.deepEqual(position.array, rest);
  assert.ok(color.array.some((v, i) => v < base[i]));
  assert.ok(color.array.every((v, i) => v >= 0 && v <= base[i]));
  return color.array;
}
test('contact follows exchanged hair without resculpting the face or tinting the iris', async () => {
  const braid = await shadow('03');
  const curls = await shadow('01');
  assert.ok(braid.some((v, i) => v !== curls[i]));
});
