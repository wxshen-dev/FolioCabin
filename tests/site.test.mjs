import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  readdirSync,
  existsSync,
  mkdirSync,
  symlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildSite } from '../tools/site/build.mjs';
import { loadProfile } from '../tools/site/content.mjs';

const read = (f) => readFileSync(f, 'utf8');
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'cabin-site-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const profile = join(dir, 'content'),
    dist = join(dir, 'out');
  cpSync('examples/sound', profile, { recursive: true });
  const json = join(profile, 'site.json'),
    cfg = JSON.parse(read(json));
  return { profile, dir, dist, cfg, write: () => writeFileSync(json, JSON.stringify(cfg)) };
}

test('a minimal preset builds the configured room and accepts independent overrides', (t) => {
  const f = fixture(t);
  f.cfg.studio = { preset: 'garden', character: '06', hair: 'tea', bag: null, top: 'stripe' };
  f.write();
  const { target } = buildSite({ ...f, studio: true, items: '/items/' });
  const text = read(join(target, 'index.html'));
  const s = loadProfile(f.profile).index.studio;
  assert.equal(s.room, 'garden');
  assert.equal(s.hair, 'tea');
  assert.equal(s.pet, 'shiba');
  assert.equal(s.bag, null);
  assert.equal(s.bagPinned, true);
  assert.equal(s.character, '06');
  assert.equal(s.top, 'stripe');
  assert.equal(s.bottom, 'pleats');
  assert.match(text, /id="rooms"/);
  assert.equal(readdirSync(join(target, 'study/cards')).length, 10);
  assert.equal(read(join(target, 'LICENSE')), read('LICENSE'));
  assert.equal(read(join(target, 'study/three-license.txt')), read('node_modules/three/LICENSE'));
});

test('public files come only from references, never a recursive profile copy', (t) => {
  const f = fixture(t);
  writeFileSync(join(f.profile, 'profile.pdf'), 'private');
  writeFileSync(join(f.profile, 'media/secret.webp'), 'private');
  writeFileSync(join(f.profile, 'pages/secret.md'), 'private');
  f.cfg.profile.privateNotes = 'DO_NOT_PUBLISH';
  f.write();
  const { target } = buildSite(f);
  assert.deepEqual(readdirSync(join(target, 'media')).sort(), ['studio.webp', 'wave.webp']);
  for (const name of readdirSync(target, { recursive: true })) {
    assert.doesNotMatch(name, /secret|site\.json|\.pdf|\.md|\.glb|\.map|\.blend/i);
    if (/\.(html|json)$/.test(name)) assert.ok(!read(join(target, name)).includes('DO_NOT_PUBLISH'));
  }
});

test('swap a profile in one output, including its art, language, navigation and leftovers', (t) => {
  const f = fixture(t);
  const { target } = buildSite({ ...f, profile: 'portfolio' });
  const original = readdirSync(target, { recursive: true });
  buildSite(f);
  const nav = JSON.parse(read(join(target, 'navigation.json')));
  assert.equal(nav.lang, 'en');
  assert.equal(nav.navigation[0].href, '/sounds/field/index.html');
  assert.equal(nav.studio.pet, null);
  assert.match(read(join(target, 'index.html')), /Jules Lee/);
  const other = buildSite({ ...f, out: 'fresh' });
  assert.deepEqual(
    readdirSync(target, { recursive: true }).sort(),
    readdirSync(other.target, { recursive: true }).sort(),
  );
  for (const path of original)
    if (!existsSync(join(other.target, path))) assert.ok(!existsSync(join(target, path)));
  assert.throws(() => buildSite({ ...f, out: '../unsafe' }));
  mkdirSync(join(f.dist, 'unrelated'));
  assert.throws(() => buildSite({ ...f, out: 'unrelated' }));
});

