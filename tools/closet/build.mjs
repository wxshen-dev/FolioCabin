import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { packItems } from '../transport/pack.mjs';
import { ids } from './catalog.mjs';

// One local script per gzip is compatible with file: and does not need an HTTP server.
// Hosted instances share binary gzip assets with both rooms instead.
export function buildCloset({ out = 'dist/tryon', items = null, room = null } = {}) {
  mkdirSync(out, { recursive: true });
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const source = buildSync({
    entryPoints: ['tools/closet/viewer.js'],
    bundle: true,
    write: false,
    format: 'iife',
    minify: true,
    target: 'es2022',

    define: { __ITEMS__: JSON.stringify(items), __TRY_ROOM__: JSON.stringify(room) },
  }).outputFiles[0].text;
  const notices = ['LICENSE', 'node_modules/three/LICENSE'].map((path) => readFileSync(path, 'utf8'));
  const page = html
    .replace('/* viewer */', () => source)
    .replace('<!-- license -->', () => '<!--\n' + notices.join('\n') + '\n-->');
  cpSync('assets/wardrobe/thumbs', out + '/thumbs', { recursive: true });
  writeFileSync(out + '/index.html', page);
  if (!items) {
    mkdirSync(out + '/items', { recursive: true });
    const models = Object.fromEntries(ids.map((id) => [id, readFileSync('assets/wardrobe/' + id + '.glb')]));
    packItems(models, (id, data) =>
      writeFileSync(
        out + '/items/' + id + '.js',
        'window.fcItem("' + id + '","' + data.toString('base64') + '");',
      ),
    );
    writeFileSync('dist/closet.html', page.replace('<head>', '<head><base href="./tryon/">'));
  }
  console.log('FolioCabin · ' + out + '/index.html');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildCloset();
