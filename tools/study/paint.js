import * as T from 'three';

// A fixed seed keeps the print, wood fibres and woven details stable across visits.
export function random(seed = 37) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function paper(width, height, paint, grain = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d', { willReadFrequently: grain > 0 });
  paint(c);
  if (grain) {
    const img = c.getImageData(0, 0, width, height),
      r = random();
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (r() - 0.5) * grain;
      for (let j = 0; j < 3; j++) img.data[i + j] += v;
    }
    c.putImageData(img, 0, 0);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function gradient(c, y, end, ...colors) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((x, i) => g.addColorStop(i / (colors.length - 1), x));
  return g;
}
function oval(c, x, y, a, b, color, angle = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
  c.fill();
}

export function hills() {
  return paper(
    800,
    1060,
    (c) => {
      const rand = random(142);
      // A small screen print with a different ink for each ridge.
      c.fillStyle = gradient(c, 0, 652, '#102f39', '#20535b', '#56908a', '#f0b45c', '#fff1b1');
      c.fillRect(0, 0, 800, 1060);
      const sky = c.createRadialGradient(497, 338, 116, 497, 338, 418);
      sky.addColorStop(0, '#ffe89499');
      sky.addColorStop(1, '#fdd09000');
      c.fillStyle = sky;
      c.fillRect(0, 0, 800, 680);
      for (let i = 0; i < 125; i++) {
        const r = rand() * 1.9;
        oval(c, 800 * rand(), 295 * rand(), r, r, '#fff4c0ae');
      }
      oval(c, 497, 338, 144, 144, gradient(c, 196, 476, '#fffac7', '#ffbe52', '#f67741'));
      for (let i = 0; i < 60; i++) {
        const x = 800 * rand(),
          y = 251 + 219 * rand(),
          w = rand() * 147 + 20;
        oval(c, x, y, w, rand() * 2.6 + 0.7, '#ffefbf80', -0.03);
      }
      for (const [x, y, s] of [
        [100, 247, 1],
        [160, 267, 0.71],
        [221, 207, 0.9],
        [268, 158, 0.46],
        [208, 146, 0.62],
      ]) {
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        c.fillStyle = '#183238';
        c.fill(new Path2D('M-30 -10 Q-10 -11 1 2 Q15 -12 30 -8 Q17 -7 0 10 Q-13 -5 -30 -10'));
        c.restore();
      }
      function pine(x, y, h, ink) {
        c.fillStyle = ink;
        c.fillRect(x - h * 0.009, y - h, h * 0.018, h);
        for (let j = 0; j < 14; j++) {
          const top = y - h + h * (0.043 * j),
            half = h * (0.026 + 0.008 * j) * (0.78 + 0.52 * rand());
          c.beginPath();
          c.moveTo(x, top);
          c.lineTo(x - half, top + h * 0.161);
          c.lineTo(x, top + h * 0.14);
          c.lineTo(x + half, top + h * 0.166);
          c.fill();
        }
      }
      const layers = ['#c18654', '#995e44', '#744c3b', '#3c6260', '#235253', '#143b3f', '#102d36'];
      layers.forEach((ink, i) => {
        const noise = (x) => Math.abs((((x % 2) + 2) % 2) - 1);
        const rise = (x) =>
          noise(x / 118 + i * 0.6) * 51 + noise(x / 41 + 2 * i) * 11 + noise(x / 22) * 7 + rand() * 6;
        const y = (x) =>
          488 + 64 * i - Math.abs(x - 410) * 0.24 + Math.sin(x * 0.008 + i * 0.84) * 40 + rise(x);
        const tops = Array.from({ length: 402 }, (_, j) => y(j * 2));
        c.beginPath();
        c.moveTo(0, 1060);
        tops.forEach((t, j) => c.lineTo(j * 2, t));
        c.lineTo(802, 1060);
        c.fillStyle = gradient(c, 390 + 64 * i, 580 + 64 * i, ink, i < 5 ? '#f5cb89' : '#245352');
        c.fill();
        if (i < 3) {
          c.beginPath();
          tops.forEach((t, j) => c.lineTo(j * 2, t));
          c.strokeStyle = '#f8cc87';
          c.lineWidth = 2.5;
          c.stroke();
        } else {
          for (let j = 0; j < 400; j += Math.ceil(rand() * 4)) {
            pine(j * 2, tops[j] + 16, 22 + Math.pow(rand(), 2) * (i - 2) * 14, ink);
          }
        }
      });
      c.fillStyle = gradient(c, 808, 1040, '#fbd888', '#ef9a44', '#cb753e');
      c.fill(
        new Path2D(
          'M428 814 C671 837 347 867 370 883 C391 904 614 886 581 935 Q570 954 417 1060 H76 C122 948 523 951 508 924 C498 903 226 896 327 867 Q537 829 428 814',
        ),
      );
      for (let j = 0; j < 120; j++) {
        const x = rand() * 800;
        if (x > 170 && x < 580) continue;
        pine(x, 1094, 120 + rand() * 171 + Math.abs(x - 400) * 0.28, '#102631');
      }
      pine(38, 1010, 474, '#0b2630');
      pine(703, 1014, 370, '#0c2832');
    },
    36,
  );
}
export function songbird() {
  return paper(
    640,
    800,
    (c) => {
      c.fillStyle = gradient(c, 0, 800, '#d8934d', '#ffdc8f', '#f2c872');
      c.fillRect(0, 0, 640, 800);
      function path(d, f, s, w = 6) {
        const b = new Path2D(d);
        if (f) {
          c.fillStyle = f;
          c.fill(b);
        }
        if (s) {
          c.strokeStyle = s;
          c.lineWidth = w;
          c.stroke(b);
        }
      }
      oval(c, 310, 340, 266, 266, '#fff6c874');
      oval(c, 270, 319, 217, 217, '#ffe9a778');
      const dark = '#573727',
        blue = '#225474';
      path('M85 805Q178 591 378 572Q458 558 569 504L573 513Q504 559 399 589Q182 621 119 805Z', dark);
      path('M205 669Q129 661 78 538M432 560Q504 362 426 130M475 325L567 236M361 586L518 670', null, dark, 8);
      for (const [x, y, t] of [
        [122, 617, -0.65],
        [116, 687, -1.58],
        [410, 121, -0.66],
        [516, 171, 0.42],
        [546, 271, 0.89],
        [508, 657, -1.06],
        [416, 673, 0.7],
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(t);
        path('M0 67 Q-85 -15 0 -89Q74 -22 0 67', '#687330', '#585728', 3);
        path('M0 64L0 -64', null, '#3c4b26', 4);
        for (let j = -45; j < 42; j += 14) {
          for (const s of [-1, 1]) {
            c.beginPath();
            c.moveTo(0, j + 13);
            c.quadraticCurveTo(s * 20, j + 2, s * (34 - Math.abs(j) * 0.28), j - 13);
            c.lineWidth = 2;
            c.strokeStyle = '#bac0648c';
            c.stroke();
          }
        }
        c.restore();
      }
      path('M256 492L241 597L209 606M332 503L327 577L289 584', null, dark, 12);
      path('M310 415L499 556L533 549L363 368', blue);
      path('M93 292L187 313L178 253Z', dark);
      oval(c, 273, 398, 159, 102, '#fff1cb', 0.72);
      oval(c, 202, 293, 91, 86, blue);
      path('M131 307Q217 338 273 276Q415 311 494 500Q376 526 296 409Q287 323 131 307', blue);
      oval(c, 181, 278, 23, 23, '#17252c');
      oval(c, 174, 270, 7, 7, '#fffefa');
      oval(c, 347, 394, 102, 54, gradient(c, 343, 458, '#569eac', '#1d4d69'), 0.68);
      for (let row = 0; row < 3; row++)
        for (let j = 0; j < 5; j++)
          oval(c, 305 + row * 18 + j * 13, 356 + row * 14 + j * 3, 12, 4, '#a1c3b4a6', 0.88);
      for (let j = 0; j < 5; j++) oval(c, 199 + j * 13, 318 - j * 3, 13, 4, '#4990a1', 0.04);
      for (const [x, y] of [
        [142, 545],
        [112, 505],
        [145, 510],
        [525, 361],
        [552, 342],
        [539, 388],
        [461, 634],
        [486, 607],
      ]) {
        oval(c, x, y, 17, 17, '#b6442c');
        oval(c, x - 4, y - 6, 5, 4, '#f79950');
        oval(c, x + 9, y + 8, 4, 4, '#633827');
      }
      for (let i = 0; i < 4; i++) oval(c, 367 + 21 * i, 438 - i * 8, 58, 9, '#275173', 0.65 + i * 0.07);
    },
    22,
  );
}
