// Build the lookbook from Blender product renders and real WebGL captures.
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { slots, getItem } from './catalog.mjs';
import { roomLooks } from '../study/rooms/catalog.mjs';
const b = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const png = (path) => 'data:image/png;base64,' + readFileSync(path + '.png').toString('base64');
const shot = (name) => png('artifacts/11/' + name);
const themes = [
  ['ink-bamboo', 'Bamboo', 'Bamboo', '#204644'],
  ['ink', 'Plum', 'Plum Blossom', '#993a2f'],
];
mkdirSync('docs/preview', { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const head = `<!doctype html><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;background:#faf6ee;padding:35px 54px;color:#193f39;font:24px Georgia,"Microsoft Yahei",sans-serif;display:flow-root}
 header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #83694166;padding-bottom:18px;margin-bottom:22px}
 i{font:italic 50px Georgia}header span{letter-spacing:.15em;color:#735537}
 main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:50px}
 section{display:grid;grid-template-columns:1fr 230px;align-items:center;position:relative}
 section+section:before{content:"";height:91%;width:1px;background:#83694144;position:absolute;left:-25px}
 article{display:flex;flex-direction:column;gap:16px}
 img{display:block;width:100%}
 h2{margin:0;display:flex;align-items:center;gap:20px;font:normal 38px "STSong","Georgia",serif;letter-spacing:.1em}
 h2 b{width:47px;height:47px;color:#fff8e9;font:normal 25px/47px Georgia;text-align:center;letter-spacing:0;border-radius:3px}
 em{font:italic 28px Georgia;letter-spacing:0}
 article div{background:#e7ded147;border-radius:8px;padding:4px 12px 12px;text-align:center;font-size:20px}
 article img{object-fit:contain;height:209px}
 .figure{align-self:center;mix-blend-mode:darken}
 .scene{border-radius:12px} .land{gap:20px} .land h2{margin-top:15px;font-size:30px}
 </style><header><i>FolioCabin</i>`;
  for (const full of [true, false]) {
    const contents = themes
      .map(([k, name, en, tone]) => {
        const look = roomLooks[k];
        const title = `<h2 style="color:${tone}"><b style="background:${tone}">${look.character}</b>${name} <em>${en}</em></h2>`;
        if (!full) return `<div><img class="scene" src="${shot(k + '-day')}">${title}</div>`;
        const pieces = slots
          .slice(1)
          .map((slot) => {
            const item = getItem(slot, look[slot.key]);
            return `<div><img src="${png('assets/wardrobe/thumbs/' + item.id)}">${item.name}</div>`;
          })
          .join('');
        return `<div>${title}<section><img class="figure" src="${shot('tailoring/' + look.character + '-front')}"><article>${pieces}</article></section></div>`;
      })
      .join('');
    await p.setContent(
      head +
        `<span>Ink & Mist / ${full ? 'Modern Chinese outfits' : 'Room view'}</span></header><main class="${full ? '' : 'land'}">${contents}</main>`,
    );
    await p
      .locator('body')
      .screenshot({ path: 'docs/preview/11-' + (full ? 'ink-wear' : 'ink-pair') + '.png' });
  }
} finally {
  await b.close();
}
