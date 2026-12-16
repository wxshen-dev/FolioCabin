// Create the public documentation gallery from the English browser checks.
import { chromium } from 'playwright-core';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { rooms } from '../study/rooms/catalog.mjs';
import { slots } from '../closet/catalog.mjs';

// The GitHub reading copy uses only the public fixture, never a personal build.
function samplePortfolio() {
  const { name, role, intro, workIntro, projects, about, sections } = JSON.parse(
    readFileSync('examples/first/brief.json', 'utf8'),
  );
  const nav = ['Work', 'About', ...sections.map((s) => s.label)]
    .map((label) => `[${label}](#${label.toLowerCase()})`)
    .join(' · ');
  const blocks = [
    '# ' + name,
    '**' + role + '** · Fictional sample portfolio',
    intro,
    nav,
    '[![The Ink & Mist portfolio homepage](../../docs/preview/first.png)](../../README.md#try-it-locally)',
    '## Work',
    workIntro,
    projects.map((p) => `[${p.title}](#${p.id})`).join(' · '),
    ...projects.flatMap((p) => [
      '### ' + p.title,
      '*' + [p.category, p.date].filter(Boolean).join(' · ') + '*',
      p.body.replace(/^## /gm, '#### '),
    ]),
    '## About',
    about,
    ...sections.flatMap((s) => ['## ' + s.label, s.body.replace(/^## /gm, '### ')]),
    '---',
    '[Sample resume](resume.md) · [Editable brief](brief.json) · [Try the 3D studio locally](../../README.md#try-it-locally)',
  ];
  writeFileSync('examples/first/README.md', blocks.join('\n\n') + '\n');
}

const folder = 'docs/preview/';
const captures = 'artifacts/12/themes/';
const png = (path) => 'data:image/png;base64,' + readFileSync(path + '.png').toString('base64');
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const page = await browser.newPage({ viewport: { width: 1680, height: 440 } });
  async function sheet(name, columns, tiles) {
    await page.setContent(`<!doctype html><html lang="en"><style>
 *{box-sizing:border-box}body{display:grid;grid-template-columns:repeat(${columns},1fr);margin:0;background:#f8f5ee;color:#283a32;gap:24px;padding:32px}
 figure{margin:0;min-width:0}img{display:block;width:100%;border-radius:5px}
 figcaption{font:italic 25px Georgia;display:flex;align-items:baseline;gap:16px;margin:13px 0 6px}
 span{font:15px Arial;letter-spacing:.12em;color:#946449}
 .cast img{aspect-ratio:1;object-fit:contain}
 </style><body class="${name}">${tiles.map(({ title, src }, i) => `<figure><img alt="" src="${src}"><figcaption><span>${String(i + 1).padStart(2, '0')}</span>${title}</figcaption></figure>`).join('')}</body></html>`);
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await page.locator('body').screenshot({ path: folder + name + '.png' });
  }
  if (!process.argv.includes('--portfolio')) {
    await sheet(
      'rooms',
      2,
      [...rooms, { id: 'orbital-night', title: 'Orbital Lab · After dark' }].map(({ id, title }) => ({
        title,
        src: png(captures + id),
      })),
    );
    await sheet(
      'cast',
      6,
      slots
        .find((s) => s.key === 'person')
        .items.map(({ id, name }) => ({ title: name, src: png('assets/wardrobe/thumbs/' + id) })),
    );
  }
  copyFileSync('artifacts/first/home.png', folder + 'first.png');
  // Keep phone articles at their native density and omit repeated navigation.
  for (const [shot, name] of [
    ['desk', 'desk.webp'],
    ['work-390', 'books.png'],
    ['tide-tables-390', 'field-guide.png'],
    ['experience-390', 'press.png'],
  ]) {
    const data = await page.evaluate(
      async ({ src, desk }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        const scale = img.width / 390;
        canvas.height = desk ? img.height : Math.round(620 * scale);
        const context = canvas.getContext('2d');
        context.drawImage(img, 0, desk ? 0 : -Math.round(150 * scale));
        return canvas.toDataURL(desk ? 'image/webp' : 'image/png', 0.92).split(',')[1];
      },
      { src: png('artifacts/first/' + shot), desk: shot === 'desk' },
    );
    writeFileSync(folder + name, Buffer.from(data, 'base64'));
  }
  samplePortfolio();
} finally {
  await browser.close();
}
