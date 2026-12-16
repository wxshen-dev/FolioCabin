import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { inspectFile, previewServer } from '../tools/release/demo.mjs';

test('demo review rejects an owner profile, local path, drafts and private metadata', () => {
  const page = (s) => inspectFile('work/index.html', Buffer.from(s));
  page('https://github.com/ mailto:mina@example.com');
  for (const s of ['https://github.com/person', 'mailto:test@example.org', 'https://example.org/',
    'https://www.linkedin.com/in/example', 'sourceMappingURL=bundle.map']) assert.throws(() => page(s));
  for (const p of ['../index.html', '.env', 'media/brief.json', 'docs/index.html', 'static/viewer.map'])
    assert.throws(() => inspectFile(p, Buffer.alloc(0)));
  assert.throws(() => inspectFile('study/items/01.bin', gzipSync(['', 'Users', 'example'].join('/'))));
  assert.throws(() => inspectFile('media/a.webp', Buffer.from('RIFF    WEBPEXIF')));
});

test('preview responds only with reviewed bytes', async (t) => {
  const files = new Map([['index.html', Buffer.from('demo')], ['work/index.html', Buffer.from('work')]]);
  const server = previewServer(files);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const home = await fetch(origin + '/?room=forest');
  assert.equal(home.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(await home.text(), 'demo');
  assert.equal(await (await fetch(origin + '/work/')).text(), 'work');
  for (const path of ['/.git/config', '/%2e%2e%2fpackage.json', '/my-portfolio/brief.json'])
    assert.equal((await fetch(origin + path)).status, 404);
  assert.equal((await fetch(origin + '/', { method: 'POST' })).status, 404);
});
