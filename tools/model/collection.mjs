// Tailoring on the original draped block. Pattern coordinates are shared with
// the facing, piping and pockets, so every stitch follows the folds.
import { pullover } from './autumn.mjs';
import { trousers } from './wardrobe.mjs';
import { shoes } from './shoes.mjs';
import { grid, egg, seam as stitchLine, sweep, sides, V, sin, cos, soft, col, PI } from './shapes.mjs';

const seam = (path, width, dye, kind) =>
  stitchLine(path, width, dye, kind, { steps: Math.max(9, path.length), n: 6 });
const patterns = {
  '02': ['#b35737', '#813b2a', '#e8a26b', 'cargo', 'runners'],
  '04': ['#4c6957', '#3c5749', '#afaf82', 'indigo', 'boots'],
  '05': ['#628199', '#49637d', '#94acb9', 'pleats', 'hightops'],
  '06': ['#f9edd5', '#2f4460', '#284462', null, null],
};
export function dress(member) {
  const [base, rib, thread, leg, foot] = patterns[member];
  const bomber = member === '02',
    worker = member === '04',
    cardigan = member === '05',
    striped = member === '06';
  const depth = bomber ? 602 : worker ? 576 : 662;
  const opening = (y) => Math.max(0, (depth - y) / (depth - 492)) * 58;
  const body = (u, v, p) => {
    if (striped) {
      const phase = (p.y - 514) % 32;
      return col(base).lerp(col(thread), p.y < 514 ? 0 : soft((phase - 4) / 5) * soft((22 - phase) / 5));
    }
    if (p.z > 60 && Math.abs(p.x) < opening(p.y)) return col('#ffefd9');
    return col(base).multiplyScalar(cardigan ? 0.955 + 0.091 * cos(u * PI * 128) : 1);
  };
  function trim(stitch) {
    const path = (n, sample) => Array.from({ length: n + 1 }, (_, i) => sample(i / n));
    const pin = (x, y, d = 6) => stitch(x, y, d);
    if (striped) {
      // Bound neck, inset shoulder buttons and a tiny woven tab.
      for (const x of [85, 106, 127])
        egg(pin(x, 500 + (x - 85) * 0.55, 5), [6, 5, 5], '#bd8748', 'metal', 14, 10);
      for (const y of [789, 796, 803])
        seam([pin(-112, y), pin(-102, y), pin(-96, y)], 3.7, y === 796 ? '#f9edd5' : '#bb533e');
      return;
    }
    for (const s of sides) {
      const edge = (t, offset, d) => {
        const y = 486 + (834 - 486) * t;
        return pin(s * (opening(y) + offset), y, d);
      };
      const width = cardigan ? 14 : bomber ? 6 : 10;
      sweep(
        path(68, (t) => edge(t, width * 0.62, 3)),
        [width, 5],
        rib,
        'fabric',
        { steps: 83, n: 12 },
      );
      seam(
        path(68, (t) => edge(t, width * 1.3, 7)),
        1.15,
        thread,
      );
      if (bomber) {
        seam(
          path(58, (t) => edge(t, 0.6, 8)),
          2.2,
          '#d8ad73',
          'metal',
        );
        for (let k = 0; k < 35; k++)
          egg(edge(0.333 + k * 0.019, 0.9, 9), [2.4, 1.5, 1.5], '#ffdaa7', 'metal', 8, 5);
        const pocket = (t) => pin(s * (124 - 46 * t), 702 + 82 * t, 3);
        sweep(path(22, pocket), [9, 4], rib);
        seam(
          path(22, (t) => pin(s * (116 - 46 * t), 698 + 82 * t, 6)),
          1.25,
          thread,
        );
      } else {
        const patch = (u, t, raised = false) => {
          const x = worker ? 43 + 79 * u : 46 + 85 * u;
          const y = worker ? 590 + 95 * t + 13 * t * (1 - Math.abs(2 * u - 1)) : 710 + 88 * t + 5 * u;
          return V(...pin(s * x, y, raised ? 11 : 5 + 1.4 * sin(PI * u)));
        };
        const panel = (point, color) => {
          grid(19, 25, point, color, 'fabric', false, s < 0);
          for (const e of [0, 1]) {
            seam(
              path(22, (t) => point(t, e).toArray()),
              1.5,
              rib,
            );
            seam(
              path(22, (t) => point(e, t).toArray()),
              1.3,
              thread,
            );
          }
        };
        panel(patch, cardigan ? '#597791' : '#567362');
        if (worker) {
          panel((u, t) => patch(u, t * 0.26, true), '#506f5a');
          egg(patch(0.5, 0.19, true).toArray(), [5, 5, 3], '#d4ae70', 'metal', 12, 9);
          const collar = (u, t) =>
            V(...pin(s * (47 + 65 * u - 9 * t), 482 + u * 28 + t * (30 + 49 * u), 10 + 11 * t));
          grid(24, 20, collar, '#567664', 'fabric', false, s < 0);
          seam(
            path(20, (t) => collar(t, 1).toArray()),
            2.4,
            rib,
          );
          seam(
            path(20, (t) => collar(1, t).toArray()),
            1.7,
            thread,
          );
        } else
          sweep(
            path(16, (u) => patch(u, 0).toArray()),
            [8, 4],
            rib,
          );
      }
    }
    if (bomber) {
      egg(pin(0, 609, 13), [7, 12, 5], '#e3b37c', 'metal', 16, 10);
      seam([pin(0, 614, 17), pin(1, 628, 17), pin(2, 638, 15)], 4, '#72402a', 'leather');
    } else {
      const n = worker ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const y = depth + 7 + (i * (802 - depth)) / (n - 1),
          r = worker ? 7 : 10;
        egg(pin(1, y, 10), [r, r, 4], worker ? '#ddbf91' : '#704734', 'leather', 18, 12);
        for (const s of sides) egg(pin(1 + s * r * 0.31, y, 14), [1.4, 1.4, 1], '#3c251e', 'leather', 8, 6);
      }
    }
  }
  pullover({ body, rib, striped, trim });
  trousers(false, true, false, leg);
  shoes(false, false, foot);
}
