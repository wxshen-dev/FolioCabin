import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { buildSite } from '../tools/site/build.mjs';

export async function roomServer(name) {
  const dist = resolve('.cache', name);
  buildSite({
    profile: 'portfolio',
    out: 'portfolio',
    dist,
    base: '/portfolio/',
    studio: true,
    items: '/items/',
  });
  const types = {
    html: 'text/html; charset=utf-8',
    js: 'text/javascript',
    css: 'text/css',
    woff2: 'font/woff2',
    svg: 'image/svg+xml',
    webp: 'image/webp',
    json: 'application/json',
  };
  const parts = new Map();
  const server = createServer((req, res) => {
    let path = new URL(req.url, 'http://localhost').pathname;
    if (path.endsWith('/')) path += 'index.html';
    try {
      const key = path.match(/^\/items\/([0-9a-z]+)\.bin$/)?.[1];
      if (key) {
        if (!parts.has(key))
          parts.set(key, gzipSync(readFileSync('assets/wardrobe/' + key + '.glb'), { level: 1 }));
        return res.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(parts.get(key));
      }
      if (!/^\/portfolio\/[a-zA-Z0-9_.\/-]+$/.test(path) || path.includes('..')) throw Error();
      res
        .writeHead(200, { 'Content-Type': types[path.split('.').at(-1)] || 'application/octet-stream' })
        .end(readFileSync(join(dist, path)));
    } catch {
      res.writeHead(404).end();
    }
  });
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { browser, server, url: 'http://127.0.0.1:' + server.address().port + '/portfolio/' };
}
