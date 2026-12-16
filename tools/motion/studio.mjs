import { furniture } from './furniture.mjs';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v, X, Y, Z, rot } from './skeleton.mjs';
import { seat, seatFront, desk } from './seating.mjs';
import { keysTop, cup } from './pose.mjs';

export const loop = [
    [-53, 40, 0],
    [-74, 48, 0],
    [-91, 43, 2],
    [-96, 19, 1],
    [-96, -19, -1],
    [-89, -45, -5],
    [-73, -48, 0],
    [-46.5, -40, 0],
  ],
  pipe = 8.6;
// Dimensions in mm. Parts with the same material batch together, except
// moving keys, the mug and typed contact markers.
export function studio(doc) {
  const { g, add } = doc,
    materials = new Map(),
    moving = new Map(),
    groups = new Map();
  const stage = g.scenes[0];
  function group(name, parent) {
    const id = g.nodes.push({ name, children: [] }) - 1;
    (parent === undefined ? stage.nodes : g.nodes[parent].children).push(id);
    return id;
  }
  const root = group('Workbench'),
    props = group('Furniture', root),
    mug = group('Mug', root);
  g.nodes[mug].translation = cup.home.clone().multiplyScalar(0.001).toArray();
  const cream = 'ffedcd',
    teal = '286461',
    navy = '233b47';
  function put(geom, color, at, rotation = null, parent = props) {
    if (rotation) geom.applyQuaternion(rotation);
    geom.translate(...at);
    const key = parent + '/' + color;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(geom.index ? geom.toNonIndexed() : geom);
  }
  const box = (at, size, r, col, rotation = null, parent) =>
    put(new RoundedBoxGeometry(...size, 2, r), col, at, rotation, parent);
  const ball = (at, size, col, rotation = null, parent) =>
    put(new T.SphereGeometry(1, 24, 16).scale(...size), col, at, rotation, parent);
  function rod(a, b, r, col, end = r, parent) {
    const start = v(...a),
      stop = v(...b),
      d = stop.clone().sub(start);
    put(
      new T.CylinderGeometry(end, r, d.length(), 24),
      col,
      start.lerp(stop, 0.5).toArray(),
      new T.Quaternion().setFromUnitVectors(Y, d.normalize()),
      parent,
    );
  }
  function tube(rows, r, col, parent) {
    const c = new T.CatmullRomCurve3(rows.map((a) => v(...a)));
    put(new T.TubeGeometry(c, 36, r, 10, false), col, [0, 0, 0], null, parent);
  }
  function profile(path, col, parent, center = [0, 0, 0]) {
    put(
      new T.LatheGeometry(
        path.map(([x, y]) => new T.Vector2(x, y)),
        64,
      ),
      col,
      center,
      null,
      parent,
    );
  }
  const pads = furniture(doc, root, group);
  // Compact desktop terminal, towards the left as seen by the character.
  const sx = 69;
  box([sx, desk + 6, 530], [204, 12, 111], 6, navy);
  box([sx, desk + 46, 551], [78, 84, 25], 10, teal);
  const tilt = rot(X, 0.125),
    screen = (x, y, z) =>
      v(x, y, z)
        .applyQuaternion(tilt)
        .add(v(sx, desk + 170, 542))
        .toArray();
  box(screen(0, 0, 0), [413, 267, 33], 16, teal, tilt);
  box(screen(0, 3, -15), [396, 240, 10], 5, navy, tilt);
  box(screen(0, 3, -20), [376, 218, 4], 2, '183649', tilt);
  // Warm lights and a minimal code editor on the working side.
  for (let i = 0; i < 3; i++)
    ball(screen(165 - i * 12, 95, -23), [3.5, 3.5, 1.7], ['ea7751', 'faca73', '74c7a9'][i], tilt);
  box(screen(0, 81, -23), [373, 1.6, 1], 0.4, '406273', tilt);
  for (let i = 0; i < 10; i++) {
    const a = 151 - (i % 4) * 14,
      b = 28 + ((i * 17) % 61);
    box(screen(165, 63 - i * 16, -23), [7, 3, 1], 0.4, '579395', tilt);
    box(screen(a - b / 2, 63 - i * 16, -23), [b, 4, 1], 0.5, i % 3 ? '91d3b9' : 'ed9b78', tilt);
    box(screen(a - b - 25, 63 - i * 16, -23), [37, 4, 1], 0.5, i % 2 ? '87adce' : 'ffdc91', tilt);
  }
  ball(screen(-100, 17, -24), [37, 37, 2], 'fbb862', tilt);
  ball(screen(-114, 27, -26), [31, 31, 2], '183649', tilt);
  for (let i = 0; i < 13; i++)
    ball(
      screen(-63 - ((i * 37) % 106), 65 - ((i * 23) % 133), -24),
      [1 + (i % 2), 1 + (i % 2), 0.8],
      cream,
      tilt,
    );
  box(screen(0, -119, -17), [5, 5, 3], 1, 'a1d8bf', tilt);
  for (let i = -4; i <= 4; i++) box(screen(i * 10, 90, 16), [4, 31, 3], 1.4, '1c4749', tilt);
  // Inlaid cabin on the back of the monitor.
  for (const s of [-1, 1])
    box(screen(s * 11, 5, 17), [34, 6, 3], 1.3, cream, tilt.clone().multiply(rot(Z, -s * 0.7)));
  box(screen(0, -8, 17), [32, 5, 3], 1.3, cream, tilt);
  box(screen(0, -23, 17), [64, 3, 3], 1.3, '79aaa0', tilt);

  box([0, desk + 6, 356], [353, 12, 132], 6, navy);
  box([0, desk + 11, 356], [349, 5, 128], 2, '54827d');
  const keys = [];
  for (let j = 0; j < 5; j++) {
    for (let i = -7; i <= 7; i++) {
      if (j === 0 && Math.abs(i) < 3 && i !== 0) continue;
      const space = j === 0 && i === 0,
        x = i * 22.8,
        z = 356 + (j - 2) * 24;
      const label = j === 2 ? { 3: 'Index', 4: 'Middle', 5: 'Ring' }[Math.abs(i)] : null;
      let parent = props;
      if (label) {
        const id = label + (i > 0 ? 'L' : 'R');
        parent = group('Key' + id, root);
        moving.set(id, parent);
      }
      const col = i === 7 && j === 4 ? 'eb7951' : j === 0 || Math.abs(i) === 7 ? '82b0a6' : cream;
      box([x, keysTop - 5, z], [space ? 111 : 20.9, 10, 21.4], 3, col, null, parent);
      if (!space) box([x + 3, keysTop, z + 3], [4, 1, 1.8], 0.4, navy, null, parent);
      keys.push([x, keysTop, z]);
    }
  }
  // Glazed stoneware, open rim, matte interior and hand-sized loop.
  const tea = group('Tea', mug);
  g.nodes[tea].translation = [0, 0.031, 0];
  put(new T.CircleGeometry(48.35, 64).rotateX(-Math.PI / 2), '8f4823', [0, 0, 0], null, tea);
  const glaze = 'cf6041';
  profile(
    [
      [0, -57],
      [36, -57],
      [43, -54],
      [46, -46],
      [55, 49],
      [55, 55],
      [53, 57],
    ],
    glaze,
    mug,
  );
  profile(
    [
      [53, 57],
      [50, 55],
      [49, 48],
      [41, -46],
      [0, -46],
    ],
    'ffe4bc',
    mug,
  );
  profile(
    [
      [46.9, -36],
      [47.45, -30],
      [47.6, -28],
      [48, -24],
    ],
    cream,
    mug,
  );
  tube(loop, pipe, glaze, mug);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    if (i === 9) continue;
    ball([50 * Math.sin(a), 3, 50 * Math.cos(a)], [3.3, 3.6, 1.7], cream, rot(Y, a), mug);
  }
  for (const [key, list] of groups) {
    const [parent, color] = key.split('/');
    const geo = mergeGeometries(list).scale(0.001, 0.001, 0.001);
    if (!materials.has(color))
      materials.set(
        color,
        g.materials.push({
          name: 'Studio_' + color,
          pbrMetallicRoughness: {
            baseColorFactor: [...new T.Color('#' + color).toArray(), 1],
            metallicFactor: 0,
            roughnessFactor: color === glaze ? 0.29 : 0.66,
          },
        }) - 1,
      );
    const attributes = {
      POSITION: add(geo.attributes.position.array, 'VEC3', true, 34962),
      NORMAL: add(geo.attributes.normal.array, 'VEC3', false, 34962),
    };
    const mesh = g.meshes.push({ primitives: [{ attributes, material: materials.get(color) }] }) - 1;
    g.nodes[+parent].children.push(g.nodes.push({ name: g.nodes[+parent].name + '_' + color, mesh }) - 1);
  }
  stage.extras.contacts = {
    units: 'mm',
    desk,
    seat,
    seatFront,
    floor: 0,
    pads,
    keysTop,
    screen: screen(0, 0, -22),
    cupHome: cup.home.toArray(),
    rim: cup.rim.toArray(),
    handle: [-96, 0, 0],
    keys,
  };
  return { mug, moving, tea };
}
