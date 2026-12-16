import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = new URL('.', import.meta.url);
const out = new URL('../../dist/', dir);
async function pack(dir, file) {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('viewer.js', dir))],
    bundle: true,
    write: false,
    target: 'es2022',
    format: 'iife',
    minify: true,
    legalComments: 'inline',
    loader: { '.glb': 'binary', '.png': 'dataurl' },
  });
  const html = await readFile(new URL('index.html', dir), 'utf8');
  const notices = await Promise.all(
    ['LICENSE', 'node_modules/three/LICENSE'].map((path) => readFile(new URL('../../' + path, dir), 'utf8')),
  );
  await mkdir(out, { recursive: true });
  await writeFile(
    new URL(file, out),
    html
      .replace('/* viewer */', () => bundle.outputFiles[0].text)
      .replace('<!-- license -->', () => `<!--\n${notices.join('\n')}\n-->`),
  );
  console.log('Offline viewer built in dist/' + file);
}
if (!process.argv.includes('--closet')) {
  await pack(dir, 'index.html');
  await pack(new URL('../motion/', dir), 'motion.html');
}
const { buildCloset } = await import('../closet/build.mjs');
buildCloset();
