import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadBrief, compileBrief } from '../tools/personalize/brief.mjs';
import { personalize } from '../tools/personalize/build.mjs';
import { buildSite } from '../tools/site/build.mjs';
import { verifyPreview } from '../tools/personalize/verify.mjs';
import { rooms } from '../tools/study/rooms/catalog.mjs';

const basic = { name: 'Rue Ellis', role: 'Illustrator', intro: 'I draw plants.' };
const patch = (extra) => compileBrief('.', undefined, { ...basic, ...extra });
function fixture(t) {
  const profile = mkdtempSync(join(tmpdir(), 'folio-brief-'));
  t.after(() => rmSync(profile, { force: true, recursive: true }));
  const dist = join(profile, 'build');
  const write = (value) => writeFileSync(join(profile, 'brief.json'), JSON.stringify({ ...basic, ...value }));
  write({});
  return { profile, dist, write };
}
test('minimal resume needs no public contact, portrait, dates, projects or guessed work history', () => {
  const site = patch({});
  assert.deepEqual(
    site.sections.map((s) => s.id),
    ['about'],
  );
  assert.equal(site.media.size, 0);
  assert.equal(site.profile.email, undefined);
  assert.equal(site.index.studio.room, 'study');
  assert(!JSON.stringify(site.index).includes(basic.name));
  assert.equal(site.demo, false);
});
test('only approved service URLs become social stickers, and a full lid keeps the links page', () => {
  const publicLinks = [
    { label: 'Code', url: 'https://github.com/' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
  ];
  const direct = patch({ publicLinks });
  assert.deepEqual(
    direct.index.navigation.filter((s) => s.external).map((s) => [s.icon, s.href]),
    [
      ['github', publicLinks[0].url],
      ['linkedin', publicLinks[1].url],
    ],
  );
  const misleading = patch({ publicLinks: [{ label: 'GitHub', url: 'https://github.com.example.org/' }] });
  assert.equal(
    misleading.index.navigation.some((s) => s.external),
    false,
  );
  assert.equal(misleading.sections.at(-1).id, 'contact');
  const sections = Array.from({ length: 7 }, (_, i) => ({
    id: 'topic-' + i,
    label: 'Topic ' + i,
    body: 'Details.',
  }));
  const full = patch({ sections, publicLinks });
  assert.equal(full.index.navigation.length, 8);
  assert.equal(full.sections.at(-1).id, 'contact');
  assert.deepEqual(full.profile.links, publicLinks);
  const mixed = patch({ publicLinks, publicEmail: 'rue@example.org', about: 'I draw plants.' });
  assert.deepEqual(
    mixed.sections.map((s) => s.id),
    ['about', 'contact', 'github', 'linkedin'],
  );
});
test('a style edit keeps the personal pages and does not silently override an explicit outfit', () => {
  for (const { id } of rooms) {
    const site = patch({
      studio: { preset: 'ink-crane', room: id, character: '01', hair: 'wave', pet: null, bag: null },
    });
    const s = site.index.studio;
    assert.equal(s.character, '01');
    assert.equal(s.room, id);
    assert.equal(s.hair, 'wave');
    assert.equal(s.pet, null);
    assert.equal(s.bottom, 'crane');
    assert.equal(site.profile.name, basic.name);
  }
});
test('brief rejects private, misspelled and unsafe fields and preserves the existing profile contracts', () => {
  for (const o of [
    { phone: 'omitted' },
    { resume: 'private.pdf' },
    { intro: 'Write to private@example.org' },
    { about: '[bad](javascript:alert(1))' },
    { studio: { costume: 'linen' } },
    { studio: { room: null } },
    { studio: { character: '99' } },
    { studio: { preset: 'moon' } },
    { publicEmail: 'bad' },
    { publicLinks: [{ label: 'Portfolio', url: 'http://example.org/' }] },
    { publicLinks: [{ label: 'A', url: 'https://example.org/', privateNotes: 'skip' }] },
    { projects: [{ id: 'bird', title: 'Bird', summary: 'Test', date: '2026-02-29' }] },
    { projects: [{ id: 'bird', title: 'Bird', summary: 'Test', date: '2026-13' }] },
    {
      sections: [
        { id: 'a', label: 'A', body: 'First' },
        { id: 'a', label: 'A', body: 'Second' },
      ],
    },
    {
      sections: Array.from({ length: 9 }, (_, i) => ({ id: 'part-' + i, label: 'Part ' + i, body: 'Text' })),
    },
  ])
    assert.throws(() => patch(o));
});
test('a real brief builds an isolated preview and hosting folder and retains only approved assets', (t) => {
  const { profile, dist, write } = fixture(t);
  const project = { id: 'fern', title: 'Fern', summary: 'Field sketches.' };
  writeFileSync(join(profile, 'original.pdf'), 'private source');
  mkdirSync(join(profile, 'media'));
  copyFileSync('assets/rooms/cards/forest.webp', join(profile, 'media', 'studio.webp'));
  writeFileSync(join(profile, 'media', 'unlisted.png'), 'private');
  write({
    studio: { preset: 'forest', pet: null },
    projects: [
      project,
      {
        ...project,
        id: 'leaves',
        title: 'Leaves',
        date: '2024-06',
        cover: 'media/studio.webp',
        alt: 'A forest study',
        body: 'A study of paper.',
      },
    ],
    publicLinks: [{ label: 'My gallery', url: 'https://example.org/art' }],
  });
  const { target } = personalize({ profile, dist });
  const html = (path) => readFileSync(join(target, path, 'index.html'), 'utf8');
  const page = html('work/fern');
  assert(!page.includes('<time>'));
  assert.match(html('work/leaves'), /<time>2024-06<\/time>/);
  assert.match(html('work'), /project-text/);
  assert.match(html('contact'), /My gallery/);
  assert.doesNotMatch(html('contact'), /mailto:|undefined/);
  assert.deepEqual(readdirSync(join(target, 'media')), ['studio.webp']);
  assert(!existsSync(join(target, 'brief.json')));
  assert(!existsSync(join(target, 'original.pdf')));
  assert(existsSync(join(target, 'study/offline/model.js')));
  assert(!existsSync(join(dist, 'site')));
  const before = html('');
  assert.doesNotMatch(before, /Mina Lin|Jun Park|Jules Lee|Fictional demo/);
  write({ about: '[unsafe](file:///private)' });
  assert.throws(() => personalize({ profile, dist }));
  assert.equal(html(''), before);
  write({ publicEmail: 'rue@example.org' });
  const web = personalize({ profile, dist, base: '/rue/', webOnly: true }).target;
  assert(!existsSync(join(web, 'study/offline')));
  assert(!existsSync(join(web, 'work')));
  assert.match(readFileSync(join(web, 'contact/index.html'), 'utf8'), /mailto:rue@example.org/);
  assert.match(readFileSync(join(web, 'navigation.json'), 'utf8'), /\/rue\/about\//);
  assert.equal(html(''), before);
});
test('plain HTML can render an illustration-free profile, undated work and links only', (t) => {
  const { profile, dist, write } = fixture(t);
  write({
    projects: [{ id: 'moss', title: 'Moss', summary: 'A green study.' }],
    publicLinks: [{ label: 'Art', url: 'https://example.org' }],
  });
  const { target } = buildSite({ profile, dist, readProfile: loadBrief });
  for (const p of ['', 'work', 'work/moss', 'contact'])
    assert.doesNotMatch(readFileSync(join(target, p, 'index.html'), 'utf8'), /undefined|mailto:|<time/);
  assert.throws(() => verifyPreview(target, false));
});
test('the fictional first build exercises the same authoring path', () => {
  const s = loadBrief('examples/first', undefined, true);
  assert(s.demo);
  assert.equal(s.pages.length, 7);
  assert.equal(s.index.studio.hair, 'tea');
  assert.equal(s.index.studio.bottom, 'crane');
  assert.deepEqual(
    s.index.navigation.map((x) => x.label),
    ['Work', 'About', 'Experience', 'Education', 'Skills', 'GitHub', 'LinkedIn'],
  );
  assert.equal(s.sections[0].items[0].date, '2025');
  assert.equal(s.sections[0].items[1].date, undefined);
});
