import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { slots } from './catalog.mjs';
const dir = 'artifacts/10/';
const b = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const p = await b.newPage({ viewport: { width: 2280, height: 1760 } });
  const photo = (id, key, w) =>
    '<img width="' +
    w +
    '" src="data:image/png;base64,' +
    readFileSync(dir + (id ? id + '-' : '') + key + '.png').toString('base64') +
    '">';
  if (process.argv.includes('--faces')) {
    const cast = [
      ['01', 'Round face · Amber eyes'],
      ['04', 'Square jaw · Strong brows'],
      ['05', 'Long face · Tapered eyes'],
      ['02', 'High cheeks · Arched brow'],
      ['03', 'Oval face · Freckles'],
      ['06', 'Soft chin · Short brows'],
    ];
    const panel = cast
      .map(([id, label]) => {
        const source = readFileSync('.cache/faces/' + id + '-face.png').toString('base64');
        return (
          '<figure><img alt="' +
          id +
          '" src="data:image/png;base64,' +
          source +
          '"><figcaption><b>' +
          id +
          '</b>' +
          label +
          '</figcaption></figure>'
        );
      })
      .join('');
    await p.setContent(`
      <style>
        body{margin:0;padding:36px 38px;display:inline-block;color:#503726;background:#f7f2e9;font:500 26px 'Segoe UI',sans-serif}
        header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:25px}
        em{font:italic 48px Georgia;color:#344d43}
        span{font-size:23px;letter-spacing:2px;color:#765441}
        main{display:grid;grid-template-columns:repeat(3,555px);gap:16px}
        figure{margin:0;background:#fffaf4;overflow:hidden;border-radius:18px}
        img{display:block;width:555px}
        figcaption{padding:19px 0 23px;text-align:center}
        b{font:italic 31px Georgia;color:#a3582d;margin-right:24px}
      </style>
      <header><em>FolioCabin</em><span>Six portraits  /  Same hair · Same outfit · Same lighting</span></header>
      <main>${panel}</main>`);
    const board = await p.locator('body').screenshot({ path: 'artifacts/10.5/faces.png' });
    writeFileSync('docs/preview/10-5-faces.png', board);
  } else if (process.argv.includes('--studio-portraits')) {
    const dir = 'artifacts/controls/';
    await p.setContent(
      '<style>body{margin:0;display:inline-grid;grid-template-columns:repeat(5,450px);background:#faf6ef;color:#493a2f;text-align:center;font:500 24px "Segoe UI"}img{display:block;width:450px}section{padding:18px 0}</style>' +
        slots[0].items
          .filter(({ id }) => id !== '06')
          .map(({ id, name }) => {
            const source = readFileSync(dir + id + '-face.png').toString('base64');
            return (
              '<div><img src="data:image/png;base64,' +
              source +
              '"><section>' +
              id +
              ' ' +
              name +
              '</section></div>'
            );
          })
          .join(''),
    );
    await p.locator('body').screenshot({ path: dir + 'portraits.png' });
  } else if (process.argv.includes('--portraits')) {
    const folder = 'artifacts/10.5/';
    const still = (id, key) =>
      '<img alt="" src="data:image/png;base64,' +
      readFileSync(folder + id + '/' + key + '.png').toString('base64') +
      '">';
    const cast = slots[0].items;
    await p.setViewportSize({ width: 2800, height: 1760 });
    await p.setContent(`
      <style>
        *{box-sizing:border-box}
        body{margin:0;display:inline-block;padding:34px 38px 38px;background:#faf6ef;color:#493a2f;
             font:500 25px "Segoe UI",sans-serif}
        header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px}
        header strong{font:italic 48px Georgia;color:#304c46}
        header span{font-size:21px;color:#836447;letter-spacing:2px}
        main{display:flex;gap:14px}
        article{width:424px}
        section{position:relative;overflow:hidden;height:494px;border-radius:15px 15px 0 0}
        img{position:absolute;left:-373.2px;top:-58px;width:1094.4px}
        footer{display:flex;gap:19px;align-items:center;padding:16px 0 17px}
        b{font:italic 30px Georgia;color:#a35c37}
        aside{height:316px;overflow:hidden;position:relative;border-radius:0 0 15px 15px}
        aside img{top:-369px;left:-558px;width:1440px}
        /* 06 keeps her original wider person camera. Match the crop on the eye line. */
        [data-person="06"] section img{left:-644px;top:-128px;width:1584px}
        [data-person="06"] aside img{left:-918px;top:-475px;width:2088px}
      </style>
      <header><strong>FolioCabin</strong><span>10.5  /  Study · Day  /  Gaze and smile</span></header>
      <main>${cast
        .map(
          ({ id, name }) => `
        <article data-person="${id}">
          <section>${still(id, 'wave')}</section>
          <footer><b>${id}</b>${name}</footer>
          <aside>${still(id, 'smile')}</aside>
        </article>`,
        )
        .join('')}</main>`);
    const board = await p.locator('body').screenshot({ path: folder + 'portraits.png' });
    writeFileSync('docs/preview/10-5-portraits.png', board);
    await p.addStyleTag({
      content: `main{display:grid;grid-template-columns:repeat(3,424px);gap:10px 16px}
                section{border-radius:15px}aside{display:none}footer{padding:10px 0 16px}`,
    });
    await p.locator('header span').evaluate((el) => {
      el.textContent = 'Six characters  /  Study · Day';
    });
    const lineup = await p.locator('body').screenshot({ path: folder + 'cast.png' });
    writeFileSync('docs/preview/10-5-cast.png', lineup);
    await p.setContent(`<style>
      body{display:inline-block;margin:0;background:#faf6ef;color:#344c46;padding:24px;
        font:500 23px "Segoe UI",sans-serif}
      main{display:flex;gap:16px}figure{margin:0;text-align:center}
      section{position:relative;overflow:hidden;width:520px;height:580px;border-radius:16px}
      img{position:absolute;width:1382px;left:-481px;top:-129px}
      figcaption{padding:17px 0 1px;letter-spacing:2px}
      </style><main>${['silver', 'tea']
        .map(
          (id) =>
            `<figure><section>${still('06', id)}</section><figcaption>06 ${id === 'silver' ? 'Silver bob' : 'Tea bob'}</figcaption></figure>`,
        )
        .join('')}</main>`);
    const dyes = await p.locator('body').screenshot({ path: folder + 'fringe.png' });
    writeFileSync('docs/preview/10-5-fringe.png', dyes);
    // Crop only, without repainting the WebGL captures. The top row
    // uses the approved 5 x 450 studio board, independent of rebuilds.
    const people = cast.filter(({ id }) => id !== '06');
    const studio = readFileSync('docs/preview/10-5-studio.png').toString('base64');
    const reference = (id, i) => {
      const high = ['02', '03'].includes(id);
      const scale = 0.855 / ((high ? 1.845 : 1.747) * (450 / 920));
      const left = 189 - (i + 0.5) * 450 * scale;
      const top = 278 - (high ? 536 : 628) * (450 / 920) * scale;
      return `<section><img style="width:${2250 * scale}px;left:${left}px;top:${top}px" src="data:image/png;base64,${studio}"></section>`;
    };
    await p.setContent(`<style>
      body{display:inline-block;margin:0;padding:0 26px 26px;background:#faf6ef;color:#45372f;font:500 23px "Segoe UI",sans-serif}
      main{display:flex;gap:10px}
      section{width:378px;height:436px;position:relative;overflow:hidden;border-radius:12px;background:#f9f4eb}
      img{position:absolute;left:-359.6px;top:-81.1px;width:1026px}
      header{display:flex;align-items:baseline;gap:26px;padding:21px 0 16px}
      strong{font:italic 36px Georgia;color:#304c46}
      span{margin-left:auto;color:#876b51;font-size:21px}
      footer{width:378px;text-align:center;padding:12px 0 18px;font-size:22px;color:#67523e}
      </style>
      <header><strong>FolioCabin</strong>Studio<span>Blender / Standing</span></header>
      <main>${people.map(({ id }, i) => reference(id, i)).join('')}</main>
      <main>${people.map(({ id, name }) => `<footer>${id} ${name}</footer>`).join('')}</main>
      <header><strong>FolioCabin</strong>Room<span>WebGL / Daylight / Waving</span></header>
      <main>${people.map(({ id }) => `<section>${still(id, id === '03' ? 'hoodie' : 'wave')}</section>`).join('')}</main>`);
    // The approved comparison in docs stays fixed as future rooms are built.
    await p.locator('body').screenshot({ path: folder + 'studio-match.png' });
  } else if (process.argv.includes('--silk')) {
    const cols = [
      ['original', 'Final · Silver crop'],
      ['silver', 'Hair study · Silver bob'],
      ['silk', 'Same shape · Black tea'],
    ];
    await p.setContent(
      '<style>body{margin:0;background:#f9f5ed;display:inline-flex;text-align:center;font:500 24px "Segoe UI";color:#305049}img{display:block}section{padding-bottom:32px}</style>' +
        cols.map(([key, label]) => '<section>' + photo('06', key, 632) + label + '</section>').join(''),
    );
    await p.locator('body').screenshot({ path: dir + '06-study.png' });
  } else if (process.argv.includes('--rooms')) {
    const people = slots[0].items;
    for (const room of ['study', 'orbital']) {
      const views = [
        ['Typing', 'Typing'],
        ['Greeting', 'Waving'],
        ['Drink', 'Coffee'],
      ].flatMap(([a, label]) =>
        [
          ['day', 'Day'],
          ['night', 'Evening'],
        ].map(([light, title]) => [a + '-' + light, label + ' · ' + title]),
      );
      await p.setContent(
        '<style>body{background:#f8f5ef;margin:0;display:inline-grid;grid-template-columns:80px repeat(6,328px);gap:5px;font:500 21px "Segoe UI";text-align:center;color:#244b44}section{height:245px;overflow:hidden;position:relative}img{position:absolute;left:-144px;top:-42px}b{font:bold 25px Georgia;color:#985734;align-self:center}header{padding:20px 0}</style><header>' +
          (room === 'study' ? 'Study' : 'Orbit') +
          '</header>' +
          views.map(([, s]) => '<header>' + s + '</header>').join('') +
          people
            .map(
              ({ id }) =>
                '<b>' +
                id +
                '</b>' +
                views
                  .map(([key]) => '<section>' + photo('rooms/' + id + '-' + room, key, 600) + '</section>')
                  .join(''),
            )
            .join(''),
      );
      await p.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
      await p.locator('body').screenshot({ path: dir + room + '-review.png' });
    }
  } else if (process.argv.includes('--hair')) {
    const stages = [
      ['cap', 'Base and hairline'],
      ['mass', 'Locks and silhouette'],
      ['loops', 'Flow topology'],
      ['finish', 'Wisps, color and sheen'],
    ];
    await p.setContent(
      '<style>body{display:inline-flex;margin:0;background:#faf6ee;color:#234c45;font:600 22px "Segoe UI";text-align:center}section{padding-bottom:24px}b{font:600 21px Georgia;color:#aa5e3a;margin-right:14px}img{display:block;margin-bottom:22px}</style>' +
        stages
          .map(
            ([key, name], i) =>
              '<section>' + photo('', key, 446) + '<b>0' + (i + 1) + '</b>' + name + '</section>',
          )
          .join(''),
    );
    await p.locator('body').screenshot({ path: dir + 'hair-process.png' });
  } else
    for (const [name, cols, keys, w] of [
      ['same-outfit', 3, ['matched'], 750],
      ['lineup', 6, ['look'], 294],
      ['portraits', 3, ['face'], 458],
      ['hair', 1, ['face', 'side', 'back'], 334],
    ]) {
      const people = slots[0].items.filter((x) => name !== 'hair' || !['01', '03'].includes(x.id));
      const html =
        '<style>body{display:inline-grid;background:#faf6ef;margin:0;grid-template-columns:repeat(' +
        cols +
        ',auto);font:600 19px "Segoe UI";color:#374e48}div{text-align:center;padding:10px 0 20px}img{display:inline-block;vertical-align:middle}b{color:#975638;padding-right:12px}</style>' +
        people
          .map(
            ({ id, name }) =>
              '<section>' +
              keys.map((k) => photo(id, k, w)).join('') +
              '<div><b>' +
              id +
              '</b>' +
              name +
              '</div></section>',
          )
          .join('');
      await p.setContent(html);
      await p.locator('body').screenshot({ path: dir + name + '.png' });
    }
} finally {
  await b.close();
}
