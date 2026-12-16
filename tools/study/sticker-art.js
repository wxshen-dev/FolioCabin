import { githubMark, linkedInMark } from '../ui/icons.mjs';
import { paper } from './paint.js';

const ink = '#432530',
  cream = '#fff8e0',
  gold = '#ffbd46',
  jade = '#459787',
  coral = '#e56a4b',
  blue = '#436e91';
function illustration(c, icon, who, hairId) {
  function path(d, color, stroke = ink, width = 5) {
    const p = new Path2D(d);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }
  function rect(x, y, w, h, r, color, line = ink, width = 5) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill(p);
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke(p);
    }
  }
  function circle(x, y, r, color, line = ink, width = 5) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke();
    }
  }
  function wash(top, bottom, y = -54, end = 50) {
    const color = c.createLinearGradient(0, y, 0, end);
    color.addColorStop(0, top);
    color.addColorStop(1, bottom);
    return color;
  }
  c.lineCap = c.lineJoin = 'round';
  c.rotate(icon === 'mail' ? 0.078 : -0.09);
  if (icon === 'github' || icon === 'linkedin') {
    const github = icon === 'github';
    c.rotate(0.09);
    if (!github) rect(-72, -77, 144, 144, 21, wash('#278ac0', '#005889'), '#142c4c', 7);
    c.save();
    c.translate(-73, -77);
    c.scale(146 / 24, 146 / 24);
    path(github ? githubMark : linkedInMark, github ? '#1f1b2a' : '#fffdf4', null);
    c.restore();
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 84, side * (github ? -1 : 1) * 37);
      path('M-14 0Q-2 -3 0 -17Q2 -3 14 0Q3 3 0 17Q-3 3 -14 0', gold, null);
      c.restore();
    }
  } else if (icon === 'code') {
    c.rotate(0.085);
    rect(-111, -68, 222, 137, 16, wash('#ffe9aa', '#d68a4f'), '#733923', 7);
    rect(-98, -55, 196, 109, 8, wash('#244a61', '#1c142d'), ink, 5);
    path('M-132 53H132L116 70H-115Z', '#efa642', '#673026');
    path('M-110 59H110', null, '#fff1ae', 4);
    path('M-32 -23L-62 1L-32 25M32 -23L62 1L32 25M7 -34L-8 32', null, '#a1e0df', 15);
    path('M-85 -38H-31', null, '#628894', 5);
  } else if (icon === 'atom') {
    c.rotate(0.1);
    for (const angle of [0.2, 1.245, 2.29]) {
      c.save();
      c.rotate(angle);
      c.beginPath();
      c.ellipse(0, 0, 91, 35, 0, 0, Math.PI * 2);
      for (const [color, width] of [
        ['#183551', 23],
        ['#5084a1', 14],
        ['#ffe9ad', 5],
      ]) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
      c.restore();
    }
    circle(0, 0, 21, gold, '#654122', 5);
    circle(-7, -7, 6, cream, null);
    circle(74, 35, 10, '#ffcd5c', '#273c53', 3);
  } else if (icon === 'cap') {
    path('M-74 -15L-68 41Q0 84 68 41L74 -15Z', wash('#1e374e', '#376384'), '#142636', 6);
    path('M-118 -22L-2 -77L118 -22L0 35Z', wash('#6088a3', '#22405f'), '#192f47', 7);
    path('M-93 -22L0 -64L92 -22', null, '#ffda8c', 6);
    path('M0 -22L91 3V40', null, '#483024', 16);
    path('M0 -22L91 3V40', null, gold, 9);
    circle(0, -22, 12, gold, '#66353f', 4);
    path('M82 37Q92 28 99 37L109 65L76 65Z', gold, '#63373d', 5);
    circle(91, 35, 8, '#ff9833', ink, 3);
  } else if (icon === 'camera') {
    c.save();
    c.translate(-70, -11);
    c.rotate(-0.31);
    rect(-56, -61, 87, 109, 4, cream);
    rect(-46, -53, 68, 70, 2, '#91c5c8', null);
    circle(-31, -37, 9, gold, null);
    path('M-46 -7L-20 -31L22 15H-46Z', '#538a70', null);
    c.restore();
    rect(-76, -53, 33, 22, 6, coral);
    rect(-35, -65, 70, 32, 9, gold);
    rect(-92, -43, 184, 105, 19, cream);
    rect(-91, -14, 182, 59, 5, wash('#52afac', '#125462', -14, 44));
    path('M-83 -29Q-83 -36 -71 -36H-43 M53 -9H83', null, 'white', 4);
    rect(57, -31, 23, 12, 3, gold, ink, 3);
    circle(0, 12, 47, cream);
    circle(0, 12, 35, ink);
    circle(0, 12, 29, wash('#1c386a', '#38ceec', -19, 40), null);
    circle(0, 12, 17, '#233940', null);
    circle(-13, -2, 8, 'white', null);
    circle(9, 24, 4, 'white', null);
    rect(-81, -6, 12, 39, 4, '#295052', null);
    path('M111 -56Q114 -39 130 -37Q113 -35 111 -17Q108 -35 93 -37Q108 -39 111 -56', gold, ink, 3);
    circle(137, -60, 6, gold, ink, 2);
  } else if (icon === 'mail') {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      path('M78 -12Q115 -47 144 -53Q145 -31 123 -19Q144 -17 119 0Q126 17 86 25Z', '#c9e1ea', ink, 4);
      c.restore();
    }
    rect(-90, -50, 180, 112, 11, wash('#ffdf7e', '#eb822e'));
    path('M-86 55L0 -8L86 55', null);
    path('M-89 -41Q-89 -50 -78 -50H78Q88 -50 89 -41L10 12Q0 20 -10 12Z', wash('#fff0ac', '#fdbf37'));
    path('M0 36C-62 1 -18 -26 0 -5C18 -26 62 1 0 36Z', wash('#ff7655', '#b4203b', -12, 32));
    circle(-13, 0, 4, '#fff5c4', null);
  } else if (icon === 'book') {
    const binding = '#183652';
    path(
      'M-99 -41Q-53 -47 -3 -22Q44 -50 99 -41L111 55Q57 37 0 67Q-51 39 -111 55Z',
      wash('#7694ab', '#244668'),
      binding,
    );
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      path('M0 -23Q32 -58 84 -54L97 39Q47 30 0 55Z', wash('#fff8dd', '#e9c98d'), binding);
      path('M16 -12Q49 -32 70 -31M16 5Q47 -14 62 -11M16 21Q28 14 39 12', null, '#aa7150', 4);
      c.restore();
    }
    path('M-45 -46Q-29 -41 -22 -31V5L-34 -9L-44 -4Z', gold, binding, 3);
    path(
      'M33 30Q30 -58 118 -79Q115 -49 97 -36L108 -36Q94 -10 68 -5L76 0Q68 11 33 30Z',
      wash('#8baec2', '#29587d', -68, 22),
      binding,
      4,
    );
    path('M21 43Q54 -14 97 -54', null, binding, 6);
    path('M43 10Q64 -19 96 -55', null, '#ffe1a1', 3);
    path('M-15 -88Q-12 -69 3 -68Q-12 -66 -15 -47Q-19 -66 -34 -68Q-18 -70 -15 -88', gold, binding, 3);
  } else if (icon === 'radio') {
    path('M-46 -32L38 -69', null, ink, 9);
    rect(-94, -42, 188, 104, 16, wash('#789fb7', '#274c6e'));
    circle(-40, 10, 39, cream);
    circle(-40, 10, 30, jade);
    for (let i = -2; i < 3; i++) path(`M-57 ${i * 8 + 10}h34`, null, ink, 3);
    rect(9, -21, 66, 23, 6, cream);
    circle(25, 28, 13, coral);
    circle(60, 28, 13, gold);
  } else if (icon === 'case') {
    rect(-40, -71, 80, 44, 12, '#c08a4f');
    rect(-26, -58, 52, 21, 6, cream);
    rect(-98, -44, 196, 111, 13, wash('#c6471b', '#812422'));
    rect(-98, -43, 196, 62, 13, wash('#ff8042', '#c03320', -43, 20));
    path('M-41 -34H40M-46 10H-25M23 10H42', null, '#ffb56d', 4);
    for (const x of [-69, 54]) {
      rect(x, -42, 16, 106, 3, '#ed9950', ink, 3);
      rect(x - 4, 8, 24, 18, 4, gold, ink, 3);
    }
    rect(-16, 2, 32, 32, 5, gold);
    circle(0, 17, 6, ink, null);
    path('M79 -65Q88 -67 110 -42L86 -18L54 -51Z', '#ffdda8', ink, 4);
    circle(72, -50, 4, ink, null);
  } else if (icon === 'pencil') {
    c.save();
    c.rotate(-0.24);
    rect(-75, -60, 128, 125, 12, '#b75a42');
    rect(-68, -66, 128, 124, 10, cream);
    rect(-68, -67, 128, 112, 10, wash('#58b8ae', '#12564e'));
    rect(-47, -52, 85, 36, 3, cream, ink, 3);
    path('M-34 -36H27 M-34 -26H6', null, '#926639', 4);
    for (let y = -52; y < 42; y += 22) rect(-84, y, 29, 10, 4, gold, ink, 3);
    c.restore();
    c.save();
    c.translate(51, 10);
    c.scale(0.92, 0.92);
    c.rotate(0.61);
    rect(-18, -100, 36, 139, 5, gold);
    rect(-18, -100, 36, 24, 4, '#ed846b');
    rect(-19, -78, 38, 13, 2, cream, ink, 3);
    path('M-18 38L0 76L18 38Z', '#ffd3a5');
    path('M0 74L-8 58H8Z', ink);
    path('M-6 -59V30', null, '#fff7bb', 5);
    c.restore();
  } else if (icon === 'leaf') {
    circle(0, -4, 81, '#ffd278');
    path('M-108 51L-35 -60L24 44L67 -28L124 51Z', '#73a993');
    path('M-62 -18L-35 -60L-4 -6L-31 -23L-39 -14Z', cream, ink, 4);
    path('M-110 51Q-14 -3 114 51Q29 88 -110 51Z', jade);
    path('M-57 59Q0 53 6 30L34 33L-9 64Z', '#b6e4ee', null);
  } else if (icon === 'person') {
    const dark = who === '02' || who === '04';
    const bob = hairId === 'tea' || hairId === 'fringe' || (!hairId && who === '06');
    const hair =
      hairId === 'tea'
        ? '#342637'
        : hairId === 'fringe'
          ? '#a79ba8'
          : (['#864520', '#352127', '#a4411d', '#462922', '#2c2530', '#302531'][Number(who) - 1] ?? ink);
    const skin = dark ? '#b76b44' : '#ffc392';
    const light = dark ? '#db895a' : '#ffe0ac';
    path('M-77 74Q-45 33 0 39Q40 38 78 82Z', who === '03' || bob ? '#9d5069' : blue);
    if (bob) path('M-79 29Q-95 -77 0 -80Q89 -81 83 38Q82 86 0 60Q-101 85 -79 29Z', hair);
    else circle(0, -10, 73, hair);
    for (const s of [-1, 1]) circle(s * 65, 9, 13, skin);
    path('M-62 -28Q-73 60 0 60Q75 58 61 -29L42 -56H-49Z', wash(light, skin));
    if (bob) {
      path('M-72 -15Q-68 -83 -1 -76Q65 -77 73 -8L46 -17L35 -37L34 -17L-27 -17L-36 -37L-40 -18Z', hair);
      path('M-54 -41Q-42 -61 -15 -64M-3 -64L8 -64', null, '#ffffff62', 6);
    } else if (who === '05' || who === '03') {
      path('M-69 -2Q-93 -85 -10 -73Q59 -91 72 -12Q32 -1 -2 -44Q-31 -4 -69 -2Z', hair);
      if (who === '03') for (let j = 0; j < 3; j++) circle(-63 - (j % 2) * 8, 33 + j * 15, 14, hair, ink, 4);
    } else {
      path(
        'M-72 0Q-103 -6 -87 -26Q-108 -55 -70 -51Q-75 -83 -39 -69Q-20 -97 10 -76Q29 -90 44 -67Q80 -65 69 -44Q94 -22 66 0Q57 -32 39 -28Q20 -9 8 -32Q-45 -7 -50 -22Q-65 -20 -72 0Z',
        hair,
      );
      path('M-65 -37Q-22 -39 -7 -63M4 -56Q35 -66 52 -39', null, dark ? '#85543d' : '#e88c49', 7);
    }
    if (who === '04') path('M-63 10Q-38 38 0 31Q42 34 63 10Q47 64 0 64Q-45 61 -63 10Z', hair, null);
    for (const s of [-1, 1]) {
      circle(s * 26, 8, 11, '#221828', null);
      circle(s * 26 - 3, 4, 3.6, 'white', null);
      circle(s * 44, 24, 8, dark ? '#a44635' : '#f78e6b', null);
      if (who === '01' || who === '05') circle(s * 28, 9, 21, '#99eaff33', ink, 5);
    }
    if (who === '01' || who === '05') path('M-7 6Q0 2 7 6', null, ink, 5);
    path('M-10 33Q0 42 10 33', null, ink, 4);
    c.translate(100, -10);
    c.rotate(0.28);
    path(
      'M-19 48Q-45 28 -32 10L-14 3L-24 -34Q-23 -51 -9 -40L4 -10L17 -41Q34 -54 31 -33L20 -2Q39 3 31 15Q39 27 21 42L19 55H-20Z',
      skin,
    );
    path('M-23 24Q-9 15 -2 27M-22 7L-6 8Q5 10 1 23M8 8L21 14', null, '#9b4a36', 4);
    path('M43 -22L58 -33M51 -6H65', null, gold, 9);
  } else {
    path('M0 47Q-5 5 -64 3Q-53 56 0 47M0 47Q5 5 64 3Q53 56 0 47M0 54V-7', jade);
    for (let i = 0; i < 8; i++)
      circle(Math.cos((i * Math.PI) / 4) * 38, Math.sin((i * Math.PI) / 4) * 38 - 18, 22, cream);
    circle(0, -18, 32, gold);
    circle(-10, -20, 4, ink, null);
    circle(10, -20, 4, ink, null);
    path('M-9 -10Q0 1 9 -10', null, ink, 3);
  }
}
export const cutWidth = 448,
  cutHeight = 262;