test('renaming leaves paths stable, external links do not break previous/next', (t) => {
  const f = fixture(t),
    n = f.cfg.navigation[0];
  n.items.unshift({
    id: 'offsite',
    url: 'https://example.org/',
    date: '2026-02-01',
    summary: 'external',
    title: 'Offsite',
    category: 'Links',
  });
  n.items[1].title = 'New title & <tag>';
  f.cfg.profile.name = 'Q';
  f.cfg.navigation.push({
    type: 'link',
    id: 'more',
    label: 'Elsewhere',
    icon: 'link',
    url: 'https://example.org/',
  });
  f.write();
  const { target } = buildSite({ ...f, base: '/studio/name/' });
  const page = read(join(target, 'field/wind/index.html'));
  assert.match(page, /New title &amp; &lt;tag&gt;/);
  assert.match(page, /rel="next" href="\.\.\/pause\/index\.html"/);
  assert.doesNotMatch(page, /rel="prev"/);
  assert.ok(!existsSync(join(target, 'field/offsite')));
  assert.match(read(join(target, 'navigation.json')), /\/studio\/name\/field\/index.html/);
});

test('invalid profile fails before replacing a good build', (t) => {
  const f = fixture(t),
    { target } = buildSite(f),
    before = read(join(target, 'index.html'));
  const original = structuredClone(f.cfg);
  for (const change of [
    (o) => o.navigation.push(o.navigation[0]),
    (o) => o.navigation[0].items.push(o.navigation[0].items[0]),
    (o) => (o.navigation[0].url = 'https://example.org'),
    (o) => (o.navigation[0].page = '../private.md'),
    (o) => (o.navigation[0].items[1].date = '2024-02-30'),
    (o) => (o.navigation[1].items[0].cover = 'media/../a.png'),
    (o) => (o.profile.art = 'media/not-found.png'),
    (o) => (o.profile.email = 'a@example.org?bcc=person'),
    (o) => (o.profile.links[0].url = 'javascript:alert(1)'),
    (o) => (o.basePath = '//host/'),
    (o) => (o.studio.shoes = 'unknown'),
    (o) => (o.navigation[1].id = '..'),
    (o) => (o.navigation[0].items[1].id = 'con'),
  ]) {
    Object.assign(f.cfg, structuredClone(original));
    change(f.cfg);
    f.write();
    assert.throws(() => buildSite(f), /Check/);
    assert.equal(read(join(target, 'index.html')), before);
  }
});
test('Markdown stays inert, references must resolve and image links cannot leave media', (t) => {
  const f = fixture(t),
    page = join(f.profile, 'pages/wind.md');
  const open = () => loadProfile(f.profile);
  writeFileSync(page, '<script>bad()</script>\n\n**ok** [Home](pages/bio.md)');
  const html = open().pages.find((p) => p.id === 'wind').html;
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<strong>ok<\/strong>/);
  assert.match(html, /\.\.\/\.\.\/bio\/index.html/);
  for (const body of [
    '[a](javascript:alert(1))',
    '[a](data:text/html,abc)',
    '![a](https://example.org/track.png)',
    '[a](pages/nope.md)',
    '![a](../secret.jpg)',
    '[a](//example.org/)',
    '![](media/wave.webp)',
  ]) {
    writeFileSync(page, body);
    assert.throws(open, /Check/);
  }
});
test('reject directory links across the content boundary', (t) => {
  const f = fixture(t);
  const linked = join(f.dir, 'linked');
  mkdirSync(linked);
  cpSync(join(f.profile, 'site.json'), join(linked, 'site.json'));
  symlinkSync(join(f.profile, 'media'), join(linked, 'media'), 'junction');
  assert.throws(() => loadProfile(linked), /missing or symlink/);
});

