import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { collect, part } from './shapes.mjs';
import { inkSuit } from './ink-suit.mjs';
import { dress } from './collection.mjs';
import { autumn } from './autumn.mjs';
import { face } from './face.mjs';
import { hair } from './hair.mjs';
import { clothes } from './wardrobe.mjs';
import { shoes } from './shoes.mjs';
import { bake } from './lighting.mjs';

// In a texture-free GLB the exporter needs only the binary Blob reader.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
// Keep the original sculpt available for local comparisons. Revision 2
// finishes the face, hair and hood in Blender before exporting.
const member = process.argv.find((a) => /^--member=(02|04|05|06)$/.test(a))?.slice(-2);
const original = process.argv.includes('--v1');
const braid = process.argv.includes('--03');
const orbit = process.argv.includes('--09');
face(original, braid);
if (original) hair();
else part('Hair');
const ink = process.argv.includes('--inkwear');
if (ink) inkSuit(member);
else if (member) dress(member);
else if (braid) {
  autumn();
} else {
  clothes(original, orbit);
  shoes(original, orbit);
}
const root = collect();
if (braid) root.name = 'FC03';
const meshes = root.children.flatMap((part) => part.children);
const stats = { vertices: 0, triangles: 0, primitives: meshes.length };
for (const { geometry } of meshes) {
  stats.vertices += geometry.attributes.position.count;
  stats.triangles += geometry.index.count / 3;
}
console.log(stats);
if (original) bake(meshes);
const binary = await new GLTFExporter().parseAsync(root, { binary: true });
const out = new URL(
  ink
    ? `../../.cache/ink-${member}/`
    : member
      ? process.argv.includes('--tea')
        ? '../../.cache/06-tea/'
        : `../../.cache/10-${member}/`
      : orbit
        ? '../../.cache/09-base/'
        : original
          ? '../../.cache/01-v1/'
          : braid
            ? '../../.cache/03-base/'
            : '../../.cache/01-base/',
  import.meta.url,
);
await mkdir(out, { recursive: true });
const bytes = Buffer.from(binary);
await writeFile(new URL('character.glb', out), bytes);
if (!original) process.exit(0);
const record = {
  id: 'chestnut-wave',
  revision: 1,
  kind: 'static-study',
  file: 'character.glb',
  units: 'm',
  up: '+Y',
  front: '+Z',
  parts: root.children.map((child) => child.name),
  ...stats,
  bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
};
await writeFile(new URL('model.json', out), JSON.stringify(record, null, 2) + '\n');
console.log(record.bytes, 'bytes', record.sha256);