function badge(c, label) {
  c.translate(cutWidth / 2, cutHeight / 2);
  c.lineJoin = 'round';
  function layer(path, fill, stroke, width) {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.fill(p);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    layer('M110 -29L201 -42L175 2L202 46L100 41Z', '#b04b29', '#5e2c26', 7);
    layer('M99 43L146 36L120 11Z', '#693422', '#592f2d', 4);
    c.restore();
  }
  const edge =
    'M-125 -66H-59Q-37 -66 0 -94Q37 -66 59 -66H125Q148 -66 148 -45V46Q148 62 122 62H71Q31 64 0 96Q-31 64 -71 62H-122Q-148 62 -148 46V-45Q-148 -66 -125 -66Z';
  layer(edge, '#244740', '#222332', 9);
  c.save();
  c.scale(0.934, 0.89);
  layer(edge, '#215450', '#ffcd6c', 6);
  c.restore();
  c.textAlign = 'center';
  c.font = 'italic 900 83px Georgia,serif';
  c.fillStyle = '#142b38';
  c.fillText(label, 2, 33, 245);
  c.fillStyle = '#fff1bb';
  c.fillText(label, 0, 24, 245);
  layer('M0 -82L6 -67L22 -63L6 -58L0 -43L-6 -58L-22 -63L-6 -67Z', gold, '#634434', 2);
  for (const x of [-19, 0, 19]) {
    c.beginPath();
    c.arc(x, 52, x ? 4 : 6, 0, 2 * Math.PI);
    c.fillStyle = gold;
    c.fill();
  }
}

