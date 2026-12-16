// Swap the two service links for longer page titles in the eight-section test.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSite } from './build.mjs';
const profile = '.cache/orbit-profile';
cpSync('portfolio', profile, { recursive: true });
const config = join(profile, 'site.json');
const site = JSON.parse(readFileSync(config, 'utf8'));
site.navigation = site.navigation.filter((section) => section.type !== 'link');
Object.assign(site.studio, { room: 'orbital', bottom: 'wide', shoes: 'canvas' });
for (const [id, icon, label, stickerLabel, teaser] of [
  ['garden', 'leaf', 'A garden on my windowsill', 'Garden', 'A portrait of every new leaf.'],
  ['listening', 'radio', 'A city in sound', 'Sound map', 'Take a familiar walk through headphones.'],
]) {
  const page = 'pages/' + id + '.md';
  site.navigation.splice(site.navigation.length - 1, 0, {
    id,
    type: 'page',
    label,
    stickerLabel,
    icon,
    teaser,
    page,
  });
  cpSync('examples/orbital/' + id + '.md', join(profile, page));
}
writeFileSync(config, JSON.stringify(site, null, 2));
buildSite({ profile, studio: true, out: 'orbit' });
