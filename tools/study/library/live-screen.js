import * as T from 'three';
const duration = 3.36;
const strokeCount = (t) => Math.floor(t * 5);
const TAU = 2 * Math.PI;
// Three sun positions and moonlight, interpolated in display colour space.
// The first and last palettes join continuously at the loop boundary.
const tones = [
  ['77b9c2', 'ffdc98', 'fff3bb', '9db0a0', '658986', '396569', '18494c', '74adb0', 'fff4ca', 'cf7945'],
  ['d89073', 'ffd48b', 'ffe9a0', 'c38972', '876476', '554960', '2e3048', 'ba8780', 'ffd1a5', 'b55036'],
  ['172941', '617a9d', 'f5ebc8', '52637c', '364e68', '253852', '13263a', '385576', 'c5dfe2', '6f4141'],
  ['978da7', 'ffdda8', 'fff5c7', 'b39a8f', '897f8e', '4b6570', '264c56', '7393a3', 'ffe9ba', 'b86745'],
].map((row) => row.map((hex) => hex.match(/../g).map((v) => parseInt(v, 16))));
function colours(t) {
  const a = Math.floor(t) % 4,
    b = (a + 1) % 4,
    u = t % 1,
    v = u * u * (3 - 2 * u);
  return tones[a].map(
    (rgb, i) => 'rgb(' + rgb.map((k, j) => Math.round(k + v * (tones[b][i][j] - k))).join(',') + ')',
  );
}
function valley(c, t, phase) {
  const pal = colours(phase),
    night = (0.5 - 0.5 * Math.cos((phase * TAU) / 4)) ** 3;
  const [sky, glow, sun, far, mid, near, pine, water, foam, roof] = pal;
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const circle = (color, x, y, r) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  const poly = (color, ...p) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  };
  const grad = (a, b, y, h) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const rand = (i) => 0.5 + 0.5 * Math.sin(40.21 * i + Math.sin(i * 6.15) * 51.9);
  const tree = (x, y, h, col) => {
    rect(col, x - h * 0.017, y - h * 0.77, 0.034 * h, h * 0.77);
    for (let j = 0; j < 4; j++) {
      const k = 0.1 + j * 0.035,
        v = y - h + j * h * 0.187;
      poly(col, x - k * h, v + h * 0.361, x, v, x + k * h, v + h * 0.361);
    }
  };
  c.save();
  c.translate(706, 111);
  c.beginPath();
  c.roundRect(0, 0, 783, 591, 17);
  c.clip();
  rect(grad(sky, glow, 0, 350), 0, 0, 783, 591);
  c.globalAlpha = night;
  for (let i = 0; i < 83; i++)
    circle('#fff5ce', rand(i + 1) * 787, rand(i + 15) * 255, 0.78 + rand(i + 7) * 1.93);
  c.globalAlpha = 1;
  const x = 439 + 119 * Math.sin((phase * TAU) / 4),
    y = 151 + 72 * Math.sin((phase * TAU) / 2 - 0.725);
  circle(sun, x, y, 64);
  c.globalAlpha = 0.14;
  circle(sun, x, y, 79);
  c.globalAlpha = 1;
  for (let j = 0; j < 5; j++) {
    const u = ((j * 219 + phase * 242) % 968) - 128,
      v = 46 + rand(j + 32) * 134;
    c.globalAlpha = 0.24 * (1 - 0.64 * night);
    c.fillStyle = '#fff6dc';
    c.beginPath();
    c.ellipse(u, v, 62, 6, 0, 0, TAU);
    c.ellipse(u + 13, v - 6, 21, 9, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  function hills(color, row, offset = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-20, 391);
    for (let i = 0; i < row.length; i++) c.lineTo(i * 85 - 10 + offset, row[i]);
    c.lineTo(820, 390);
    c.closePath();
    c.fill();
  }
  hills(far, [129, 206, 138, 229, 269, 209, 260, 176, 214, 121, 206]);
  poly(foam, 110, 178, 160, 138, 214, 196, 182, 179, 167, 187, 143, 165);
  poly(foam, 554, 207, 585, 176, 652, 206, 613, 199, 587, 192, 571, 204);
  hills(mid, [221, 274, 229, 285, 312, 268, 304, 265, 293, 209, 246]);
  hills(near, [293, 313, 294, 318, 350, 326, 341, 299, 276, 252, 247]);
  for (let i = 0; i < 118; i++) {
    const u = i * 6.8;
    tree(u, 363, 18 + 26 * rand(i) + (46 * Math.abs(u - 390)) / 390, near);
  }
  rect(grad(glow, water, 351, 139), 0, 350, 783, 241);
  c.globalAlpha = 0.25;
  rect(water, 0, 350, 783, 248);
  c.globalAlpha = 1;
  for (let i = 0; i < 92; i++) {
    const u = rand(i) * 785,
      v = 354 + rand(i + 41) * 234;
    c.globalAlpha = 0.13 + 0.25 * rand(29 + i);
    rect(foam, u + 7 * Math.sin(1.3 * t + i), v, 12 + 44 * rand(i + 12), 1 + rand(i + 16) * 2);
  }
  for (let i = 0; i < 28; i++) {
    const v = 354 + i * 6.9,
      w = 58 * rand(i) * (0.6 + i / 21);
    c.globalAlpha = 0.81 - i * 0.023;
    rect(sun, x - w / 2 + 14 * Math.sin(i * 3.58 + 1.6 * t), v, w, 2.8);
  }
  c.globalAlpha = 1;
  // A wind-driven sail, then two near banks with a lamp-lit cottage.
  const sailX = 480 + 139 * Math.sin((phase * TAU) / 4 - 0.61),
    sailY = 439 + Math.sin(t * 1.73) * 2;
  poly(pine, sailX - 38, sailY, sailX + 45, sailY, sailX + 31, sailY + 11, sailX - 22, sailY + 11);
  rect(pine, sailX, sailY - 83, 3, 86);
  poly(foam, sailX - 34, sailY - 6, sailX - 4, sailY - 76, sailX - 4, sailY - 6);
  poly(sun, sailX + 7, sailY - 64, sailX + 7, sailY - 6, sailX + 38, sailY - 6);
  c.globalAlpha = 0.44;
  rect(foam, sailX - 39, sailY + 14, 88, 3);
  c.globalAlpha = 1;
  poly(near, 0, 379, 171, 393, 362, 452, 336, 467, 0, 501);
  for (let i = 0; i < 21; i++) tree(i * 14, 397 + i * 2.71, 48 + rand(i) * 88, near);
  poly(pine, 0, 437, 140, 411, 301, 438, 347, 451, 297, 461, 0, 486);
  const wall = night > 0.54 ? '#c57b46' : '#f2c891';
  rect(wall, 136, 355, 108, 78);
  poly(wall, 136, 355, 193, 296, 244, 355);
  rect(roof, 143, 300, 17, 55);
  poly('#472f29', 115, 364, 185, 286, 197, 286, 267, 364, 244, 364, 193, 309, 139, 364);
  poly(roof, 114, 353, 184, 282, 201, 282, 267, 353, 256, 353, 193, 295, 125, 353);
  rect('#503a2c', 179, 384, 25, 49);
  for (const k of [145, 215]) {
    rect('#664738', k, 373, 22, 25);
    rect('#ffdb7e', k + 3, 376, 16, 19);
    rect('#98603c', k + 10, 375, 2, 20);
  }
  circle('#683f28', 193, 346, 12);
  circle('#ffe5a4', 193, 346, 8);
  for (let i = 0; i < 6; i++) {
    const v = (t * 0.26 + i / 6) % 1;
    c.globalAlpha = (1 - v) * 0.68;
    circle('#ffeeda', 153 + v * 30 + Math.sin(v * 9) * 5, 296 - v * 61, 5 + v * 6);
  }
  c.globalAlpha = 1;
  poly(pine, 0, 544, 130, 579, 286, 609, 0, 610);
  poly(pine, 783, 409, 654, 479, 571, 542, 375, 596, 783, 591);
  for (let i = 0; i < 10; i++) {
    tree(713 + i * 9, 471 - i * 4, 67 + rand(i + 9) * 218, pine);
    tree(i * 14, 475, 125 + 130 * rand(i + 7), pine);
  }
  tree(639, 541, 145, pine);
  tree(705, 535, 224, pine);
  tree(56, 593, 135, pine);
  for (let i = 0; i < 3; i++) {
    const u = 244 + i * 48 + Math.sin(t * 0.37) * 47,
      v = 108 - 27 * (i % 2) + i * 6 + 8 * Math.sin(t + i);
    c.strokeStyle = pine;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(u - 14, v - 3);
    c.quadraticCurveTo(u - 6, v - 8, u, v + 5);
    c.quadraticCurveTo(u + 4, v - 5, u + 14, v - 6);
    c.stroke();
  }
  c.restore();
}

