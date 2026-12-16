import * as T from 'three';
import { finish, group, pi } from './model.js';
import { paper } from './paint.js';
import { arc, disk, loop, mesh, sphere } from './orbital/forms.js';

// Draw the pattern in cloth space so it follows the folds and their normals.
export function woven(color, paint, roughness = 0.86) {
  const map = paper(
    512,
    512,
    (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 512);
      paint(c);
      for (let i = 0; i < 512; i += 3) {
        c.fillStyle = '#fff3d614';
        c.fillRect(i, 0, 1, 512);
        c.fillStyle = '#170e1718';
        c.fillRect(0, i, 512, 1);
      }
    },
    17,
  );
  return finish('#ffffff', map, roughness);
}

function plum(c) {
  const thread = '#edd4a0';
  c.strokeStyle = thread;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(256, 256, 225, 0, pi * 2);
  c.stroke();
  c.setLineDash([6, 5]);
  c.beginPath();
  c.arc(256, 256, 211, 0, pi * 2);
  c.stroke();
  c.setLineDash([]);
  c.lineCap = 'round';
  for (const [width, line] of [
    [13, 'M64 373 Q148 362 201 275 T351 166 L390 127'],
    [8, 'M149 334 Q123 273 172 192 L160 146 M238 230 Q244 160 284 111'],
    [6, 'M184 296 Q274 316 316 264 L391 259 M292 184 L326 205 L386 188'],
  ]) {
    c.lineWidth = width;
    c.strokeStyle = '#54342c';
    c.stroke(new Path2D(line));
    c.lineWidth = width * 0.28;
    c.strokeStyle = thread;
    c.stroke(new Path2D(line));
  }
  for (const [x, y, s] of [
    [172, 180, 24],
    [145, 252, 15],
    [241, 222, 28],
    [286, 120, 14],
    [351, 157, 23],
    [381, 190, 12],
    [303, 277, 19],
    [385, 257, 12],
    [149, 331, 21],
    [212, 298, 13],
  ]) {
    for (let n = 0; n < 5; n++) {
      const a = (n * 2 * pi) / 5 + x;
      c.beginPath();
      c.ellipse(x + s * Math.cos(a), y + s * Math.sin(a), s * 0.84, s * 0.72, a, 0, pi * 2);
      c.fillStyle = s < 20 ? '#e27b59' : '#fff1cb';
      c.fill();
    }
    c.fillStyle = '#d49c42';
    c.beginPath();
    c.arc(x, y, s * 0.42, 0, 2 * pi);
    c.fill();
  }
}

export function moonPurse(anchor) {
  const silk = woven('#24665d', plum, 0.63);
  const gold = finish('#e7af55', null, 0.38, 0.49);
  const cord = finish('#862f23');
  const jade = finish('#9dd2ae', null, 0.32);
  const p = group(anchor, 0, -0.39, 0.024);
  const shell = new T.SphereGeometry(1, 56, 32);
  const { position, uv } = shell.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) / 2, 0.5 + position.getY(i) / 2);
  const body = mesh(p, silk, 0, 0, 0, shell);
  body.scale.set(0.208, 0.19, 0.086);
  loop(p, gold, 0, 0, 0, 0.205, 0.006).scale.y = 0.916;
  arc(p, cord, 0.009, [
    [-0.043, 0.355, -0.013],
    [-0.02, 0.386, -0.022],
    [0, 0.39, -0.024],
    [0.02, 0.386, -0.022],
    [0.043, 0.355, -0.013],
  ]);
  for (const side of [-1, 1]) {
    arc(p, cord, 0.009, [
      [side * 0.043, 0.355, -0.013],
      [side * 0.118, 0.216, 0],
      [side * 0.154, 0.143, 0.006],
    ]);
    loop(p, gold, side * 0.15, 0.135, 0.006, 0.016, 0.0045);
    sphere(p, jade, side * 0.13, 0.192, 0, 0.014);
    sphere(p, gold, side * 0.018, 0.196, 0.01, 0.015);
  }
  arc(p, gold, 0.011, [
    [-0.157, 0.121, 0.012],
    [-0.073, 0.173, 0.016],
    [0, 0.184, 0.016],
    [0.073, 0.173, 0.016],
    [0.157, 0.121, 0.012],
  ]);
  const knot = group(p, 0.167, -0.094, 0.04);
  arc(knot, cord, 0.005, [
    [0.021, 0.034, -0.042],
    [0, 0, 0.009],
    [0, -0.056, 0.01],
  ]);
  sphere(knot, jade, 0, -0.023, 0.01, 0.021);
  disk(knot, gold, 0, -0.051, 0.01, 0.015, 0.017);
  for (let i = 0; i < 9; i++) {
    const a = (2 * i * pi) / 9;
    const strand = disk(
      knot,
      i % 3 ? cord : '#c64e2f',
      0.012 * Math.cos(a),
      -0.11,
      0.01 + 0.012 * Math.sin(a),
      0.009,
      0.104,
      0.0045,
      6,
    );
    strand.rotation.z = 0.095 * Math.cos(a);
    strand.rotation.x = -0.095 * Math.sin(a);
  }
}

