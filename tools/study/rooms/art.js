import { paper, pi, random } from './craft.js';

function inks(c) {
  return {
    dot(col, x, y, r, h = r, a = 0) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, r, h, a, 0, 2 * pi);
      c.fill();
    },
    line(col, w, ...pts) {
      c.strokeStyle = col;
      c.beginPath();
      c.lineWidth = w;
      c.lineCap = 'round';
      for (const [x, y] of pts) c.lineTo(x, y);
      c.stroke();
    },
    poly(col, ...pts) {
      c.fillStyle = col;
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(x, y);
      c.fill();
    },
    rect(col, ...a) {
      c.fillStyle = col;
      c.fillRect(...a);
    },
    path(col, s) {
      c.fillStyle = col;
      c.fill(new Path2D(s));
    },
  };
}
export function view(key, night) {
  const city = key === 'loft',
    sea = key === 'nordic',
    trees = key === 'forest',
    autumn = key === 'garden';
  return paper(
    1200,
    900,
    (c) => {
      const { rect, dot, poly, line } = inks(c);
      const rnd = random(213),
        sky = c.createLinearGradient(0, 0, 0, 530);
      const colors = night
        ? ['#111443', '#293777', '#655692', '#b97285']
        : city
          ? ['#414070', '#946690', '#f18c79', '#ffca80']
          : ['#68a6d5', '#bedee6', '#f9e9d3', '#ffe7bc'];
      colors.forEach((v, i) => sky.addColorStop(i / 3, v));
      rect(sky, 0, 0, 1200, 900);
      for (let i = 0; i < 220; i++) {
        const x = rnd() * 1200,
          y = rnd() * 410,
          r = rnd() * 2;
        if (night) dot('#fffae6', x, y, r);
      }
      const x = sea ? 800 : city ? 396 : 560,
        y = night ? 149 : city ? 344 : 198;
      const light = c.createRadialGradient(x, y, 0, x, y, 175);
      light.addColorStop(0, '#fffae9a3');
      light.addColorStop(1, '#ffddb600');
      dot(light, x, y, 175);
      dot(night ? '#faf6ff' : '#fff2b7', x, y, sea ? 38 : 48);
      for (let i = 0; i < 57; i++) {
        const a = rnd() * 1350,
          b = rnd() * 406;
        for (let j = 0; j < 8; j++)
          dot(
            night ? '#e5cbff06' : city ? '#ffcca628' : '#ffffef3a',
            a - j * 29,
            b + 3 * rnd(),
            18 + rnd() * 40,
            2 + rnd() * j * 0.87,
            -0.065,
          );
      }
      if (city) {
        for (let k = 0; k < 4; k++) {
          let a = -55;
          while (a < 1200) {
            const w = 35 + rnd() * 75,
              b = 327 + 121 * k + rnd() * 194 - 75 * Math.cos(a * 0.021 + 12 * k);
            const col = (
              night
                ? ['#514670', '#37386a', '#242450', '#14172f']
                : ['#a05e6b', '#685073', '#363552', '#222139']
            )[k];
            rect(col, a, b, w, 900);
            rect(col, a + w * 0.26, b - 16, w * 0.55, 32);
            if (rnd() < 0.38) {
              line(col, 4, [a + w * 0.5, b], [a + w * 0.5, b - 84]);
              dot('#ffa667', a + w * 0.5, b - 84, 2);
            }
            rect(night ? '#1209284d' : '#f98d6833', a, b, w * 0.23, 900);
            for (let j = a + 5; j < a + w - 6; j += 9)
              for (let i = b + 9; i < 900; i += 13) {
                const q = rnd();
                rect(
                  q < (night ? 0.49 : 0.34)
                    ? q < 0.19
                      ? '#ffb466'
                      : '#ffe0a2'
                    : q < 0.66
                      ? '#dddfff35'
                      : '#21153e47',
                  j,
                  i,
                  5,
                  7,
                );
              }
            a += w + 6 * rnd();
          }
        }
        return;
      }
      for (let k = 0; k < 3; k++) {
        let xa = 0,
          ya = 399;
        const base = sea ? 520 : 810;
        for (let a = 0; a < 1210; a += 5) {
          const y =
            (sea ? 469 : 255) +
            k * (sea ? 18 : 90) +
            Math.sin(0.012 * a + 5 * k) * 46 +
            Math.sin(0.037 * a + k) * 12 +
            rnd() * 14 +
            32 * Math.cos(0.019 * a) +
            (sea ? Math.sin(0.004 * a) * 59 : 0);
          const col = (night ? ['#4e5084', '#394566', '#243450'] : ['#93adbd', '#6e9095', '#557875'])[k];
          poly(col, [xa, ya], [a, y], [a, base], [xa - 1, base]);
          if (!sea && k === 0 && y < 265)
            poly(night ? '#98acd1' : '#fffbeb', [xa, ya], [a, y], [a - 16, ya + rnd() * (268 - y) * 1.06]);
          xa = a;
          ya = y;
        }
      }
      if (trees) {
        for (let j = 0; j < 230; j++) {
          const a = rnd() * 1200;
          dot(
            night ? '#baaeca18' : '#fff9db25',
            a,
            360 + Math.sin(a * 0.008) * 24 + rnd() * 87,
            58,
            9 + rnd() * 22,
          );
        }
      }
      if (sea) {
        rect(night ? '#244775' : '#529cbb', 0, 520, 1200, 390);
        for (let i = 0; i < 1700; i++) {
          const a = rnd() * 1200,
            y = 520 + rnd() * 400;
          rect(
            Math.abs(a - x) < rnd() * 145 ? '#fff5c78a' : i % 3 ? '#caedff68' : '#26476c59',
            a,
            y,
            4 + 45 * rnd(),
            2 + rnd() * 3,
          );
        }
        for (const [a, b, s] of [
          [648, 651, 1],
          [455, 576, 0.46],
          [927, 735, 0.82],
        ]) {
          line('#643130', 7 * s, [a - 34 * s, b], [a + 35 * s, b]);
          poly('#fffbe6', [a, b - 96 * s], [a, b - 7 * s], [a + 35 * s, b - 7 * s]);
          poly('#ffdfaa', [a - 5 * s, b - 71 * s], [a - 5 * s, b - 7 * s], [a - 28 * s, b - 7 * s]);
        }
        for (let i = 0; i < 7; i++) {
          const a = 331 + 231 * rnd(),
            b = 220 + rnd() * 136;
          line('#324857', 3, [a - 17, b - 4], [a - 5, b - 3], [a, b + 3], [a + 6, b - 6], [a + 17, b - 11]);
        }
      }
      if (trees) {
        rect(night ? '#152e3c' : '#345848', 0, 700, 1200, 230);
        for (let k = 0; k < 5; k++) {
          const col = (
            night
              ? ['#434d70', '#38415e', '#203853', '#18263d', '#101f30']
              : ['#85a3a2', '#688e86', '#3f7165', '#205449', '#153e36']
          )[k];
          for (let i = 0; i < 205 - 43 * k; i++) {
            const a = 1200 * rnd(),
              y = 480 + k * 112 + 70 * Math.sin(0.008 * a + 2 * k),
              h = (50 + k * k * 21) * (0.61 + rnd() * 0.72);
            line(col, h * 0.036, [a, y - h], [a, y]);
            for (let j = 1; j < 15; j++) {
              const b = y - h + j * h * 0.054,
                r = h * (0.02 + j * 0.011) * (0.7 + rnd() * 0.49);
              poly(
                col,
                [a, b - h * 0.13],
                [a - r, b + h * 0.061],
                [a - r * 0.3, b],
                [a, b + 0.07 * h],
                [a + 0.51 * r, b],
                [a + r, b + 0.043 * h],
              );
            }
          }
          if (k < 3) {
            const mist = c.createLinearGradient(0, 405 + 112 * k, 0, 583 + 112 * k);
            mist.addColorStop(0, '#fff8dc00');
            mist.addColorStop(1, night ? '#96b5ee36' : '#fffedd9c');
            rect(mist, 0, 405 + 112 * k, 1200, 250);
          }
        }
        return;
      }
      if (autumn) {
        rect(night ? '#253733' : '#65752e', 0, 643, 1200, 257);
        for (let j = 0; j < 30; j++) {
          const a = rnd() * 1200;
          line(night ? '#183039' : '#748252', 9, [a, 596], [a + 43 * rnd(), 0]);
        }
        for (let i = 0; i < 2700; i++) {
          const a = rnd() * 1200,
            b = rnd() * 145 + 570;
          dot(
            (night ? ['#234354', '#203239', '#314341'] : ['#517030', '#375f36', '#a0a545'])[i % 3],
            a,
            b,
            26,
            23,
          );
        }
        for (let j = 0; j < 13; j++)
          dot(
            night ? '#746b78' : '#b9ae88',
            650 + 153 * Math.sin(j * 0.5),
            726 + 15 * j,
            57 + j * 7,
            13 + j * 0.6,
          );
        const stone = night ? '#494457' : '#918668';
        c.save();
        c.translate(-77, 0);
        rect(stone, 695, 511, 48, 260);
        poly(stone, [620, 535], [821, 535], [744, 465], [691, 465]);
        dot(stone, 720, 458, 20);
        rect(stone, 657, 528, 124, 100);
        rect('#ffdb78', 672, 536, 96, 71);
        rect(stone, 716, 536, 9, 71);
        rect(stone, 638, 612, 165, 21);
        c.restore();
        for (let j = 0; j < 140; j++) {
          const a = rnd() * 1200;
          dot('#a0845e77', a, 731 + 167 * rnd(), 9, 3, rnd());
        }
      }
      function limb(a, b, len, t, level) {
        const x = a + Math.cos(t) * len,
          y = b + Math.sin(t) * len;
        line(autumn ? '#472723' : '#725641', len * 0.113, [a, b], [x, y]);
        if (level > 0)
          for (const s of [-1, 1])
            limb(x, y, len * (0.6 + 0.2 * rnd()), t + s * (0.22 + 0.55 * rnd()), level - 1);
        else
          for (let i = 0; i < 70; i++) {
            const dx = (rnd() + rnd() - 1) * 106,
              dy = (rnd() + rnd() - 1) * 74;
            dot(
              (autumn
                ? night
                  ? ['#652445', '#aa3c47', '#d15e38', '#72264a']
                  : ['#cf3022', '#eb451e', '#ec8022', '#932827']
                : night
                  ? ['#94a866', '#34614c', '#2c503a', '#386466']
                  : ['#679445', '#a9bf4d', '#648540', '#bccc74'])[i % 4],
              x + dx,
              y + dy,
              4 + rnd() * 12,
              3 + rnd() * 7,
              rnd() * pi,
            );
          }
      }
      if (autumn) {
        limb(442, 753, 297, -1.68, 6);
        limb(411, 468, 197, -0.49, 5);
      } else {
        limb(42, 941, 344, -1.56, 5);
        limb(1181, 797, 359, -1.63, 5);
      }
    },
    10,
  );
}

