// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { B, G, R, face, ring } from './atelier.js';
// Wood edging and the compass seal on the two finished exterior faces.
export function binding(room) {
  const wood = '#be9266',
    field = '#88a387';
  for (const side of [false, true]) {
    const w = side ? 6.88 : 8.155;
    const o = G(side ? room.left : room.back, 'Outer binding', 0, 0, -0.208, Math.PI);
    for (const s of [-1, 1]) B(o, wood, s * (w / 2 - 0.066), 2.659, -0.003, 0.117, 5.173, 0.107, 0.015);
    for (const k of [0.19, 5.186]) B(o, wood, 0, k, 0, w, 0.093, 0.122, 0.013);
    for (let i = -3; i <= 3; i++) B(o, field, (i * w) / 8, 0.813, -0.031, 0.057, 1.255, 0.145, 0.013);
    B(o, wood, 0, 1.501, -0.028, w, 0.089, 0.155, 0.011);
    if (side) continue;
    const g = G(o, 'Engraved badge', 0, 3.27, 0.13);
    g.scale.setScalar(0.738);
    face(g, '#b88a53', 0, 0, 0, 1, 0.083, 84);
    face(g, field, 0, 0, 0.048, 0.94, 0.071, 84);
    for (const q of [0.79, 0.88]) ring(g, '#e0c698', 0, 0, 0.09, q, 0.011);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        l = i % 2 ? 0.38 : 0.643;
      R(
        g,
        '#ead19a',
        [Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0.101],
        [Math.sin(a) * l, Math.cos(a) * l, 0.101],
        0.019,
      );
    }
    ring(g, '#eedab5', 0, 0, 0.097, 0.258, 0.017);
    for (let s of [-1, 1]) {
      B(o, wood, s * (w * 0.312), 3.27, 0.035, w * 0.281, 0.025, 0.079, 0.008);
      B(o, wood, s * (w * 0.177), 3.27, 0.077, 0.096, 0.096, 0.068, 0.015).rotation.z = 0.785;
    }
  }
}
