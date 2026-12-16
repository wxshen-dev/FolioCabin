// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { ridge } from './breeze.js';
import { T, tex, tau, seeded } from './atelier.js';

// The same four ridgelines and forest silhouettes as the sunlit window.
export function moonlitWindow() {
  return tex(800, 1100, (c, w, h) => {
    const stars = seeded(253),
      trees = seeded(701);
    const sky = c.createLinearGradient(0, 0, 0, 910);
    for (const [stop, col] of [
      [0, '#111b39'],
      [0.36, '#284579'],
      [0.61, '#6587ab'],
      [0.74, '#a7afbf'],
      [1, '#262f51'],
    ])
      sky.addColorStop(stop, col);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    function dot(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    }
    function pool(x, y, r, col) {
      const f = c.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, col);
      f.addColorStop(1, '#a2c6f700');
      dot(x, y, r, f);
    }
    for (let i = 0; i < 215; i++) {
      const x = stars() * w,
        y = stars() * 552,
        sz = 0.62 + Math.pow(stars(), 3) * 2.4;
      dot(x, y, sz, i % 4 ? '#ebf6ffcc' : '#fff1bddd');
      if (i % 13 === 0) {
        pool(x, y, 13, '#93baf467');
        c.fillStyle = '#ffffede1';
        c.fillRect(x - 1, y - 7, 2, 14);
        c.fillRect(x - 5, y - 1, 10, 2);
      }
    }
    const mx = 283,
      my = 228;
    pool(mx, my, 236, '#e0ebff87');
    pool(mx, my, 134, '#f8f1c9cc');
    dot(mx, my, 75, '#fff6cf');
    for (let i = 0; i < 90; i++) {
      const a = tau * stars(),
        d = Math.sqrt(stars()) * 65;
      dot(mx + Math.cos(a) * d, my + Math.sin(a) * d, 1 + stars() * 8, '#b7ada026');
    }
    for (let i = 0; i < 19 * 4; i++) trees();
    for (let i = 0; i < 4; i++) {
      const tone = ['#425f86', '#2d496e', '#1a344f', '#102638'][i];
      ridge(c, trees, i, tone);
      if (i === 1 || i === 2) {
        for (const [x, y] of i === 1
          ? [
              [128, 678],
              [555, 644],
              [594, 652],
              [620, 657],
              [690, 659],
            ]
          : [
              [274, 729],
              [366, 725],
              [507, 811],
              [541, 826],
              [692, 814],
              [743, 819],
              [193, 760],
            ]) {
          const r = 8 + stars() * 7;
          c.fillStyle = i === 1 ? '#293f5b' : '#142939';
          c.fillRect(x - r, y - r, r * 2, r * 1.5);
          c.beginPath();
          c.moveTo(x - 1.35 * r, y - r);
          c.lineTo(x, y - r * 2);
          c.lineTo(x + 1.35 * r, y - r);
          c.fill();
          pool(x, y, 31, '#ffb4624f');
          dot(x - r * 0.46, y - r * 0.42, 3.4, '#ffd59b');
          dot(x + r * 0.35, y - r * 0.42, 2.6, '#ffca83');
        }
      }
    }
  });
}
