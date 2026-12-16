import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { packItems, packModel } from '../transport/pack.mjs';
import { buildSync } from 'esbuild';
import { rooms, roomById, roomLooks } from './rooms/catalog.mjs';
import { wardrobeChoice, assetIds, ids } from '../closet/catalog.mjs';
import { assemble, read } from '../closet/assemble.mjs';
import { ok as ensure } from 'node:assert/strict';

const path = (name) => new URL(name, import.meta.url);
export function writeStudy({ studio: s, navigation }, write, items, wardrobe = {}, webOnly = false) {
  ensure(roomById(s.room), 'studio.room must be one of ' + rooms.map((r) => r.id).join(', ') + ' or null');
  ensure(
    s.pet === null || ['cat', 'retriever', 'shiba'].includes(s.pet),
    'studio.pet must be one of cat, retriever, shiba or null',
  );
  ensure(
    !navigation.some((n) => ['study', 'desk', 'portfolio'].includes(n.id)),
    '3D reserves the study, desk, portfolio paths',
  );
  ensure(navigation.length <= 8, 'This laptop fits eight stickers. For more, use a 2D build');
  // The demo is relocatable. Resolve these items next to viewer.js, including from /desk/.
  let sharedId = null;
  if (items === 'bundled') {
    const models = Object.fromEntries(
      ids.map((id) => [id, wardrobe[id] ?? readFileSync(path('../../assets/wardrobe/' + id + '.glb'))]),
    );
    packItems(models, (id, bytes) => {
      if (id.startsWith('shared-')) sharedId = id;
      write('study/items/' + id + '.bin', bytes);
    });
    items = './items/';
  } else
    ensure(
      !items || /^\/(?:[a-z0-9-]+\/)+$/.test(items),
      '--items requires a same-origin path such as /items/',
    );
  if (!items) {
    const choice = wardrobeChoice(s);
    const files = {};
    for (const id of assetIds(choice, true))
      files[id] = read(wardrobe[id] ?? readFileSync(path('../../assets/wardrobe/' + id + '.glb')));
    const model = packModel(assemble(files, choice, true));
    write('study/model.bin', model);
    // A classic script also works on file: without a server or CORS exceptions.
    if (!webOnly) write('study/offline/model.js', 'window.folioModel="' + model.toString('base64') + '";');
  }
  for (const id of Object.keys(roomLooks))
    write('study/cards/' + id + '.webp', readFileSync(path('../../assets/rooms/cards/' + id + '.webp')));
  // HTTP can load the original WebP files directly. Local file URLs use a
  // classic script so the WebGL canvas stays origin-clean without a server.
  const views = {};
  for (const { id, detail } of rooms) {
    if (!detail && id !== 'orbital') continue;
    const sources =
      id === 'orbital'
        ? ['orbital/earth-dawn', 'orbital/earth-night']
        : ['windows/' + id + '-day', 'windows/' + id + '-night'];
    if (id !== 'ink' && id !== 'orbital') sources.push('finishes/' + id + '-print');
    if (id === 'forest') sources.push('finishes/cedar-grain', 'finishes/cedar-relief');
    const urls = [],
      inline = [];
    for (const name of sources) {
      const bytes = readFileSync(path('../../assets/rooms/' + name + '.webp'));
      const url = 'views/' + name.split('/')[1] + '.webp';
      urls.push(url);
      write('study/' + url, bytes);
      if (!webOnly) inline.push('data:image/webp;base64,' + bytes.toString('base64'));
    }
    views[id] = urls;
    if (!webOnly) write('study/offline/' + id + '.js', 'window.folioView=' + JSON.stringify(inline) + ';');
  }
  const bundle = buildSync({
    entryPoints: [fileURLToPath(path('viewer.js'))],
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'inline',
    format: 'iife',
    target: 'es2022',
    define: {
      __VIEWS__: JSON.stringify(views),
      __SHARED_ID__: JSON.stringify(sharedId),
      __ITEMS__: JSON.stringify(items || null),
      __HAS_CAT__: String(!!items || !!s.pet),
    },
  });
  write('study/viewer.js', bundle.outputFiles[0].contents);
  write('study/three-license.txt', readFileSync(path('../../node_modules/three/LICENSE')));
  write('study/study.css', readFileSync(path('study.css')));
}
