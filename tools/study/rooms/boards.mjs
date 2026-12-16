// Build the chooser and review sheets from the real preview captures.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { rooms, roomLooks } from './catalog.mjs';
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const dir = 'assets/rooms/cards';
mkdirSync(dir, { recursive: true });
const file = (id, mode) =>
  'data:image/png;base64,' + readFileSync('artifacts/11/' + id + '-' + mode + '.png').toString('base64');
try {
  const page = await browser.newPage({ viewport: { width: 1680, height: 500 } });
  if (process.argv.includes('--cards')) {
    for (const id of Object.keys(roomLooks)) {
      const image = await page.evaluate(
        async (src) => {
          const photo = new Image();
          photo.src = src;
          await photo.decode();
          const c = document.createElement('canvas');
          c.width = 468;
          c.height = 342;
          const ctx = c.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(photo, 0, 0, c.width, c.height);
          return c.toDataURL('image/webp', 0.925).split(',')[1];
        },
        file(id, 'day'),
      );
      writeFileSync(dir + '/' + id + '.webp', Buffer.from(image, 'base64'));
    }
  }
  if (!process.argv.includes('--only-cards'))
    for (const mode of ['day', 'night', 'feature', 'ink']) {
      const originals = rooms.filter(({ id }) => id !== 'ink');
      const inkRoom = mode === 'ink';
      const night = mode === 'night',
        detail = mode === 'feature';
      const pictures = inkRoom
        ? [
            ['day', 'Mountain sun', 'Daylight'],
            ['night', 'River moon', 'Moonlight'],
            ['feature', 'Silk screen', 'Silk screen'],
            ['vista', 'Moon window', 'Moon window'],
          ].map(([k, name, title]) => ({ id: 'ink', k, name, title }))
        : detail
          ? originals.filter((r) => r.detail).flatMap((r) => ['vista', 'feature'].map((k) => ({ ...r, k })))
          : originals.map((r) => ({ ...r, k: mode }));
      const cols = inkRoom ? 2 : detail ? 4 : 3;
      const ink = night ? '#f4eada' : '#214740';
      await page.setContent(`<html lang="en"><style>
   body{margin:0;box-sizing:border-box;padding:28px 36px 23px;color:${ink};background:${night ? '#0f1a2e' : '#faf8f1'};font:21px Georgia, "Microsoft Yahei", sans-serif;display:flow-root}
   header{display:flex;align-items:center;justify-content:space-between;margin:0 0 20px;border-bottom:1px solid ${ink}40;padding-bottom:16px}
   i{font:italic 44px Georgia}main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:20px}
   img{width:100%;border-radius:8px;display:block}
   footer{display:flex;justify-content:space-between;align-items:baseline;margin:11px 7px 0}
   span{font:italic 20px Georgia;opacity:.8}
   </style><header><i>FolioCabin</i>${inkRoom ? 'Ink & Mist' : detail ? 'Window views and details' : night ? 'Six rooms · Night' : 'Six rooms · Day'}</header>
   <main>${pictures.map(({ id, name, title, k, detail: label }) => '<section><img src="' + file(id, k) + '"><footer>' + (detail ? name + ' · ' + (k === 'vista' ? 'Window' : label) : inkRoom ? name : roomLooks[id].character + ' ' + name) + '<span>' + (detail ? '' : title) + '</span></footer></section>').join('')}</main></html>`);
      await page
        .locator('body')
        .screenshot({ path: 'docs/preview/11-' + (mode === 'day' ? 'rooms' : mode) + '.png' });
    }
} finally {
  await browser.close();
}
