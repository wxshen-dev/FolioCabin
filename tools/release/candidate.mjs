import { packItems } from '../transport/pack.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

// A temporary Git object store keeps the user's history and index untouched.
// Include new project files before the very first commit, but never the preview checkout.
const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
const pkg = JSON.parse(readFileSync('package.json'));
assert(pkg.private && /^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(pkg.version));
const stem = 'FolioCabin-' + pkg.version;
const output = resolve('artifacts/12', pkg.version);
const zip = join(output, stem + '.zip');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const previews = new Set([
  'social-preview.png',
  'cast.png',
  'first.png',
  'desk.webp',
  'books.png',
  'field-guide.png',
  'press.png',
  'tour.mp4',
  'room-loop.webp',
  'room-loop.gif',
  'room-loop.svg',
]);
const top = new Set([
  '.gitignore',
  '.gitattributes',
  'CHANGELOG.md',
  '.github/workflows/ci.yml',
  '.github/workflows/pages.yml',
  'package.json',
  'package-lock.json',
  'README.md',
  'LICENSE',
  ...Array.from(previews, (name) => 'docs/preview/' + name),
  'AGENTS.md',
  '.github/ISSUE_TEMPLATE/bug.md',
  '.github/ISSUE_TEMPLATE/idea.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  'CONTRIBUTING.md',
  'ASSET_MANIFEST.md',
  'docs/ai-customization.md',
  'docs/architecture.md',
  'docs/asset-standard.md',
]);
const formats = {
  assets: /\.(?:glb|json|webp|png)$/,
  tools: /\.(?:mjs|js|ts|py|svg|css|html)$/,
  tests: /\.(?:mjs|js)$/,
  portfolio: /\.(?:md|webp|json)$/,
  examples: /\.(?:md|webp|json)$/,
};
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const paths = git('ls-files', '--cached', '--others', '--exclude-standard', '-z')
  .split('\0')
  .filter(Boolean)
  .sort();
