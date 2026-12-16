import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import validator from 'gltf-validator';
import { read, assemble, extractFringe } from './assemble.mjs';
import { slots } from './catalog.mjs';
const dir = 'assets/wardrobe/';
// Build capsule pieces independently, even without other local Blender intermediates.
const capsule = process.argv.includes('--09');
const from = (name) => read(readFileSync(name));
const members = process.argv.includes('--10');
const faces = process.argv.includes('--portraits');
const manifestOnly = process.argv.includes('--manifest');
const tops = process.argv.includes('--tops');
const inkSuits = () => ({
  ink05: from('.cache/ink-05/rig.glb'),
  ink06: from('.cache/ink-06/rig.glb'),
});
const sources = tops
  ? {
      '01': from('artifacts/05/character-rig.glb'),
      '03': from('artifacts/06/03-rig.glb'),
      ...Object.fromEntries(['02', '04', '05', '06'].map((id) => [id, from(`.cache/10-${id}/rig.glb`)])),
      ...inkSuits(),
    }
  : process.argv.includes('--inkwear')
    ? inkSuits()
    : process.argv.includes('--fringe') || manifestOnly
      ? {}
      : faces
        ? {
            '01': from('artifacts/05/character-rig.glb'),
            '03': from('artifacts/06/03-rig.glb'),
            ...Object.fromEntries(['02', '04', '05'].map((id) => [id, from(`.cache/10-${id}/rig.glb`)])),
          }
        : members
          ? {
              '03': from('artifacts/06/03-rig.glb'),
              ...Object.fromEntries(
                ['02', '04', '05', '06'].map((id) => [id, from(`.cache/10-${id}/rig.glb`)]),
              ),
            }
          : capsule
            ? { wide: from('artifacts/09/outfit-rig.glb') }
            : {
                '01': from('artifacts/05/character-rig.glb'),
                '03': from('artifacts/06/03-rig.glb'),
                desk: from('assets/characters/01/motion/workbench.glb'),
              };
const origin = {
  hoodie: '01',
  joggers: '01',
  trainers: '01',
  cable: '03',
  denim: '03',
  loafers: '03',
  canvas: 'wide',
  bomber: '02',
  cargo: '02',
  runners: '02',
  worker: '04',
  indigo: '04',
  boots: '04',
  cardigan: '05',
  pleats: '05',
  hightops: '05',
  stripe: '06',
  bamboo: 'ink05',
  slate: 'ink05',
  linen: 'ink05',
  plum: 'ink06',
  pearl: 'ink06',
  petal: 'ink06',
};
mkdirSync(dir, { recursive: true });
const files = [];
async function split(id, slot, source) {
  const bytes =
    slot === 'hair' && source
      ? extractFringe(source)
      : source
        ? assemble({ [id]: source }, { [slot]: id })
        : readFileSync(dir + id + '.glb');
  const { issues } = await validator.validateBytes(bytes);
  if (issues.numWarnings + issues.numErrors)
    throw Error(id + JSON.stringify(issues.messages.filter((m) => m.severity < 2).slice(0, 5)));
  if (source) writeFileSync(dir + id + '.glb', bytes);
  files.push({ id, slot, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}
for (const slot of slots)
  for (const { id } of slot.items)
    await split(
      id,
      slot.key,
      tops && slot.key !== 'top' ? undefined : faces ? sources[id] : sources[origin[id] ?? id],
    );
await split('desk', 'desk', sources.desk);
await split('fringe', 'hair', tops || manifestOnly ? undefined : from('assets/studies/06-tea.glb'));
writeFileSync(
  dir + 'manifest.json',
  JSON.stringify({ rigVersion: from(dir + '06.glb').g.scenes[0].extras.rigVersion, files }, null, 2) + '\n',
);
console.table(files.map(({ id, slot, bytes }) => ({ id, slot, bytes })));
