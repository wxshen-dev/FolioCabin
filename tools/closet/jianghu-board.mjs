// Preserve the studio camera scale and original pixels in the paired elevations.
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const dir = 'artifacts/11/jianghu/';
mkdirSync('docs/preview', { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 1390 } });
  for (const [pose, path] of [
    ['front', 'docs/preview/11-jianghu.png'],
    ['turn', dir + 'turn.png'],
  ]) {
    const figures = ['05', '06'].map(
      (id) =>
        '<img src="data:image/png;base64,' +
        readFileSync(dir + id + '-' + pose + '.png').toString('base64') +
        '">',
    );
    await page.setContent(
      '<style>body{margin:0;display:flex;overflow:hidden}img{flex:none;width:760px;height:1440px;margin:-28px -42.5px 0;clip-path:inset(0 42px)}</style>' +
        figures.join(''),
    );
    await page.screenshot({ path });
  }
} finally {
  await browser.close();
}