// In the compact checkout the restored copies are deliberately ignored by Git.
const packedIndex = 'assets/packed/index.json';
const restored = existsSync(packedIndex) ? JSON.parse(readFileSync(packedIndex, 'utf8')) : [];
for (const { file } of restored) {
  assert(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.glb$/.test(file));
  if (!paths.includes('assets/' + file)) paths.push('assets/' + file);
}
paths.sort();
const selected = new Map();
for (const path of paths) {
  if (path.startsWith('docs/preview/'))
    assert(previews.has(path.slice('docs/preview/'.length)), 'Unreviewed media ' + path);
  if (path.startsWith('assets/packed/')) continue;
  const parts = path.split('/');
  assert(top.has(path) || Object.hasOwn(formats, parts[0]), 'Review unexpected source ' + path);
  assert(
    top.has(path) || (formats[parts[0]]?.test(path) && parts.every((p) => !p.startsWith('.'))),
    'Review unexpected file ' + path,
  );
  let cursor = root;
  for (const part of parts) {
    cursor = join(cursor, part);
    assert(!lstatSync(cursor).isSymbolicLink(), 'Link in ' + path);
  }
  const bytes = readFileSync(path);
  if (path === 'docs/preview/social-preview.png')
    assert(
      bytes.length < 1_000_000 && bytes.toString('ascii', 1, 4) === 'PNG' &&
      bytes.readUInt32BE(16) === 1280 && bytes.readUInt32BE(20) === 640,
      'Review the social preview dimensions and size',
    );
  if (path === 'docs/preview/tour.mp4')
    assert(bytes.length < 10_000_000 && bytes.toString('ascii', 4, 8) === 'ftyp', 'Review the GitHub video');
  if (path === 'docs/preview/room-loop.gif')
    assert(bytes.length < 5_000_000 && bytes.includes('NETSCAPE2.0'), 'Review the looping GIF');
  if (path === 'docs/preview/room-loop.webp')
    assert(
      bytes.length < 5_000_000 && bytes.includes('ANIM') && bytes.includes('ANMF'),
      'Review the animated WebP',
    );
  const han = /\p{Script=Han}/u;
  assert(!han.test(path), 'Review filename ' + path);
  if (path.endsWith('.glb'))
    assert(
      !han.test(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))),
      'Review model metadata ' + path,
    );
  // Blender can stamp the absolute project filename into PNG tEXt chunks.
  // Scan the original bytes, including model metadata and packed textures.
  for (const marker of ['Users', 'home', '.codex'].flatMap((folder) =>
    ['\\', '/'].map((sep) => sep + folder + sep),
  )) {
    assert(!bytes.includes(marker), 'Private local path in ' + path);
  }
  if (!/\.(?:png|jpg|webp|glb|mp4|gif)$/.test(path)) {
    const text = bytes.toString();
    assert(!han.test(text), 'Review English copy in ' + path);
    assert(
      !/(?:[a-z]:[\\/]users[\\/]|\/(?:Users|home)\/[\w.-]+\/|-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[a-z0-9]{30,}|[a-z0-9.-]+\.chatgpt\.site\b)/i.test(
        text,
      ),
      'Review private reference in ' + path,
    );
  }
  selected.set(path, bytes);
}
const files = new Set(selected.keys());
for (const path of top) assert(files.has(path), 'Missing ' + path);
// A restored GLB can exist locally even when its directory is absent from GitHub.
const published = new Set([...files].filter((path) => !path.endsWith('.glb')));
published.add(packedIndex);
for (const path of published) {
  if (!path.endsWith('.md') || /^(portfolio|examples\/[^/]+\/pages)\//.test(path)) continue;
  const prose = readFileSync(path, 'utf8')
    .replace(/```[^]*?```/g, '')
    .replace(/`[^`\n]+`/g, '');
  for (const [, rel] of prose.matchAll(/(?:\]\(|(?:src|href|srcset)=")([^)"\s#]+)/g)) {
    if (/^https?:/.test(rel)) continue;
    const target = posix.join(posix.dirname(path), rel);
    assert(
      published.has(target) || [...published].some((f) => f.startsWith(target.replace(/\/$/, '') + '/')),
      path + ' links to missing ' + rel,
    );
  }
}
for (const [dir, email] of [
  ['portfolio', 'mina@example.com'],
  ['examples/sound', 'jules@example.org'],
  ['examples/river', 'lan@example.org'],
]) {
  const data = JSON.parse(readFileSync(dir + '/site.json'));
  assert(data.demo === true && data.profile.email === email, dir + ' must contain the fictional demo');
}
// The public examples intentionally have no owner accounts. Keep individual
// profile paths, tracking parameters and unreviewed destinations out of releases.
const demoLinks = new Set([
  'https://github.com/',
  'https://www.linkedin.com/',
  'https://commons.wikimedia.org/wiki/Category:Sound',
]);
const demoEmails = new Set(['mina@example.com', 'jules@example.org', 'lan@example.org']);
for (const [path, bytes] of selected) {
  if (!/^(examples|portfolio)\/.*\.(?:json|md)$/.test(path)) continue;
  const copy = bytes.toString();
  for (const url of copy.match(/https?:\/\/[^\s"'<>)]+/gi) ?? [])
    assert(demoLinks.has(url), 'Review demo link in ' + path);
  for (const email of copy.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? [])
    assert(demoEmails.has(email), 'Review demo email in ' + path);
}
const example = JSON.parse(selected.get('examples/first/brief.json'));
assert(example.name === 'Jun Park' && !example.publicEmail, 'Use the fictional example brief');
mkdirSync(output, { recursive: true });
const db = mkdtempSync(join(tmpdir(), 'fc-objects-'));
try {
  const stage = join(db, 'source');
  const gitDir = join(db, 'objects');
  mkdirSync(stage);
  git('init', '--quiet', '--bare', gitDir);
  const entries = [];
  function put(path, bytes) {
    const dest = join(stage, path);
    mkdirSync(join(dest, '..'), { recursive: true });
    writeFileSync(dest, bytes);
    entries.push({ path, size: bytes.length, sha256: sha(bytes) });
  }
  const marker = '# Generated by FolioCabin restore';
  const ignore = selected.get('.gitignore').toString().split(marker)[0].trimEnd();
  const glbs = [...files].filter((p) => p.endsWith('.glb'));
  selected.set('.gitignore', Buffer.from([ignore, '', marker, ...glbs.map((p) => '/' + p), ''].join('\n')));
  const models = [],
    byHash = {};
  for (const [path, bytes] of selected) {
    if (!path.endsWith('.glb')) {
      put(path, bytes);
      continue;
    }
    const sha256 = sha(bytes);
    models.push({ file: path.slice('assets/'.length), sha256 });
    byHash[sha256] = bytes;
  }
  assert(models.length, 'Run npm ci to restore the models before packing.');
  packItems(byHash, (id, bytes) => put('assets/packed/' + id + '.gz', bytes));
  put('assets/packed/index.json', Buffer.from(JSON.stringify(models, null, 2) + '\n'));
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const archiveFiles = entries.map((e) => e.path);
  const args = [
    '--git-dir=' + gitDir,
    '--work-tree=' + stage,
    '-c',
    'core.autocrlf=false',
    '-c',
    'core.filemode=false',
  ];
  execFileSync('git', [...args, 'add', '--force', '--pathspec-from-file=-', '--pathspec-file-nul'], {
    cwd: stage,
    input: archiveFiles.join('\0') + '\0',
  });
  const tree = git(...args, 'write-tree').trim();
  assert.deepEqual(
    git(...args, 'ls-tree', '-r', '--name-only', '-z', tree)
      .split('\0')
      .filter(Boolean)
      .sort(),
    archiveFiles,
  );
  git(
    ...args,
    'archive',
    '--format=zip',
    '-6',
    '--mtime=2026-12-16T00:00:00Z',
    '--prefix=' + stem + '/',
    '-o',
    zip,
    tree,
  );
  const digest = sha(readFileSync(zip));
  const report = {
    archive: basename(zip),
    sha256: digest,
    bytes: lstatSync(zip).size,
    tree,
    files: entries,
    models,
  };
  writeFileSync(zip + '.sha256', digest + '  ' + basename(zip) + '\n');
  writeFileSync(join(output, 'inventory.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.archive, entries.length, 'files', report.bytes, 'bytes', digest);
  if (process.argv.includes('--checkout')) {
    const checkout = mkdtempSync(join(tmpdir(), 'foliocabin-rc-'));
    git(...args, 'checkout-index', '--all', '--prefix=' + checkout.replaceAll('\\', '/') + '/');
    for (const entry of entries)
      assert.equal(sha(readFileSync(join(checkout, entry.path))), entry.sha256, entry.path);
    console.log('Clean checkout:', checkout);
  }
} finally {
  rmSync(db, { recursive: true, force: true });
}