export function poster(type) {
  return paper(
    480,
    640,
    (c) => {
      const { dot, rect, line, path, poly } = inks(c),
        r = random(119);
      const black = '#231c24',
        orange = '#ef642a',
        blue = '#0f565d',
        red = '#b83e25',
        cream = '#fff0ce';
      rect(cream, 0, 0, 480, 640);
      if (type === 'jazz') {
        dot(orange, 268, 283, 245);
        path(
          black,
          'M0 640V359Q48 246 123 238L116 179Q74 114 121 65Q172 6 233 67L232 126L253 166L231 173L209 212L176 207L174 255L214 289L286 384L196 451L274 640Z',
        );
        path(
          black,
          'M210 176L316 216L270 496Q273 578 325 497L340 372L453 426Q397 433 371 513Q300 644 241 566Q212 526 259 411L293 225L209 189',
        );
        dot(cream, 405, 395, 63, 9, 0.42);
        for (let i = 0; i < 9; i++) dot(cream, 299 - 4 * i, 243 + i * 18, 4);
        for (let i = 0; i < 15; i++) rect(i % 3 ? black : red, 313 + i * 12, 597 - r() * 42, 6, 100);
      } else if (type === 'drums') {
        rect(blue, 0, 0, 480, 640);
        dot(red, 415, 194, 321);
        path(black, 'M160 640Q370 438 279 254L328 98Q495 207 412 640Z');
        dot(cream, 264, 127, 191, 62, -0.25);
        dot(red, 263, 126, 48, 18, -0.25);
        line(black, 12, [291, 100], [275, 153], [227, 542]);
        dot(black, 133, 339, 115, 44, -0.21);
        dot(orange, 130, 321, 118, 41, -0.21);
        dot(cream, 254, 597, 202);
        dot(black, 239, 614, 152);
        dot(orange, 259, 613, 98);
      } else if (type === 'flowers') {
        rect('#f2c594', 0, 445, 480, 195);
        dot('#234180', 228, 541, 197, 47, -0.06);
        dot('#fff3ce', 231, 522, 138, 31);
        for (let j = 0; j < 8; j++) {
          const x = 53 + r() * 360,
            y = 60 + r() * 262;
          line('#294681', 6, [217, 447], [x, y]);
          for (let k = 0; k < 5; k++) {
            let a = k * pi * 0.4;
            dot(
              j % 3 ? ['#f17a46', '#db4432'][k % 2] : '#49719c',
              x + 28 * Math.sin(a),
              y + 27 * Math.cos(a),
              16 + r() * 11,
              31,
              -a,
            );
          }
          dot('#efb247', x, y, 17);
        }
        path('#265498', 'M142 346L294 346C249 402 361 397 291 512L153 512C69 409 180 410 142 346');
        for (let i = 0; i < 7; i++) line(cream, 6, [125 + i * 29, 434], [151 + i * 22, 495]);
        dot('#ee842b', 380, 505, 54, 40);
        dot('#61823e', 391, 451, 39, 15, -0.4);
      } else if (type === 'scroll') {
        rect('#f5e1b8', 0, 0, 480, 640);
        dot('#bf4936', 329, 169, 58);
        for (let k = 0; k < 6; k++) {
          let y = 400;
          for (let i = 0; i < 480; i++) {
            const h = 240 + k * 67 - Math.sin(i * 0.01 + k * 2) * 72 - Math.sin(i * 0.051) * 13 - 28 * r();
            poly(
              ['#c4b094', '#b59d83', '#8a8570', '#5b6556', '#4e5149', '#252d29'][k],
              [i - 1, y],
              [i + 2, h],
              [i + 2, h + 106],
              [i - 1, y + 93],
            );
            y = h;
          }
        }
        rect(red, 36, 112, 28, 41);
        for (let k = 0; k < 5; k++) dot(black, 50, 31 + k * 14, 4 + r() * 6, 5, r());
      } else {
        rect('#ecd099', 0, 0, 480, 640);
        for (let i = 0; i < 48; i++) {
          c.beginPath();
          c.strokeStyle = i % 3 ? '#ae895a' : '#b48250';
          c.lineWidth = 1.5;
          for (let y = 0; y < 650; y += 3)
            c.lineTo(
              i * 15 -
                100 +
                Math.sin(y * 0.019 + i * 0.11) * 38 +
                Math.sin(y * 0.053 + i * 0.18) * 8 +
                Math.cos(i * 0.26) * 53,
              y,
            );
          c.stroke();
        }
        for (let i = 0; i < 3; i++) dot('#667d476b', 175 + 106 * i, 120 + r() * 340, 88, 173, 0.39);
        for (let i = 0; i < 125; i++)
          line(
            '#5c8999',
            8,
            [240 + 75 * Math.sin(i * 0.06), i * 6],
            [240 + 75 * Math.sin((i + 1) * 0.06), i * 6 + 6],
          );
        dot(cream, 364, 123, 67);
        dot(black, 364, 123, 55);
        poly(cream, [364, 70], [350, 140], [364, 128], [378, 140]);
        poly(orange, [364, 175], [350, 140], [364, 128], [378, 140]);
      }
    },
    28,
  );
}
