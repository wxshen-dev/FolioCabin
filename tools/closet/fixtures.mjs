import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { outfits, fitCases, hairstyles, highHead, looks, ids, code, wardrobeChoice } from './catalog.mjs';
import { roomLooks } from '../study/rooms/catalog.mjs';
import { assemble, read } from './assemble.mjs';
const source = Object.fromEntries(
  ids.map((id) => [id, read(readFileSync('assets/wardrobe/' + id + '.glb'))]),
);
const inkLooks = ['ink-bamboo', 'ink'].map((k) => wardrobeChoice(roomLooks[k]));
if (process.argv.includes('--inkwear')) {
  mkdirSync('artifacts/11/tailoring', { recursive: true });
  for (const look of inkLooks)
    writeFileSync('artifacts/11/tailoring/' + look.person + '-reference.glb', assemble(source, look));
  process.exit(0);
}
if (process.argv.includes('--faces')) {
  mkdirSync('artifacts/10.5', { recursive: true });
  mkdirSync('.cache/faces', { recursive: true });
  for (const { person } of outfits) {
    writeFileSync(
      '.cache/faces/' + person + '-face.glb',
      assemble(source, { ...outfits[0], person, hair: 'wave' }),
    );
  }
  process.exit(0);
}
if (process.argv.includes('--10')) {
  mkdirSync('artifacts/10', { recursive: true });
  for (const look of outfits) {
    const stem = 'artifacts/10/' + look.person;
    writeFileSync(stem + '-reference.glb', assemble(source, look));
    writeFileSync(stem + '-matched.glb', assemble(source, { ...outfits[0], person: look.person }));
  }
  process.exit(0);
}
if (process.argv.includes('--09')) {
  mkdirSync('artifacts/09', { recursive: true });
  for (const look of looks.filter((l) => ['01', '03'].includes(l.person))) {
    if (code(look) === look.person + '-hoodie-wide-canvas')
      writeFileSync('artifacts/09/' + look.person + '-reference.glb', assemble(source, look));
  }
  process.exit(0);
}
mkdirSync('.cache/10', { recursive: true });
mkdirSync('artifacts/10', { recursive: true });
// Also test every haircut on the other head block in the highest collar.
const swapped = hairstyles.items.map(({ id, source, head }) => ({
  ...looks[0],
  person: highHead(head ?? source) ? '01' : '03',
  hair: id,
}));
const label = (l) => code(l) + (l.hair ? '~' + l.hair : '');
const cases = [
  ...['ink-pine', 'ink-crane'].map((k) => wardrobeChoice(roomLooks[k])),
  ...inkLooks,
  ...swapped,
  ...fitCases,
];
writeFileSync('.cache/10/looks.json', JSON.stringify(cases.map(label)));
for (const look of cases) {
  writeFileSync('.cache/10/' + label(look) + '.glb', assemble(source, look, true));
}