const lines = [
  ['const light = "sunrise";', 'paint.sky(light);', 'paint.ridges(3);', 'paint.cabin();'],
  ['let sky = "apricot";', 'paint.sunset(sky);', 'paint.sails();', 'paint.ripples();'],
  ['const light = "moon";', 'paint.stars(83);', 'paint.windows();', 'paint.night(light);'],
  ['const mist = "peach";', 'paint.dawn(mist);', 'paint.birds(3);', 'paint.snowcaps();'],
];
const scenes = ['Daylight', 'Sunset', 'Moonlight', 'Dawn'];
// Use the same typed line from either side of the display, even when the
// editor texture is culled by the laptop lid.
export function editorLine(typing) {
  const count = strokeCount(typing) + 5;
  const phase = (typing / (duration * 2) + 0.191) % 4,
    frame = Math.floor(count / 26) % 4;
  const part = count % 26;
  const [a, b, d, f] = lines[frame],
    progress = Math.min(1, (part + 1) / 24);
  const names = ['  ' + a, '  ' + b, '  ' + d, '  ' + f];
  let letters = Math.floor(progress * names.join('').length),
    row = 0,
    col = 0;
  const ongoing = names.map((s, i) => {
    const segment = s.slice(0, Math.max(0, letters));
    if (letters > 0) {
      row = i;
      col = segment.length;
    }
    letters -= s.length;
    return segment;
  });
  return { frame, phase, ongoing, row, col };
}
const baseline = (i) => 126 + i * 43;
export function readingPoint(typing) {
  const { row, col } = editorLine(typing);
  // Read along the active line, keeping the fixation inside its text pane.
  return [Math.min(610, 455 + 6 * col) / 1520 - 0.5, 0.5 - (baseline(4 + row) - 14) / 800];
}
export function makeEditor() {
  const canvas = document.createElement('canvas');
  canvas.width = 1216;
  canvas.height = 640;
  const c = canvas.getContext('2d', { alpha: false });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const fill = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const text = (s, x, y, color = '#e0e8df', font = '600 26px Consolas, monospace') => {
    c.font = font;
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  const label = '600 23px "Segoe UI", sans-serif';
  let last = -1;
  function draw(t, typing = t) {
    const tick = Math.floor(t * 15);
    if (tick === last) return;
    last = tick;
    const { frame, phase, ongoing, row, col } = editorLine(typing);
    const rows = [
      'import { paint }',
      '  from "../valley";',
      '',
      'function sketch() {',
      ...ongoing,
      '',
      '  paint.lake();',
      '  paint.pines();',
      '}',
      '',
      'sketch();',
    ];
    c.setTransform(0.8, 0, 0, 0.8, 0, 0);
    fill('#17282d', 0, 0, 1520, 800);
    fill('#263d42', 0, 0, 1520, 75);
    fill('#1e3339', 0, 75, 60, 653);
    fill('#415056', 676, 75, 2, 653);
    for (const [i, color] of ['#e17d69', '#efb854', '#83bc91'].entries()) {
      c.beginPath();
      c.fillStyle = color;
      c.arc(35 + i * 33, 38, 9, 0, TAU);
      c.fill();
    }
    text('Sketch Studio   /   valley.js', 144, 48, '#e4e8dd', label);
    text('Live preview', 888, 49, '#a9dbc0', label);
    text(scenes[frame], 1328, 49, '#f6d2a5', label);
    const y = baseline,
      active = 4 + row;
    fill('#2e4849', 61, y(active) - 31, 614, 42);
    rows.forEach((s, i) => {
      text(
        String(i + 1).padStart(2),
        8,
        y(i),
        i === active ? '#fcdaaa' : '#819998',
        '500 22px Consolas, monospace',
      );
      let x = 85;
      for (const part of s.split(/("[^"]*"?|\b(?:import|from|const|let|function|paint|sketch|\d+)\b)/)) {
        const color = /^(import|const|let|function|from)$/.test(part)
          ? '#ffaf94'
          : part[0] === '"'
            ? '#f5d398'
            : /^(paint|sketch)$/.test(part)
              ? '#88d7c4'
              : '#e2e4d8';
        text(part, x, y(i), color);
        x += c.measureText(part).width;
      }
    });
    if (ticksOn(t)) fill('#f5dfb2', 86 + c.measureText(ongoing[row]).width, y(active) - 27, 3.5, 33);
    valley(c, t, phase);
    fill('#273d41', 0, 729, 1520, 71);
    text('main', 31, 774, '#c9e5cb', label);
    text('Ln ' + (active + 1) + '   Col ' + (col + 1), 407, 774, '#a3bab7', label);
    for (let i = 0; i < 4; i++) {
      fill('#536865', 709 + i * 197, 758, 180, 9);
      if (i <= frame) fill('#dfb57f', 709 + i * 197, 758, 180 * (i < frame ? 1 : phase % 1), 9);
    }
    map.needsUpdate = true;
  }
  function ticksOn(t) {
    return t % 1.08 < 0.84;
  }
  draw(0);
  return { map, draw };
}
