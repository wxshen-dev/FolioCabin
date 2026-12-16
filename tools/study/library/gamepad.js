// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, B, G, ext, face, ring, contact } from './atelier.js';

// A rounded, two-piece shell. The curved lower edge leaves an open
// space between the grips, even at the scale of the whole bookcase.
export function gamepad(shelf) {
  const stand = G(shelf, 'Shelf gamepad', 1.71, 2.818, 0.284, -0.095);
  const pad = G(stand, 'Controller', 0, 0.239, 0);
  pad.rotation.x = -0.23;
  const teal = '#244945',
    ink = '#202e31',
    cream = '#fff0cc',
    clay = '#bd613e',
    sage = '#639384';
  const shell = new T.Shape();
  shell.moveTo(-0.2, 0.172);
  shell.bezierCurveTo(-0.34, 0.192, -0.37, 0.063, -0.398, -0.102);
  shell.bezierCurveTo(-0.425, -0.25, -0.322, -0.267, -0.262, -0.186);
  shell.bezierCurveTo(-0.2, -0.092, -0.185, -0.096, -0.095, -0.105);
  shell.quadraticCurveTo(0, -0.094, 0.095, -0.105);
  shell.bezierCurveTo(0.185, -0.096, 0.2, -0.092, 0.262, -0.186);
  shell.bezierCurveTo(0.322, -0.267, 0.425, -0.25, 0.398, -0.102);
  shell.bezierCurveTo(0.37, 0.063, 0.34, 0.192, 0.2, 0.172);
  shell.quadraticCurveTo(0, 0.163, -0.2, 0.172);
  ext(pad, teal, shell, 0, 0, -0.075, 0.061, 0.024);
  ext(pad, cream, shell, 0, 0, 0.004, 0.049, 0.024);
  for (const s of [-1, 1]) {
    B(pad, teal, 0.234 * s, 0.184, -0.011, 0.153, 0.058, 0.105, 0.025).rotation.z = -s * 0.11;
    B(pad, teal, 0.233 * s, 0.149, -0.08, 0.116, 0.073, 0.095, 0.027);
    const x = s * 0.114;
    face(pad, sage, x, -0.033, 0.078, 0.072, 0.018);
    face(pad, teal, x, -0.033, 0.091, 0.063, 0.017);
    face(pad, ink, x, -0.033, 0.106, 0.034, 0.032);
    face(pad, ink, x, -0.033, 0.13, 0.054, 0.028);
    ring(pad, '#485651', x, -0.033, 0.144, 0.044, 0.005);
    B(pad, teal, 0.057 * s, 0.092, 0.082, 0.045, 0.015, 0.013, 0.006);
    contact(stand, s * 0.35, 0.002, -0.019, 0.18, 0.15, 0.68);
  }
  const cross = new T.Shape();
  cross.moveTo(-0.025, 0.075);
  for (const [x, y] of [
    [1, 3],
    [1, 1],
    [3, 1],
    [3, -1],
    [1, -1],
    [1, -3],
    [-1, -3],
    [-1, -1],
    [-3, -1],
    [-3, 1],
    [-1, 1],
    [-1, 3],
  ]) {
    cross.lineTo(x * 0.025, y * 0.025);
  }
  ext(pad, ink, cross, -0.254, 0.055, 0.078, 0.025, 0.004);
  for (const [i, col] of [clay, '#d49b37', sage, '#3b647e'].entries()) {
    const a = (i * Math.PI) / 2,
      x = 0.255 + 0.062 * Math.cos(a),
      y = 0.048 + 0.061 * Math.sin(a);
    face(pad, teal, x, y, 0.08, 0.032, 0.014, 24);
    face(pad, col, x, y, 0.099, 0.028, 0.03, 24);
  }
  face(pad, teal, 0, 0.034, 0.08, 0.031, 0.018);
  face(pad, '#dca14d', 0, 0.034, 0.092, 0.016, 0.007);
  // Rest both handles on the wood with the face angled slightly up.
  stand.updateWorldMatrix(true, true);
  const bounds = new T.Box3().setFromObject(pad, true);
  pad.position.y += stand.getWorldPosition(new T.Vector3()).y - bounds.min.y - 0.009;
}
