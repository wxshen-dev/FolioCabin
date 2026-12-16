// Build a separate, self-contained alternative for 06. Keep the six shared
// assets, profile and existing pages byte-for-byte unchanged.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { packItems } from '../transport/pack.mjs';
import validator from 'gltf-validator';
import { buildSite } from '../site/build.mjs';
import { read, assemble } from './assemble.mjs';
import { assetIds, wardrobeChoice } from './catalog.mjs';
const profile = '.cache/tea-profile';
const model = 'assets/studies/06-tea.glb';
const preview = 'artifacts/10/tea/';
mkdirSync(preview, { recursive: true });
cpSync('portfolio', profile, { recursive: true });
const config = profile + '/site.json';
const site = JSON.parse(readFileSync(config));
Object.assign(site.studio, { character: '06', top: 'stripe', bottom: 'wide', shoes: 'canvas', bag: 'mini' });
writeFileSync(config, JSON.stringify(site, null, 2));
if (process.argv.includes('--extract')) {
  const rig = read(readFileSync('.cache/06-tea/rig.glb'));
  mkdirSync('assets/studies', { recursive: true });
  writeFileSync(model, assemble({ '06': rig }, { person: '06' }));
}
const choice = wardrobeChoice(site.studio);
const bytes = Object.fromEntries(
  assetIds(choice, true).map((id) => [
    id,
    readFileSync(id === '06' ? model : 'assets/wardrobe/' + id + '.glb'),
  ]),
);
const setup = assemble(
  Object.fromEntries(Object.entries(bytes).map(([id, b]) => [id, read(b)])),
  choice,
  true,
);
for (const data of [bytes['06'], setup]) {
  const { issues } = await validator.validateBytes(data);
  if (issues.numErrors || issues.numWarnings)
    throw Error(JSON.stringify(issues.messages.filter((x) => x.severity < 2).slice(0, 5)));
}
writeFileSync(preview + '06-desk.glb', setup);
const hosted = process.argv.includes('--hosted');
const { target } = buildSite({
  out: hosted ? 'tea-mobile' : 'tea',
  profile,
  studio: true,
  wardrobe: bytes,
  ...(hosted ? { base: '/tea/', items: '/tea/items/' } : {}),
});
if (hosted) {
  mkdirSync(target + '/items', { recursive: true });
  packItems(bytes, (id, b) => writeFileSync(target + '/items/' + id + '.bin', b));
}
console.log(target + ' · 06 · GLB validation passed');
