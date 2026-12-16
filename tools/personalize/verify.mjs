import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ensure } from '../site/content.mjs';

// Check emitted files before replacing the last good preview. Do not visit
// external destinations or send any contact information to another service.
export function verifyPreview(folder, webOnly) {
  const files = new Set(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name)),
  );
  const requireLocal = (path) => ensure(files.has(join(folder, path)), 'missing output ' + path);
  for (const path of ['index.html', 'desk/index.html', 'portfolio/index.html', 'study/model.bin'])
    requireLocal(path);
  if (!webOnly) requireLocal('study/offline/model.js');
  const nav = JSON.parse(readFileSync(join(folder, 'navigation.json'), 'utf8'));
  for (const link of nav.navigation) if (!link.external) requireLocal(link.href.slice(nav.basePath.length));
  const root = new URL('https://preview.invalid/');
  for (const filename of files) {
    if (!filename.endsWith('.html')) continue;
    const path = filename.slice(folder.length + 1).replaceAll('\\', '/');
    const html = readFileSync(filename, 'utf8');
    for (const [, link] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(?:https:|mailto:|#)/i.test(link)) continue;
      const dest = new URL(link, new URL(path, root));
      ensure(dest.origin === root.origin, 'unexpected destination on ' + path);
      requireLocal(decodeURIComponent(dest.pathname.slice(1)));
    }
  }
}