function waves(c) {
  c.fillStyle = '#192c44';
  c.fillRect(0, 0, 512, 90);
  for (let row = 0; row < 7; row++) {
    for (let x = (row % 2) * -32; x <= 512; x += 64) {
      const y = 220 + row * 32;
      for (let r = 32; r > 0; r -= 8) {
        c.beginPath();
        c.ellipse(x, y, r, r * 1.55, 0, pi, 2 * pi);
        c.fillStyle = '#29496a';
        c.fill();
        c.strokeStyle = row === 6 ? '#e0b16f' : '#bed4cf';
        c.lineWidth = 2;
        c.stroke();
      }
    }
  }
  c.fillStyle = '#1a304b';
  c.fillRect(0, 409, 512, 103);
  c.fillStyle = '#e0b16f';
  c.fillRect(0, 411, 512, 4);
}

export function kinchaku(anchor) {
  const p = group(anchor, 0, -0.41, 0.025);
  const rope = finish('#aa4928');
  const bead = finish('#d89a50', null, 0.45);
  // Wider pleats at the gathered neck and a rounded, nearly flat base.
  const profile = [
    [0.001, -0.19],
    [0.135, -0.19],
    [0.176, -0.178],
    [0.195, -0.149],
    [0.204, -0.1],
    [0.205, -0.04],
    [0.197, 0.028],
    [0.176, 0.094],
    [0.145, 0.129],
    [0.118, 0.151],
    [0.115, 0.163],
    [0.13, 0.183],
    [0.144, 0.202],
    [0.14, 0.21],
    [0.107, 0.206],
    [0.001, 0.157],
  ];
  const shape = new T.LatheGeometry(
    profile.map((v) => new T.Vector2(...v)),
    96,
  );
  const { position, uv } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * 2 * pi,
      y = position.getY(i);
    const pleat = Math.sin(a * 11 + y * 3) + 0.42 * Math.sin(a * 7 - y * 5);
    const rise = Math.max(0, (y + 0.16) / 0.37);
    const k = 1 + pleat * (0.015 + 0.072 * rise ** 3);
    position.setXYZ(i, position.getX(i) * k, y + 0.009 * rise ** 5 * pleat, position.getZ(i) * k * 0.61);
    uv.setY(i, (y + 0.23) / 0.47);
  }
  shape.computeVertexNormals();
  mesh(p, woven('#29496a', waves), 0, 0, 0, shape).rotation.y = pi;
  for (const s of [-1, 1]) {
    arc(p, rope, 0.009, [
      [-0.12, 0.146, 0],
      [-0.09, 0.273, s * 0.02],
      [0, 0.41, -0.025],
      [0.09, 0.273, s * 0.02],
      [0.12, 0.146, 0],
    ]);
    const belt = loop(p, rope, 0, 0.155 + s * 0.009, 0, 0.129, 0.009);
    belt.rotation.x = pi / 2;
    belt.scale.y = 0.65;
    arc(p, rope, 0.0065, [
      [0, 0.16, 0.086],
      [s * 0.074, 0.159, 0.086],
      [s * 0.068, 0.117, 0.113],
      [0, 0.15, 0.092],
      [s * 0.04, 0.052 + s * 0.023, 0.133],
    ]);
    sphere(p, bead, s * 0.04, 0.052 + s * 0.023, 0.133, 0.015);
  }
  sphere(p, bead, 0, 0.152, 0.1, 0.02);
}
