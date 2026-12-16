import * as T from 'three';
import { batch, group, mat, mesh } from './library/forms.js';
import { paper } from './paint.js';

// Character-facing layout, in millimetres. The split arrow keys share a slot.
// Keep Z, X, C and their right-hand counterparts under the six typing fingers.
const rows = [
  [['esc', 1.4], ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), ['power', 1.2]],
  ['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+', ['delete', 2]],
  [['tab', 1.5], ...'QWERTYUIOP', '[{', ']}', ['\\|', 1.5]],
  [['caps lock', 1.8], ...'ASDFGHJKL', ';:', '\'"', ['return', 2.2]],
  [['shift', 3], ...'ZXCVBNM', ',<', '.>', '/?', ['shift', 3]],
  [
    'fn',
    'control',
    ['option', 1.25],
    ['command', 1.4],
    ['', 5.7],
    ['command', 1.4],
    ['option', 1.25],
    '←',
    'arrows',
    '→',
  ],
];
const stroke = { Z: 'RingL', X: 'MiddleL', C: 'IndexL', ',<': 'IndexR', '.>': 'MiddleR', '/?': 'RingR' };

export function keyLayout(homeZ) {
  const keys = [];
  const zRow = [homeZ + 121, homeZ + 96, homeZ + 64, homeZ + 32, homeZ, homeZ - 32];
  rows.forEach((row, r) => {
    const units = row.map((k) => (Array.isArray(k) ? k[1] : 1));
    const step = 452 / units.reduce((sum, u) => sum + u, 0);
    let edge = 226;
    row.forEach((k, i) => {
      const label = Array.isArray(k) ? k[0] : k;
      const span = units[i] * step,
        x = edge - span / 2,
        z = zRow[r];
      edge -= span;
      const w = span - 3.1,
        h = r === 0 ? 18.5 : 27.7;
      if (label === 'arrows') {
        keys.push({ label: '↑', x, z: z + 7.7, w, h: 12.3, r }, { label: '↓', x, z: z - 7.7, w, h: 12.3, r });
      } else keys.push({ label, x, z, w, h, r, driver: stroke[label] });
    });
  });
  return keys;
}

// Draw the media icons as paths so font fallback cannot turn them into colour emoji.
const speaker = 'M-5 -1.3H-3L0 -3.7V3.7L-3 1.3H-5Z';
const shortcuts = [
  'M0 -1.8A1.8 1.8 0 1 0 .01 -1.8 M0 -3V-4 M0 3V4 M-3 0H-4 M3 0H4',
  'M0 -2.1A2.1 2.1 0 1 0 .01 -2.1 M0 -3.5V-4.5 M0 3.5V4.5 M-3.5 0H-4.5 M3.5 0H4.5 M-3 -3L-2.5 -2.5 M3 3L2.5 2.5 M3 -3L2.5 -2.5 M-3 3L-2.5 2.5',
  'M-4 -3H4V3H-4Z M-4 -1H4 M0 -1V3',
  'M-1 -4A3 3 0 1 0 -.99 -4 M1 1L4 4',
  'M-1.6 -2A1.6 1.6 0 0 1 1.6 -2V0A1.6 1.6 0 0 1 -1.6 0Z M-3 0A3 3 0 0 0 3 0 M0 3V4',
  'M0 -4A4 4 0 1 0 4 0A3.6 3.6 0 0 1 0 -4Z',
  'M-5 0L-.5 -3V3Z M0 0L4.5 -3V3Z',
  'M-4 -3L.4 0L-4 3Z M2 -3V3 M4 -3V3',
  'M5 0L.5 -3V3Z M0 0L-4.5 -3V3Z',
  speaker + 'M2 -1.5L5 1.5 M5 -1.5L2 1.5',
  speaker + 'M2 -2Q4 0 2 2',
  speaker + 'M2 -2Q4 0 2 2 M4 -3.2Q7 0 4 3.2',
];

// Sample one print atlas across the tops and rolled edges of all keys.
// The UVs follow the caps even while the animation depresses them.
const width = 464,
  depth = 184;
