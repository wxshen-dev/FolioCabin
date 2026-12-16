import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Float32BufferAttribute, Vector3, MathUtils } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { open } from '../motion/glb.mjs';
import { weights, sleeveInfluence } from '../motion/rig.mjs';
import { collect } from '../model/shapes.mjs';
import { seatedCloth, seat, seatFront, bindHip, bindKnee, thighAngle, hip } from '../motion/seating.mjs';
import { bake } from '../model/lighting.mjs';
import { cloudPin, travelCoat, travelDrape, travelPants } from '../model/jianghu.mjs';
import { clothShoes } from '../model/ink-suit.mjs';
import { read, assemble } from './assemble.mjs';
import { assetIds, wardrobeChoice } from './catalog.mjs';
import { roomLooks } from '../study/rooms/catalog.mjs';
const lib = 'assets/wardrobe/',
  out = 'artifacts/11/jianghu/';
mkdirSync(out, { recursive: true });
mkdirSync('.cache/jianghu', { recursive: true });
const source = (id) => read(readFileSync(lib + id + '.glb'));
function outfit(look, desk = false) {
  const sources = Object.fromEntries(assetIds(look, desk).map((id) => [id, source(id)]));
  return assemble(sources, look, desk);
}
function patternUV(g) {
  const p = g.attributes.position;
  const uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    uv.push(7.7 * (x + 0.58 * z), 7.7 * (y - 0.28 * z));
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeTangents();
}
function pack(doc, mesh, name, g, binding, morph) {
  const { add } = doc;
  const p = g.attributes.position;
  const joints = new Uint8Array(4 * p.count),
    w = new Float32Array(4 * p.count);
  const names = doc.g.skins[0].joints.map((i) => doc.g.nodes[i].name);
  for (let i = 0; i < p.count; i++) {
    const influence = binding(i)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    for (const [k, [id, value]] of influence.entries()) {
      const idx = names.indexOf(id);
      if (idx === -1 || k > 3) throw Error('Invalid binding ' + id);
      joints[i * 4 + k] = idx;
      w[i * 4 + k] = value;
    }
  }
  patternUV(g);
  const a = {},
    prim = mesh.primitives[0];
  for (const [key, slot] of [
    ['POSITION', 'position'],
    ['NORMAL', 'normal'],
    ['TEXCOORD_0', 'uv'],
    ['TANGENT', 'tangent'],
    ['COLOR_0', 'color'],
  ]) {
    const attr = g.attributes[slot];
    if (slot === 'color') attr.array = attr.array.map((x) => MathUtils.clamp(x, 0, 1));
    if (!attr.array.every(Number.isFinite)) throw Error(name + ' invalid ' + slot);
    a[key] = add(attr.array, 'VEC' + attr.itemSize, slot === 'position', 34962);
  }
  a.JOINTS_0 = add(joints, 'VEC4', false, 34962);
  a.WEIGHTS_0 = add(w, 'VEC4', false, 34962);
  prim.attributes = a;
  prim.indices = add(g.index.array, 'SCALAR', false, 34963);
  if (morph) {
    mesh.extras.targetNames = ['SeatFit'];
    const target = {};
    for (const k of ['position', 'normal']) {
      const delta = morph.attributes[k].array.map((x, i) => x - g.attributes[k].array[i]);
      target[k.toUpperCase()] = add(delta, 'VEC3', k === 'position', 34962);
    }
    prim.targets = [target];
  }
}
const at = (g, i) => new Vector3().fromBufferAttribute(g.attributes.position, i).multiplyScalar(1000);
async function save(doc, id, slot) {
  const temp = '.cache/jianghu/' + id + '.glb';
  doc.g.scenes[0].extras[slot] = id;
  doc.g.scenes[0].extras.slot = slot;
  await doc.save(temp);
  writeFileSync(lib + id + '.glb', assemble({ [id]: read(readFileSync(temp)) }, { [slot]: id }));
}
async function tailor(female, look) {
  // Reuse the exact production skin, textile maps and seated animation
  // timings. The mesh streams below are generated from the new patterns.
  const shirt = open(lib + 'pearl.glb'),
    skirt = open(lib + 'pearl.glb');
  const shoes = open(lib + 'linen.glb');
  travelCoat(female);
  const rest = collect().getObjectByName('Top_fabric').geometry;
  const mask = sleeveInfluence(rest.attributes.position.array, rest.index.array, 0.858);
  const cut = (sit) => {
    travelDrape(female, sit);
    return collect().getObjectByName('Bottom_fabric').geometry;
  };
  let long = cut(false),
    lap = cut(true);
  // Include seam piping and turned hems in the cushion contact envelope.
  const cloth = lap.attributes.position,
    cushion = (seat + bindHip - hip) / 1000;
  for (let i = 0; i < cloth.count; i++)
    if (cloth.getZ(i) < (seatFront + 1.5) / 1000 && cloth.getY(i) < cushion) cloth.setY(i, cushion);
  lap.computeVertexNormals();
  const upperCount = long.attributes.position.count;
  const bottomBind = (i) => (i < upperCount ? [['Pelvis', 1]] : weights('Bottom_fabric', at(long, i), 0));
  if (!female) {
    travelPants();
    const pants = collect().getObjectByName('Bottom_fabric').geometry;
    const seated = pants.clone();
    for (let j = 0; j < pants.attributes.position.count; j++) {
      const p = at(pants, j);
      const parts = weights('Bottom_fabric', p, 0);
      const offset = seatedCloth(p, parts);
      offset.y += 18 * (1 - MathUtils.smoothstep(p.z, -15, 16)) * (1 - MathUtils.smoothstep(p.y, 204, 252));
      p.add(offset);
      // Grade the trouser leg beneath the open coat. Corrections are made
      // in posed space then mapped back through the thigh/shin rotation.

      const weight = (prefix) => parts.find(([name]) => name.startsWith(prefix))?.[1] ?? 0;
      const thigh = weight('Thigh'),
        shin = weight('Shin');
      const a = 1 - thigh + thigh * Math.cos(thighAngle),
        b = thigh * Math.sin(thighAngle);
      const y =
        hip + a * (p.y - bindHip) - b * p.z + shin * (bindKnee - bindHip) * (Math.cos(thighAngle) - 1);
      const z = b * (p.y - bindHip) + a * p.z + shin * (bindKnee - bindHip) * Math.sin(thighAngle);
      const dz =
        -Math.max(0, z - 258) * 0.22 * MathUtils.smoothstep(y, 273, 407) +
        (1 - MathUtils.smoothstep(z, -46, 89)) * 37;

      const dy = -Math.max(0, y - 422) * 0.33;
      p.x *= 1 - 0.152 * MathUtils.smoothstep(y, 242, 371);
      p.y += (a * dy + b * dz) / (a * a + b * b);
      p.z += (a * dz - b * dy) / (a * a + b * b);
      p.multiplyScalar(0.001).toArray(seated.attributes.position.array, j * 3);
    }
    seated.computeVertexNormals();
    long = mergeGeometries([long, pants]);
    lap = mergeGeometries([lap, seated]);
  }
  clothShoes(female, true);
  const pair = collect();
  const boot = pair.getObjectByName('Gaiter_fabric');
  boot.name = 'Shoes_gaiter';
  const foot = [...pair.getObjectByName('Shoes').children, boot];
  const { g } = shoes;
  const fabric = g.nodes.find((n) => n.name === 'Shoes_fabric');
  const extension = { primitives: [{ material: g.meshes[fabric.mesh].primitives[0].material }] };
  g.scenes[0].nodes.push(g.nodes.push({ name: boot.name, skin: 0, mesh: g.meshes.push(extension) - 1 }) - 1);
  const unshaded = long.attributes.color.array.slice();
  bake(
    [rest, long, ...foot.map((m) => m.geometry)].map((geometry) => ({
      geometry,
      material: { name: 'fabric' },
    })),
    56,
  );
  // The standing skirt has deep knife pleats. Baking the occlusion from
  // those grooves into the part that flattens over the lap left dark stripes.
  if (female) {
    const colors = long.attributes.color.array;
    for (let i = 0; i < upperCount; i++) {
      const y = long.attributes.position.getY(i);
      const mix = 0.88 * MathUtils.smoothstep(y, 0.23, 0.4);
      for (let j = i * 3; j < i * 3 + 3; j++) colors[j] += mix * (unshaded[j] - colors[j]);
    }
  }
  function material(doc) {
    doc.g.materials[0].doubleSided = true;
    doc.g.materials[0].pbrMetallicRoughness.roughnessFactor = 0.77;
  }
  material(shirt);
  material(skirt);
  const node = shirt.g.nodes.find((n) => n.mesh != null);
  node.name = 'Top_fabric';
  delete shirt.g.scenes[0].extras.bottom;
  delete shirt.g.animations;
  const shell = shirt.g.meshes[node.mesh];
  delete shell.weights;
  delete shell.extras;
  delete shell.primitives[0].targets;
  pack(shirt, shell, node.name, rest, (i) => weights(node.name, at(rest, i), mask[i]));
  if (female) {
    cloudPin();
    const geometry = collect().getObjectByName('Pin_metal').geometry;
    const { nodes, meshes, materials, scenes } = shirt.g;
    const material =
      materials.push({
        name: 'silver',
        pbrMetallicRoughness: { metallicFactor: 0.6, roughnessFactor: 0.29 },
      }) - 1;
    const pin = { primitives: [{ material }] };
    pack(shirt, pin, 'Top_cloudpin', geometry, () => [['HeadPivot', 1]]);
    scenes[0].nodes.push(nodes.push({ name: 'Top_cloudpin', skin: 0, mesh: meshes.push(pin) - 1 }) - 1);
  }
  const bottom = skirt.g.nodes.find((n) => n.mesh != null);
  pack(skirt, skirt.g.meshes[bottom.mesh], bottom.name, long, bottomBind, lap);
  for (const m of foot) {
    const obj = shoes.g.nodes.find((n) => n.name === m.name);
    if (!obj) throw Error(m.name);
    pack(shoes, shoes.g.meshes[obj.mesh], m.name, m.geometry, (i) => weights(m.name, at(m.geometry, i), 0));
  }
  await save(shirt, look.top, 'top');
  await save(skirt, look.bottom, 'bottom');
  await save(shoes, look.shoes, 'shoes');
}
for (const id of ['ink-pine', 'ink-crane']) {
  const look = wardrobeChoice(roomLooks[id]);
  if (!process.argv.includes('--fixtures')) await tailor(look.person === '06', look);
  for (const desk of [false, true]) {
    const file = out + look.person + (desk ? '-desk' : '-reference') + '.glb';
    writeFileSync(file, outfit(look, desk));
  }
}
