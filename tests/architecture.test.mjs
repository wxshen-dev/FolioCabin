import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { rooms } from '../tools/study/rooms/catalog.mjs';
import { applyTheme, resolveTheme, themes } from '../tools/theme/theme.mjs';
import { css } from '../tools/theme/palettes.mjs';

test('every room resolves to an independent pair of palettes and fixed choices win', () => {
  const paper = new Set();
  for (const { id } of rooms) {
    assert.equal(resolveTheme('auto', id), id);
    assert(themes.includes(id));
    const root = { dataset: { choice: 'auto' } };
    applyTheme(root, id);
    assert.equal(root.dataset.theme, id);
    for (const fixed of themes) {
      root.dataset.choice = fixed;
      applyTheme(root, id);
      assert.equal(root.dataset.theme, fixed);
    }
    for (const suffix of ['', ' body.night']) {
      const line = css
        .split('\n')
        .find((row) => row.startsWith('html[data-theme="' + id + '"]' + suffix + '{'));
      assert(line, id + suffix);
      const entries = Object.fromEntries(
        [...line.matchAll(/--(\w+):#([0-9a-f]{6})/g)].map((m) => m.slice(1)),
      );
      assert.equal(Object.keys(entries).length, 9);
      paper.add(entries.paper);
      const L = (hex) =>
        hex.match(/../g).reduce((sum, pair, i) => {
          const c = parseInt(pair, 16) / 255;
          return (
            sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
          );
        }, 0);
      for (const [bg, fg] of [
        ['paper', 'ink'],
        ['paper', 'sub'],
        ['action', 'contrast'],
      ]) {
        const [a, b] = [entries[bg], entries[fg]].map(L).sort((x, y) => x - y);
        assert((b + 0.05) / (a + 0.05) >= 4.5, id + suffix + ' ' + bg + ' / ' + fg);
      }
    }
  }
  assert.equal(paper.size, rooms.length * 2);
  assert.throws(() => resolveTheme('unknown', 'loft'));
  assert.equal(resolveTheme('auto', undefined), 'study');
});

test('UI, theme and binary transport stay independent of scenes, authoring and pages', () => {
  for (const layer of ['transport', 'theme', 'ui']) {
    const dir = 'tools/' + layer;
    for (const file of readdirSync(dir).filter((f) => /\.(?:m?js|css|ts)$/.test(f))) {
      const source = readFileSync(dir + '/' + file, 'utf8');
      assert.doesNotMatch(source, /(?:from\s*|import\s*\(?\s*|@import\s*)['"]\.\.\//, file);
      assert.doesNotMatch(source, /from\s*['"]three\b/, file);
    }
  }
});

test('studio code uses the public index and shared UI without importing website templates', () => {
  for (const file of readdirSync('tools/study', { recursive: true }).filter((f) =>
    /\.(?:m?js|ts)$/.test(f),
  )) {
    assert.doesNotMatch(
      readFileSync('tools/study/' + file, 'utf8'),
      /(?:from\s*|import\s*\(?\s*)['"](?:\.\.\/)+site\//,
      file,
    );
  }
});
