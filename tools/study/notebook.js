import * as T from 'three';
import { group, mesh, box, mat, ball } from './library/forms.js';
import { makeEditor, readingPoint } from './library/live-screen.js';
import { keyboard } from './keyboard.js';
import { paper } from './paint.js';

// Thin panels need an in-plane corner radius independent of the edge bevel.
function profile(w, h, r) {
  const a = w / 2,
    b = h / 2,
    p = new T.Shape();
  p.moveTo(-a + r, -b);
  p.lineTo(a - r, -b);
  p.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
  p.lineTo(a, b - r);
  p.absarc(a - r, b - r, r, 0, Math.PI / 2);
  p.lineTo(-a + r, b);
  p.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
  p.lineTo(-a, -b + r);
  p.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  p.closePath();
  return p;
}
function panel(p, name, m, x, y, z, w, h, d, r, b, flat = false) {
  const g = new T.ExtrudeGeometry(profile(w - 2 * b, h - 2 * b, r - b), {
    depth: d - 2 * b,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 3,
    curveSegments: 9,
  });
  g.center();
  // A continuous normal over the machined roll stops the fine metal edge
  // breaking into glints as the view changes. Leave the broad faces planar.
  if (m.metalness > 0.5) {
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const dx = x - T.MathUtils.clamp(x, r - w / 2, w / 2 - r);
      const dy = y - T.MathUtils.clamp(y, r - h / 2, h / 2 - r);
      const nz = Math.sign(z) * T.MathUtils.clamp((Math.abs(z) - d / 2 + b) / b, 0, 1);
      const scale = Math.sqrt(1 - nz * nz) / (Math.hypot(dx, dy) || 1);
      normal.setXYZ(i, dx * scale, dy * scale, nz);
    }
  }
  const o = mesh(p, name, g, m, x, y, z);
  if (flat) o.rotation.x = -Math.PI / 2;
  return o;
}
function print(p, name, m, x, y, z, w, h, r, flat = false) {
  const g = new T.ShapeGeometry(profile(w, h, r), 12),
    v = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < v.count; i++) uv.setXY(i, 0.5 + v.getX(i) / w, 0.5 + v.getY(i) / h);
  const o = mesh(p, name, g, m, x, y, z);
  if (flat) {
    o.rotation.x = -Math.PI / 2;
    o.rotation.z = Math.PI;
  } else o.rotation.y = Math.PI;
  o.castShadow = false;
  return o;
}
// A bead-blasted finish has no fixed light bands or directional brush marks.
// Share a seamless, mipmapped grain across the actual case and palm rest.
function aluminium() {
  const size = 256,
    pixels = new Uint8Array(size * size * 4);
  let seed = 1973;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const v = 224 + (seed >>> 27);
    pixels[i] = pixels[i + 1] = pixels[i + 2] = v;
    pixels[i + 3] = 255;
  }
  const grain = new T.DataTexture(pixels, size, size);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(1.65, 1.65);
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return mat('#c7d9e9', { map: grain, roughnessMap: grain, metalness: 0.63, roughness: 0.564 });
}
// Cut the wells out of one top plate so the key caps sit just proud of the metal.
function palmRest(g, silver) {
  const deck = profile(1.982, 1.156, 0.069);
  for (const [z, w, d, r] of [
    [0.078, 1.544, 0.635, 0.033],
    [-0.435, 0.776, 0.314, 0.021],
  ]) {
    const outline = profile(w, d, r).getPoints(8);
    for (const p of outline) p.y -= z + 0.06;
    deck.holes.push(new T.Path(outline));
  }
  const shell = new T.ExtrudeGeometry(deck, {
    depth: 0.029,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
    curveSegments: 9,
  });
  mesh(g, 'Aluminium palm rest', shell, silver, 0, 0.031, -0.06).rotation.x = -Math.PI / 2;
}
function speakers(g, silver) {
  // Print the perforations on the same aluminium finish as the palm rest.
  const grille = paper(160, 784, (c) => {
    c.fillStyle = '#383942';
    for (let row = 0; row < 95; row++) {
      for (let col = 0; col < 18; col++) {
        c.beginPath();
        c.arc(10 + 8 * col + (row % 2) * 4, 12 + row * 8, 2.3, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  const holes = mat('#ffffff', {
    map: grille,
    transparent: true,
    depthWrite: false,
    roughness: silver.roughness,
  });
  for (const s of [-1, 1])
    print(g, 'Perforated stereo grille', holes, s * 0.885, 0.0647, 0.078, 0.126, 0.637, 0.012, true);
}

// Keep the hinge and screen fixed while the palm rest extends towards the sitter.
export function notebook(scene, contacts) {
  keyboard(scene, contacts);
  const g = group(scene, 'Studio notebook');
  const scale = 0.301;
  g.position.set(0, contacts.desk * 0.001, 0.511 - 0.456 * scale);
  g.scale.setScalar(scale);
  const silver = aluminium();
  const edge = mat('#d0dce7', { metalness: 0.72, roughness: 0.46 });
  const black = mat('#14151d', { metalness: 0.2, roughness: 0.38 });
  panel(g, 'Undercase', silver, 0, 0.015, -0.06, 1.972, 1.149, 0.026, 0.071, 0.007, true);
  panel(g, 'Precision edge', edge, 0, 0.028, -0.06, 1.99, 1.164, 0.009, 0.074, 0.003, true);
  palmRest(g, silver);
  panel(g, 'Recessed key bed', mat('#0b0b12'), 0, 0.042, 0.078, 1.554, 0.645, 0.024, 0.034, 0.004, true);
  panel(
    g,
    'Trackpad bevel',
    mat('#515865', { metalness: 0.59, roughness: 0.44 }),
    0,
    0.0586,
    -0.435,
    0.785,
    0.322,
    0.0023,
    0.026,
    0.0008,
    true,
  );
  panel(
    g,
    'Glass trackpad',
    mat('#b4bfcb', { roughness: 0.52, metalness: 0.48 }),
    0,
    0.0616,
    -0.435,
    0.765,
    0.303,
    0.0023,
    0.021,
    0.0007,
    true,
  );
  panel(
    g,
    'Front lip',
    mat('#929dae', { metalness: 0.55, roughness: 0.41 }),
    0,
    0.048,
    -0.641,
    0.31,
    0.016,
    0.005,
    0.006,
    0.001,
  );
  speakers(g, silver);
  for (const s of [-1, 1]) {
    for (const z of [0.16, 0.261])
      box(g, 'USB ports', s * 0.995, 0.036, z, 0.003, 0.013, 0.059, black, 0.001);
  }
  box(g, 'Continuous black hinge', 0, 0.065, 0.453, 1.616, 0.041, 0.081, black, 0.017);
  for (const s of [-1, 1])
    box(g, 'Clutch housing', s * 0.86, 0.065, 0.453, 0.104, 0.043, 0.074, silver, 0.017);
  const lid = group(g, 'Screen assembly');
  lid.position.set(0, 0.038, 0.456);
  // Stand the display a little taller around the hinge, leaving the deck and keyboard fixed.
  lid.rotation.x = 0.212;
  lid.scale.y = 1.036;
  const satin = silver.clone();
  satin.color.set('#d5dbe2');
  satin.metalness = 0.502;
  satin.roughness = 0.59;
  panel(lid, 'Satin top case', satin, 0, 0.552, 0.00075, 1.988, 1.104, 0.0335, 0.069, 0.011);
  panel(
    lid,
    'Glass display surround',
    mat('#070910', { roughness: 0.21 }),
    0,
    0.551,
    -0.0155,
    1.976,
    1.081,
    0.011,
    0.066,
    0.003,
  );
  const display = makeEditor();
  const editorWidth = 1.91,
    editorHeight = 1.007;
  const editor = print(
    lid,
    'Valley editor',
    new T.MeshBasicMaterial({ map: display.map, toneMapped: false }),
    0,
    0.563,
    -0.0218,
    editorWidth,
    editorHeight,
    0.037,
  );

  panel(lid, 'Camera island', black, 0, 1.051, -0.022, 0.195, 0.039, 0.003, 0.012, 0.001);
  ball(
    lid,
    'Lens',
    0,
    1.05,
    -0.025,
    0.008,
    0.008,
    0.003,
    mat('#33435a', { metalness: 0.66, roughness: 0.17 }),
  );

  const cover = group(lid, 'Sticker surface');
  cover.position.set(0, 0.567, 0.018);
  cover.scale.setScalar(1 / scale);
  function focus(typing) {
    const [x, y] = readingPoint(typing);
    return editor.localToWorld(new T.Vector3(x * editorWidth, y * editorHeight, 0));
  }
  return { cover, draw: display.draw, focus };
}