test('3D uses the public projection for links and icon labels without allowing inline markup', (t) => {
  const f = fixture(t);
  f.cfg.studio.paintings = null;
  f.cfg.studio.bag = null;
  f.cfg.navigation[3] = {
    id: 'outside',
    type: 'link',
    label: '</script><i>',
    icon: 'radio',
    url: 'https://example.org/audio?a=1&b=2',
  };
  f.cfg.profile.privateNotes = 'PRIVATE_CONTENT';
  f.write();
  const { target } = buildSite({ ...f, studio: true, items: '/items/' });
  const text = read(join(target, 'study/index.html'));
  const projection = JSON.parse(read(join(target, 'navigation.json')));
  assert.deepEqual(JSON.parse(text.match(/id="manifest">(.+?)<\/script>/)[1]), projection);
  assert.deepEqual(projection.studio.paintings, []);
  assert.equal(projection.studio.bag, null);
  assert.match(text, /href="https:\/\/example.org\/audio\?a=1&amp;b=2"/);
  assert.doesNotMatch(text, /data-view="cat"|<i>|PRIVATE_CONTENT/);
  assert.match(text, /href="..\/field\/index.html"/);
  assert(!existsSync(join(target, 'study/model.bin')));
  assert(!existsSync(join(target, 'study/offline/model.js')));
  assert(!existsSync(join(target, 'study/closet.html')));
  f.cfg.studio.room = null;
  f.write();
  buildSite({ ...f, studio: true });
  assert(!existsSync(join(target, 'study')));
  assert.doesNotMatch(read(join(target, 'index.html')), /study\/index.html/);
});

test('studio routes share a header, escaped copy and a model-free reading directory', (t) => {
  const f = fixture(t);
  f.cfg.profile.headline = ['The studio', '<second>'];
  f.cfg.profile.roles = ['<role>', 'Writer'];
  f.cfg.navigation[0].teaser = 'A "short" note';
  f.write();
  const { target } = buildSite({ ...f, studio: true, items: '/items/' });
  for (const [file, scene] of [
    ['index.html', 'room'],
    ['desk/index.html', 'computer'],
    ['study/index.html', 'room'],
  ]) {
    const html = read(join(target, file));
    assert(html.includes('data-initial="' + scene + '"'));
    assert(html.includes('&lt;second&gt;') && html.includes('&lt;role&gt;'));
    assert(html.includes('A &quot;short&quot; note'));
    assert.match(html, /id="readMode" href="(\.\.\/)?portfolio\/index.html"/);
  }
  for (const file of ['portfolio/index.html', 'field/index.html', 'field/pause/index.html']) {
    const html = read(join(target, file));
    assert.match(html, /id="studioMode"/);
    assert.doesNotMatch(html, /viewer\.js|model\.js|id="manifest"/);
  }
  f.cfg.profile.headline = ['only one'];
  f.write();
  assert.throws(() => buildSite({ ...f, studio: true }), /headline/);
});

test('invalid scene choices and path conflicts preserve the last working site', (t) => {
  const f = fixture(t),
    opts = { ...f, studio: true, items: '/items/' };
  const { target } = buildSite(opts);
  const before = read(join(target, 'study/index.html'));
  const original = structuredClone(f.cfg);
  for (const patch of [{ room: 'none' }, { pet: 'none' }, { bag: 'invalid' }, { paintings: ['unknown'] }]) {
    f.cfg.studio = { ...original.studio, ...patch };
    f.write();
    assert.throws(() => buildSite(opts), /studio\./);
    assert.equal(read(join(target, 'study/index.html')), before);
  }
  f.cfg.studio = original.studio;
  f.write();
  assert.throws(() => buildSite({ ...opts, items: '//other/' }), /--items/);
  for (let i = 0; i < 3; i++)
    f.cfg.navigation.push({
      type: 'link',
      id: 'extra' + i,
      label: 'Extra',
      icon: 'link',
      url: 'https://example.org/',
    });
  f.write();
  assert.throws(() => buildSite(opts), /eight stickers/);
  f.cfg.navigation.splice(-3);
  for (const route of ['study', 'desk', 'portfolio']) {
    f.cfg.navigation[0].id = route;
    f.write();
    assert.throws(() => buildSite(opts), /study/);
  }
  assert.equal(read(join(target, 'study/index.html')), before);
});
