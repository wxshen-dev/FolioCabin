import { css } from '../theme/palettes.mjs';
import {
  readFileSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { buildSync } from 'esbuild';
import { ensure, loadProfile } from './content.mjs';
import { writeStudy } from '../study/build.mjs';
import { studioPage } from './studio.mjs';
import { pageHTML } from './view.mjs';
import { readingPage } from './reading.mjs';

const assets = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(assets, '../..');
const font = join(repo, 'node_modules/@fontsource/caveat');

// Windows may still hold a handle to an output directory immediately after a rename.
function moveOutput(from, to) {
  for (let attempt = 0; ; attempt++) {
    try {
      return renameSync(from, to);
    } catch (error) {
      if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt === 5)
        throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 35 * 2 ** attempt);
    }
  }
}
export function buildSite({
  profile = join(repo, 'portfolio'),
  readProfile = loadProfile,
  verify,
  base,
  studio = false,
  webOnly = false,
  items,
  wardrobe = {},
  out = 'site',
  dist = join(repo, 'dist'),
} = {}) {
  ensure(/^[a-z][a-z0-9-]*$/.test(out), '--out accepts a dist subdirectory name only');
  const target = join(dist, out);
  const source = resolve(profile);
  const src = source.toLowerCase(),
    dest = resolve(target).toLowerCase();
  ensure(src !== dest && !src.startsWith(dest + sep), 'The source must be outside the output directory');
  const site = readProfile(source, base);
  mkdirSync(dist, { recursive: true });
  ensure(!lstatSync(dist).isSymbolicLink(), 'Output root cannot be a symlink');
  const current = lstatSync(target, { throwIfNoEntry: false });
  const mark = '.foliocabin-output';
  ensure(
    !current || (current.isDirectory() && !current.isSymbolicLink() && existsSync(join(target, mark))),
    'Output directory already contains files ' + target,
  );
  // Build in a fresh sibling directory. A failed build must leave the last site intact.
  const temp = mkdtempSync(join(dist, '.site-'));
  const next = join(temp, 'next'),
    old = join(temp, 'old');
  const write = (name, data) => {
    const f = join(next, name);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, data);
  };
  try {
    site.hasStudy = studio && site.index.studio.room !== null;
    if (site.hasStudy) {
      writeStudy(site.index, write, items, wardrobe, webOnly);
      for (const route of ['index.html', 'study/index.html', 'desk/index.html'])
        write(route, studioPage(site, route, !!items));
    }
    write('LICENSE', readFileSync(join(repo, 'LICENSE')));
    write(mark, 'FolioCabin static build\n');
    if (site.hasStudy) write('portfolio/index.html', readingPage(site));
    else write('index.html', pageHTML(site));
    for (const page of site.pages) write(page.path, (site.hasStudy ? readingPage : pageHTML)(site, page));
    for (const [name, bytes] of site.media) write(name, bytes);
    write('navigation.json', JSON.stringify(site.index, null, 2) + '\n');
    mkdirSync(join(next, 'static'));
    write('static/theme.css', css + '\n' + readFileSync(join(assets, '../theme/surfaces.css'), 'utf8'));
    const files = site.hasStudy
      ? ['portfolio.css', 'mark.svg', 'enhance.js']
      : ['site.css', 'enhance.js', 'flower.svg'];
    for (const f of files) copyFileSync(join(assets, f), join(next, 'static', f));
    if (site.hasStudy) {
      const bundle = buildSync({
        entryPoints: [join(assets, 'navigation.js')],
        format: 'iife',
        bundle: true,
        minify: true,
        write: false,
        target: 'es2022',
      });
      write('static/navigation.js', bundle.outputFiles[0].contents);
    } else {
      copyFileSync(join(font, 'files/caveat-latin-700-normal.woff2'), join(next, 'static/caveat.woff2'));
      copyFileSync(join(font, 'LICENSE'), join(next, 'static/caveat-license.txt'));
    }
    verify?.(next);
    if (current) moveOutput(target, old);
    try {
      moveOutput(next, target);
    } catch (error) {
      if (current) moveOutput(old, target);
      throw error;
    }
  } finally {
    if (existsSync(target) || !existsSync(old)) rmSync(temp, { recursive: true, force: true });
  }
  return { target, pages: site.pages.length + 1 + (site.hasStudy ? 3 : 0), media: site.media.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: {
      items: { type: 'string' },
      studio: { type: 'boolean' },
      'web-only': { type: 'boolean' },
      profile: { type: 'string' },
      base: { type: 'string' },
      out: { type: 'string' },
    },
  });
  const { target, pages, media } = buildSite({ ...values, webOnly: values['web-only'] });
  console.log(`Built ${pages} pages, ${media} images · ${join(target, 'index.html')}`);
}
