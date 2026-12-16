import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildSite } from '../site/build.mjs';

const fixed = new Set([
  'index.html', 'LICENSE', 'navigation.json', 'static/mark.svg', 'static/portfolio.css',
  'static/theme.css', 'static/navigation.js', 'static/enhance.js', 'study/study.css',
  'study/viewer.js', 'study/three-license.txt', 'study/index.html', 'desk/index.html',
  'portfolio/index.html',
]);
const variable = [
  /^(?:about|contact|experience|notes|work|toolkit)(?:\/[a-z0-9-]+)?\/index\.html$/,
  /^(?:media|study\/(?:cards|views))\/[a-z0-9-]+\.webp$/,
  /^study\/items\/[a-z0-9-]+\.bin$/,
];
const destinations = new Set([
  'https://github.com/', 'https://www.linkedin.com/', 'mailto:mina@example.com',
  'http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xhtml',
]);

export function inspectFile(name, bytes) {
  assert(fixed.has(name) || variable.some((rule) => rule.test(name)), 'Unexpected demo file ' + name);
  if (name.endsWith('.webp')) {
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert(!bytes.includes('EXIF') && !bytes.includes('XMP '), 'Review metadata in ' + name);
    return;
  }
  const binary = name.endsWith('.bin');
  if (binary) bytes = gunzipSync(bytes);
  for (const folder of ['Users', 'home', '.codex']) {
    for (const slash of ['/', '\\'])
      assert(!bytes.includes(slash + folder + slash), 'Local path in ' + name);
  }
  if (binary) return;
  const text = bytes.toString();
  assert(!/\p{Script=Han}|sourceMappingURL=|-----BEGIN [A-Z ]*PRIVATE KEY-----/u.test(text), 'Review ' + name);
  for (const url of text.match(/(?:https?:\/\/|mailto:)[^"'<>\s)]+/gi) ?? [])
    assert(destinations.has(url), 'Unapproved destination in ' + name);
  for (const email of text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? [])
    assert.equal(email === 'mina@example.com', true, 'Unexpected contact in ' + name);
}

// Keep the exact bytes we reviewed. Neither a later file change nor a URL
// supplied to the preview server can redirect a read to the working directory.
export function readDemo(folder) {
  const files = new Map();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    assert(!entry.isSymbolicLink(), 'Unexpected demo link');
    if (entry.isDirectory()) continue;
    const file = join(entry.parentPath, entry.name);
    const name = relative(folder, file).split(sep).join('/');
    if (name === '.foliocabin-output') continue;
    const bytes = readFileSync(file);
    inspectFile(name, bytes);
    files.set(name, bytes);
  }
  for (const name of fixed) assert(files.has(name), 'Missing ' + name);
  for (const id of ['01', '02', '03', '04', '05', '06'])
    assert(files.has('study/items/' + id + '.bin'), 'Missing character ' + id);
  for (const id of ['study', 'forest', 'garden', 'ink', 'loft', 'nordic', 'orbital'])
    assert(files.has('study/cards/' + id + '.webp'), 'Missing room ' + id);
  assert(files.get('index.html').includes('Mina Lin'), 'Use the fictional studio');
  return files;
}

const types = {
  '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webp': 'image/webp', '.html': 'text/html',
  '.bin': 'application/octet-stream',
};

export function previewServer(files) {
  return createServer((req, res) => {
    const path = req.url.split('?')[0].slice(1);
    const name = path.endsWith('/') || !path ? path + 'index.html' : path;
    const bytes = files.get(name);
    if (!['GET', 'HEAD'].includes(req.method) || !bytes) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type': types[extname(name)] ?? 'text/plain',
      'Content-Length': bytes.length,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    });
    res.end(bytes);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const profile = fileURLToPath(new URL('../../portfolio/', import.meta.url));
  assert.equal(JSON.parse(readFileSync(join(profile, 'site.json'))).demo, true);
  let files;
  buildSite({
    out: 'demo', profile, studio: true, webOnly: true, items: 'bundled',
    base: process.env.FOLIOCABIN_DEMO_BASE,
    verify: (folder) => { files = readDemo(folder); },
  });
  console.log(`Verified ${files.size} public files in dist/demo/`);
  if (process.argv.includes('--serve')) {
    const server = previewServer(files);
    server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
      console.log(`Open http://127.0.0.1:${server.address().port}/ · Ctrl+C to stop`);
    });
  }
}
