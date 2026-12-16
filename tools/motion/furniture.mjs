// Bake the two furniture groups into the same millimetre frame as the rig.
// Batch like surfaces while keeping chair, seat, desk and props identifiable.
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { portfolio } from './portfolio.mjs';
import { seat, seatFront, desk } from './seating.mjs';

export function furniture({ g, add, addView }, root, group) {
  const { chair, table } = portfolio({ seat, seatFront, desk });
  const ids = new Map(),
    batches = new Map(),
    images = new Map(),
    materials = new Map();
  function texture(name) {
    if (!images.has(name)) {
      const png = readFileSync(new URL('../../assets/furniture/' + name + '.png', import.meta.url));
      const source = g.images.push({ mimeType: 'image/png', name, bufferView: addView(png) }) - 1;
      images.set(name, g.textures.push({ source }) - 1);
    }
    return { index: images.get(name) };
  }
  function surface(m) {
    const p = {
      baseColorFactor: [...m.color.toArray(), 1],
      metallicFactor: m.metalness,
      roughnessFactor: m.roughness,
    };
    if (m.map) p.baseColorTexture = texture(m.map.name);
    const value = { name: 'Studio_' + (m.map?.name || m.color.getHexString()), pbrMetallicRoughness: p };
    if (m.side === T.DoubleSide) value.doubleSided = true;
    if (m.emissiveIntensity > 0 && m.emissive.getHex())
      value.emissiveFactor = m.emissive.toArray().map((x) => Math.min(1, x * m.emissiveIntensity));
    const key = JSON.stringify(value);
    if (!materials.has(key)) materials.set(key, g.materials.push(value) - 1);
    return materials.get(key);
  }
  function collect(o, section) {
    if (!o.isMesh) return;
    const m = o.material,
      id = surface(m),
      key = section + '/' + id;
    if (!ids.has(section)) ids.set(section, group(section, root));
    if (!batches.has(key)) batches.set(key, { section, id, m, list: [] });
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld).scale(0.001, 0.001, 0.001);
    if (m.map) {
      const { uv } = geo.attributes;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * m.map.repeat.x, 1 - uv.getY(i) * m.map.repeat.y);
    } else geo.deleteAttribute('uv');
    const part = geo.index ? geo.toNonIndexed() : geo;
    batches.get(key).list.push(part);
  }
  chair.traverse((o) => collect(o, o.name === 'Seat cushion' ? 'Seat' : 'Chair'));
  for (const part of table.children) {
    const accessory = [
      'Articulated drafting lamp',
      'Desk succulent',
      'Small desk succulent',
      'Stack of three journals',
      'Pencil cup',
    ].includes(part.name);
    part.traverse((o) => collect(o, accessory ? 'DeskObjects' : 'WritingDesk'));
  }
  for (const { section, id, m, list } of batches.values()) {
    const { position, normal, uv, color } = mergeGeometries(list).attributes;
    const attributes = {
      POSITION: add(position.array, 'VEC3', true, 34962),
      NORMAL: add(normal.array, 'VEC3', false, 34962),
    };
    if (uv) attributes.TEXCOORD_0 = add(uv.array, 'VEC2', false, 34962);
    if (color) attributes.COLOR_0 = add(color.array, 'VEC3', false, 34962);
    const mesh = g.meshes.push({ primitives: [{ attributes, material: id }] }) - 1;
    const name = section + '_' + m.color.getHexString();
    g.nodes[ids.get(section)].children.push(g.nodes.push({ name, mesh }) - 1);
  }
  const pads = [];
  for (const o of chair.children)
    if (o.name === 'Twin-wheel caster') {
      const p = o.getWorldPosition(new T.Vector3());
      pads.push([p.x, p.z]);
    }
  for (const o of table.children)
    if (o.name === 'Foot glide') {
      const p = o.getWorldPosition(new T.Vector3());
      pads.push([p.x, p.z]);
    }
  return pads;
}
