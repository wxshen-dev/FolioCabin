// Keep the orthographic renders at a shared scale. The neck sheet uses the
// original hair on both rows to isolate the change in head placement.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const refine = process.argv.includes('--refine-hair');
const dir = refine ? 'artifacts/10/hair-v2/' : 'artifacts/10/blockout/';
const people = [['02', 'Side twists'], ['04', 'Tapered curls'], refine ? ['06', 'Side part'] : ['05', 'Low bun']];
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 2100 } });
  async function sheet(name, title, sub, head, rows) {
    const photo = (id) =>
      '<img src="data:image/png;base64,' + readFileSync(dir + id + '.png').toString('base64') + '">';
    const body = rows
      .map(
        ([id, desc, ...shots]) =>
          `<aside><b>${id}</b><span>${desc}</span></aside>${shots.map(photo).join('')}`,
      )
      .join('');
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
    body{display:inline-block;margin:0; background:#f8f7f5;color:#2f3736;font:500 26px "Segoe UI",sans-serif}
    header{display:flex;align-items:baseline;margin:0 39px;border-bottom:2px solid #d9d6cf;padding:31px 0 26px;gap:26px}
    h1{font-weight:700;font-size:42px;margin:0;letter-spacing:2px}
    small{font-size:24px;color:#68665e}
    strong{margin-left:auto;font:italic 32px Georgia,serif;color:#6e7873}
    main{display:grid;grid-template-columns:168px repeat(3,520px);padding:0 26px 28px;align-items:stretch}
    label{text-align:center;padding:21px 0 20px;letter-spacing:2px;color:#475651}
    aside{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px}
    b{font:italic 60px Georgia;color:#a36340}
    span{font-weight:600;letter-spacing:1px;font-size:25px}
    .neck b{font:600 30px 'Segoe UI'}
    .neck span{font-size:22px;font-weight:400;color:#555}
    img,aside {border-top:1px solid #dedbd5}
    img{display:block;width:520px; height:506px;object-fit:cover;object-position:top}
    .neck img{height:510px}
    </style><body class="${name}"><header><h1>${title}</h1><small>${sub}</small><strong>FolioCabin</strong></header><main><div></div>${head.map((s) => '<label>' + s + '</label>').join('')}${body}</main></body></html>`);
    await page.locator('body').screenshot({ path: dir + name + '.png' });
  }
  const hair = (...angles) =>
    people.map(([id, label]) => [
      id,
      label,
      ...angles.map((key) => id + '-' + (key === 'before' && id === '02' ? 'after' : key)),
    ]);
  await sheet(
    'hair-views',
    refine ? 'Hair refinement' : 'Hair silhouette',
    'Three clay views  /  Orthographic',
    ['Front', 'Profile', 'Back'],
    hair('front', 'profile', 'rear'),
  );
  await sheet(
    'shape-change',
    'Hair studies',
    'Same pose, clothes and light',
    refine ? ['Previous', 'New front', 'New angle'] : ['Original', 'Silhouette', 'Three-quarter'],
    hair(refine ? 'v1' : 'before', 'front', 'threequarter'),
  );
  await sheet(
    'angles',
    'Profiles',
    'Hairline, around the ear and nape',
    ['Profile', 'Three-quarter', 'Opposite side'],
    hair('profile', 'threequarter', 'opposite'),
  );
  if (!refine)
    await sheet(
      'neck',
      'Head and neck',
      'Same jacket and original hair',
      ['02', '03', '06'],
      [
        ['Before', 'Original', '02-before', '03-before', '06-before'],
        ['After', 'Lowered by 32 mm', '02-after', '03-after', '06-after'],
      ],
    );
} finally {
  await browser.close();
}