function legends(keys, center) {
  const texture = paper(width * 4, depth * 4, (c) => {
    c.scale(4, 4);
    c.translate(width / 2, depth / 2);
    c.fillStyle = '#1a1b22';
    c.fillRect(-width / 2, -depth / 2, width, depth);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const { label, x, z, w, h, r } of keys) {
      c.save();
      c.translate(-x, center - z);
      const face = c.createLinearGradient(0, -h / 2, 0, h / 2);
      face.addColorStop(0, '#383944');
      face.addColorStop(0.12, '#262835');
      face.addColorStop(0.8, '#1c1e29');
      face.addColorStop(1, '#121320');
      c.fillStyle = face;
      c.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
      function write(s, size, y = 0, dx = 0) {
        c.font = '500 ' + size + 'px "Segoe UI Symbol", "Segoe UI", Arial, sans-serif';
        c.fillStyle = '#f6f7ff';
        c.fillText(s, dx, y + 0.35, w - 4);
      }
      if (label === 'power') {
        c.beginPath();
        c.arc(0, 0, 6, 0, Math.PI * 2);
        c.fillStyle = '#10101b';
        c.fill();
        c.lineWidth = 0.8;
        c.strokeStyle = '#747783';
        c.stroke();
      } else if (label === 'esc') write(label, 6.6);
      else if (r === 0) {
        write(label, 4.4, 5.4);
        c.translate(0, -2.3);
        c.lineCap = c.lineJoin = 'round';
        c.lineWidth = 1.1;
        c.strokeStyle = '#f6f7ff';
        c.stroke(new Path2D(shortcuts[Number(label.slice(1)) - 1]));
      } else if (label.length === 2 && r !== 5) {
        write(label[1], 7, -5.9);
        write(label[0], 8.2, 5.1);
      } else if (['control', 'command', 'option'].includes(label)) {
        write({ control: '⌃', command: '⌘', option: '⌥' }[label], 9, -5.3);
        write(label, 5.4, 6.4);
      } else if (r === 5) write(label, 8.5);
      else if (label.length > 2) write(label, 6.9, 4);
      else write(label, 10.3);
      if (label === 'caps lock') {
        c.fillStyle = '#8cc793';
        c.beginPath();
        c.arc(-w / 2 + 6, -h / 2 + 5, 1.25, 0, Math.PI * 2);
        c.fill();
      }
      if (label === 'F' || label === 'J') {
        c.fillStyle = '#9a9ca5';
        c.fillRect(-3, 8.8, 6, 0.85);
      }
      c.restore();
    }
  });
  texture.anisotropy = 8;
  return texture;
}

// A small rolled edge and a flat top read clearly even in a grazing view.
function capFace({ w, h, x, z }, center) {
  const shape = new T.Shape();
  const a = w / 2 - 1,
    b = h / 2 - 1,
    r = Math.min(3, b * 0.6);
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.quadraticCurveTo(a, -b, a, -b + r);
  shape.lineTo(a, b - r);
  shape.quadraticCurveTo(a, b, a - r, b);
  shape.lineTo(-a + r, b);
  shape.quadraticCurveTo(-a, b, -a, b - r);
  shape.lineTo(-a, -b + r);
  shape.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 4,
    bevelSize: 1,
    bevelThickness: 1,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 - (x + position.getX(i)) / width, 0.5 + (z - center + position.getZ(i)) / depth);
  }
  return geo;
}
export function keyboard(scene, contacts) {
  // The wardrobe GLB contains a desktop monitor and a separate mechanical keyboard.
  // Retain their animation nodes, replacing only the renderable surfaces in the study.
  scene.getObjectByName('Furniture').visible = false;
  const board = group(scene, 'Laptop keys');
  board.position.y = contacts.desk * 0.001;
  board.scale.setScalar(0.001);
  const depths = contacts.keys.map((key) => key[2]);
  const homeZ = (Math.min(...depths) + Math.max(...depths)) / 2;
  const center = homeZ + 43;
  const keys = keyLayout(homeZ);
  const map = legends(keys, center);
  const caps = mat('#ffffff', {
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    emissiveIntensity: 0.28,
    roughness: 0.58,
    metalness: 0.08,
  });
  const top = contacts.keysTop - contacts.desk;
  for (const key of keys) {
    const cap = mesh(board, 'Keycap ' + key.label, capFace(key, center), caps, key.x, top - 5, key.z);
    if (key.driver) {
      const driver = scene.getObjectByName('Key' + key.driver);
      for (const part of driver.children) part.visible = false;
      driver.attach(cap);
    }
  }
  batch(board);
}
