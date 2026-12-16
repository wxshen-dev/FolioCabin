import { T, plane, pi, paper, finish, random } from './craft.js';
export function celadon() {
  const glaze = paper(
    512,
    512,
    (c) => {
      const rnd = random(417),
        gradient = c.createLinearGradient(0, 0, 0, 512);
      for (const [t, col] of [
        [0, '#86703e'],
        [0.1, '#aaa77e'],
        [0.43, '#e4d5a6'],
        [0.7, '#939e73'],
        [0.95, '#535b46'],
        [1, '#3d3a21'],
      ])
        gradient.addColorStop(t, col);
      c.fillStyle = gradient;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 12500; i++) {
        const x = rnd() * 512,
          y = rnd() * 512;
        c.fillStyle = i % 2 ? '#56402652' : '#fff1cf7d';
        c.beginPath();
        c.ellipse(x, y, 0.71 + rnd() * 1.02, 1 + 4 * rnd(), 0, 0, 2 * pi);
        c.fill();
      }
      for (let i = 0; i < 512; i += 0.5) {
        const p = 295 + 8 * Math.sin(i * 0.072) + 24 * Math.sin(i * 0.034) + rnd() * 10;
        c.fillStyle = '#fff0cd42';
        c.fillRect(i, 136, 1, p - 136);
        c.fillStyle = '#796f3949';
        c.fillRect(i, p, 1, 11);
      }
    },
    21,
  );
  const m = finish('white', glaze, 0.217, 0.057);
  m.bumpMap = glaze;
  m.bumpScale = 0.00155;
  return m;
}
// Project the translucent wood lattice and irregular leaf gaps on the rush mat.
export function paperLight(root, dusk) {
  const rnd = random(3207);
  const dapple = paper(640, 960, (c) => {
    const g = c.createLinearGradient(0, 0, 640, 0);
    g.addColorStop(0, '#ffe992ca');
    g.addColorStop(0.36, '#ffdd8895');
    g.addColorStop(1, '#ffa44100');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 960);
    c.globalCompositeOperation = 'destination-out';
    c.filter = 'blur(2px)';
    for (let i = -4; i < 19; i++) {
      c.strokeStyle = i % 4 ? '#0009' : '#000d';
      c.lineWidth = i % 4 ? 5 : 11;
      c.beginPath();
      c.moveTo(0, i * 69);
      c.lineTo(646, i * 69 - 220);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) c.fillRect(38 + i * 113, 0, 7, 960);
    c.filter = 'blur(5px)';
    for (let i = 0; i < 57; i++) {
      const x = 640 * rnd(),
        y = 960 * rnd();
      c.fillStyle = '#0008';
      for (let j = 0; j < 10; j++) {
        c.beginPath();
        c.ellipse(
          x + 105 * rnd() - 51,
          y + 72 * rnd() - 36,
          19 * rnd() + 9,
          6 + rnd() * 8,
          rnd() * pi,
          0,
          pi * 2,
        );
        c.fill();
      }
    }
    c.filter = 'none';
    const fade = c.createLinearGradient(0, 0, 0, 960);
    for (const [t, v] of [
      [0, '#000'],
      [0.224, '#0000'],
      [0.78, '#0000'],
      [1, '#000'],
    ])
      fade.addColorStop(t, v);
    c.fillStyle = fade;
    c.fillRect(0, 0, 640, 960);
  });
  const m = new T.MeshBasicMaterial({
    map: dapple,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.54,
    depthWrite: false,
  });
  plane(root, -0.661, 0.001, 0.147, 1.462, 2.603, m).rotation.x = -pi / 2;
  return () => {
    m.opacity = 0.554 * (1 - dusk.value);
  };
}