export function decal({ label: title, stickerLabel, external }, icon, studio, accent) {
  const label = stickerLabel ?? title;
  const mask = document.createElement('canvas');
  mask.width = cutWidth;
  mask.height = cutHeight;
  const ctx = mask.getContext('2d');
  if (icon === 'badge' && label.length <= 8) badge(ctx, label);
  else print(ctx, icon, label, external, studio, accent);
  return paper(
    cutWidth,
    cutHeight,
    (c) => {
      for (let i = 0; i < 36; i++) c.drawImage(mask, 13 * Math.cos(i * 0.175), 13 * Math.sin(i * 0.175));
      c.globalCompositeOperation = 'source-in';
      const edge = c.createLinearGradient(0, 0, 0, cutHeight);
      edge.addColorStop(0, '#fffdf4');
      edge.addColorStop(0.86, accent?.paper ?? '#ffefd6');
      edge.addColorStop(1, '#e6b899');
      c.fillStyle = edge;
      c.fillRect(0, 0, cutWidth, cutHeight);
      c.globalCompositeOperation = 'source-over';
      c.drawImage(mask, 0, 0);
    },
    5,
  );
}

function print(ctx, icon, label, external, { character, hair }, accent) {
  const social = icon === 'github' || icon === 'linkedin';
  const [art, caption, tilt] = {
    person: [-66, 45, -0.018],
    case: [18, -6, -0.015],
    camera: [-6, 6, 0.048],
    pencil: [-35, 26, 0.068],
    book: [-3, -12, -0.05],
    mail: [0, -16, 0.024],
  }[icon] ?? [0, 0, 0];
  ctx.save();
  ctx.translate(cutWidth / 2 + art, icon === 'person' ? 106 : 94);
  const scale = social ? 1.01 : icon === 'person' ? 1.08 : icon === 'atom' ? 1.12 : 1.18;
  ctx.scale(scale, icon === 'atom' ? 0.77 : icon === 'person' ? 1.04 : 0.96);
  illustration(ctx, icon, character, hair);
  ctx.restore();

  ctx.font = 'italic 900 71px "Segoe UI", Arial, sans-serif';
  const suffix = external && !social ? ' ↗' : '';
  const letters = Array.from(label);
  if (letters.length > 12) letters.splice(11, letters.length, '…');
  const text = letters.join('') + suffix;
  const length = Math.min(364, ctx.measureText(text).width);
  const offset = Math.min(Math.abs(caption), (cutWidth - length) / 2 - 36) * Math.sign(caption);
  ctx.translate(cutWidth / 2 + offset, 188);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.roundRect(-length / 2 - 14, -42, length + 28, 88, 23);
  ctx.fillStyle = accent?.tab ?? '#fff0d9';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = ctx.strokeStyle = accent?.text ?? '#211827';
  ctx.lineWidth = 2.1;
  ctx.strokeText(text, 0, 24, length);
  ctx.fillText(text, 0, 24, length);
}
