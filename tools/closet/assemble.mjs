// Small, lossless linker for the project's embedded glTF 2.0 streams.
// Split and reassemble skin, mesh and animation references. A complete outfit
// shares exactly one joint hierarchy. The source binary chunks stay immutable.
import { highHead, hairstyles, getItem } from './catalog.mjs';
import { read } from '../transport/glb.mjs';
export { read };
const encoder = new TextEncoder();
function write(g, chunks, len) {
  g.buffers = [{ byteLength: len }];
  for (const key of Object.keys(g)) if (Array.isArray(g[key]) && !g[key].length) delete g[key];
  const text = encoder.encode(JSON.stringify(g)),
    pad = (text.length + 3) & ~3;
  const result = new Uint8Array(28 + pad + len),
    view = new DataView(result.buffer);
  const put = (i, x) => view.setUint32(i, x, true);
  put(0, 0x46546c67);
  put(4, 2);
  put(8, result.length);
  put(12, pad);
  put(16, 0x4e4f534a);
  result.set(text, 20);
  result.fill(32, text.length + 20, 20 + pad);
  put(20 + pad, len);
  put(24 + pad, 0x004e4942);
  let offset = 28 + pad;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += (chunk.length + 3) & ~3;
  }
  return result;
}
function classify(n) {
  if (n.skin == null) return 'desk';
  if (/^(Top|Facing)_/.test(n.name)) return 'top';
  if (n.name.startsWith('Bottom_')) return 'bottom';
  if (n.name.startsWith('Shoes_')) return 'shoes';
  if (/^(Hand|Head|Ear|Hair|Body)_/.test(n.name)) return 'person';
  throw Error('Unknown part ' + n.name);
}
const mapFields = (fields, convert) =>
  Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, convert(v)]));
// Keep the higher ribbing in front, but let the hood drape below the
// shorter neck at the rear. Apply the same field to its lining and seams.
export function fitHoodie(positions, bob = false) {
  let maxY = -Infinity;
  for (let i = 1; i < positions.length; i += 3) {
    const t = Math.max(0, Math.min(1, (positions[i] - 0.663) / 0.317));
    const back = Math.min(1, Math.max(0, (0.018 - positions[i + 1]) / 0.115));
    // The bob reaches past the ear on one side. Relax the upper hood
    // around both shoulders without pulling its front zip or sleeves down.
    const side = bob
      ? Math.min(
          1,
          Math.max(0, (0.121 - positions[i + 1]) / 0.077),
          Math.abs(positions[i - 1]) / 0.082,
          Math.max(0, (positions[i] - 0.875) / 0.14),
        )
      : 0;
    const rise = 0.019 - Math.max(0.044 * back * back * (3 - 2 * back), 0.053 * side * side * (3 - 2 * side));
    positions[i] += rise * t * t * (3 - 2 * t);
    maxY = Math.max(maxY, positions[i]);
  }
  return maxY;
}
// Pin a long braid at the chest. Grade the roots from the ears to the
// crown, including the extra height of the larger skull above the brows.
function fitHair(pos, small) {
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1];
    const s = small ? 1 : -1;
    const t = Math.min(1, Math.max(0, (y - 0.947) / 0.184));
    const drop = 0.032 * t * t * (3 - 2 * t);
    const original = small ? y : y + drop;
    const blend = Math.min(1, Math.max(0, (original - 1.093) / 0.088));
    pos[i] *= 1 - s * 0.097 * blend;
    pos[i + 2] *= 1 - s * 0.067 * blend;
    const crown = Math.min(1, Math.max(0, (original - 1.26) / 0.16));
    // Only the plait extends below the nape. Keep the donor bun off the collar.
    pos[i + 1] += s * (0.031 - 0.045 * crown) * blend + (small ? -0.032 * blend : drop);
  }
}
// Shape just the fringe hem. The lower forehead on the smaller head
// block needs less clearance. Keep the crown and the curled ends fixed.
function clearBrows(pos, small) {
  for (let i = 0; i < pos.length; i += 3) {
    const side = Math.min(1, Math.max(0, (0.106 - Math.abs(pos[i])) / 0.03));
    const front = Math.min(1, Math.max(0, (pos[i + 2] - 0.089) / 0.037));
    const hem = Math.max(0, 1 - Math.abs(pos[i + 1] - 1.25) / 0.107);
    pos[i + 1] += (small ? 0.007 : 0.014) * side * front * hem * hem;
  }
}

export function assemble(inputs, choice, withDesk = false) {
  const style = choice.hair && getItem(hairstyles, choice.hair);
  if (choice.hair && !style) throw Error('Unknown hair ' + choice.hair);
  const pairs = Object.entries(choice).filter(([key]) => key !== 'hair');
  if (style && style.source !== choice.person) pairs.push(['hair', style.source]);
  if (withDesk) pairs.push(['desk', 'desk']);
  return link(inputs, choice, pairs, withDesk, style?.head ?? style?.source);
}

// Extract a skinned accessory once from the study. Neither the donor face
// nor its expression channels should travel with a change of hairstyle.
export function extractFringe(study) {
  return link({ '06': study }, { hair: 'fringe' }, [['hair', '06']], false);
}

function link(inputs, choice, pairs, withDesk, donor) {
  const scene = { name: 'FolioCabin', nodes: [], extras: { ...choice } };
  const dest = {
    asset: { version: '2.0', generator: 'FolioCabin · Wardrobe' },
    scene: 0,
    scenes: [scene],
    nodes: [],
    meshes: [],
    materials: [],
    images: [],
    textures: [],
    samplers: [],
    skins: [],
    accessors: [],
    bufferViews: [],
    animations: [],
    extensionsUsed: [],
  };
  let length = 0,
    signature;
  const chunks = [],
    ext = new Set();
  const replace = pairs.some(([key]) => key === 'hair');
  for (const [slot, id] of pairs) {
    if (!inputs[id]) throw Error('Missing asset ' + id);
    const { g, bin } = inputs[id];
    const meta = g.scenes[0].extras;
    if (
      meta.slot &&
      (meta.slot !== (slot === 'hair' && id !== 'fringe' ? 'person' : slot) || meta[meta.slot] !== id)
    )
      throw Error('Wrong asset ' + id);
    if (pairs.length === 1) scene.extras.slot = slot;
    if (slot === 'desk') scene.extras.contacts = meta.contacts;
    if (scene.extras.rigVersion && scene.extras.rigVersion !== meta.rigVersion)
      throw Error('Rig version mismatch');
    scene.extras.rigVersion = meta.rigVersion;
    const indexes = new Map();
    function take(table, index, remap) {
      if (index === undefined) return;
      const key = table + '/' + index;
      if (!indexes.has(key)) {
        const copy = remap(structuredClone(g[table][index]));
        indexes.set(key, dest[table].push(copy) - 1);
      }
      return indexes.get(key);
    }
    const raw = (v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const view = (i) =>
      take('bufferViews', i, (b) => {
        chunks.push(raw(b));
        b.byteOffset = length;
        length += (b.byteLength + 3) & ~3;
        return b;
      });
    const accessor = (i) =>
      take('accessors', i, (a) => {
        if (a.sparse) throw Error('Sparse accessors not supported');
        a.bufferView = view(a.bufferView);
        return a;
      });
    const texture = (i) =>
      take('textures', i, (t) => {
        t.sampler = take('samplers', t.sampler, (x) => x);
        t.source = take('images', t.source, (b) => ({ ...b, bufferView: view(b.bufferView) }));
        return t;
      });
    const material = (i) =>
      take('materials', i, (m) => {
        for (const obj of [m, m.pbrMetallicRoughness])
          for (const [k, value] of Object.entries(obj || {})) {
            if (k.endsWith('Texture')) value.index = texture(value.index);
          }
        Object.keys(m.extensions || {}).forEach((x) => ext.add(x));
        return m;
      });
    const mesh = (i) =>
      take('meshes', i, (m) => {
        for (const p of m.primitives) {
          p.attributes = mapFields(p.attributes, accessor);
          if (
            (highHead(choice.person) && id === 'hoodie') ||
            (slot === 'hair' && donor && (id === 'fringe' || highHead(choice.person) !== highHead(donor)))
          ) {
            const a = dest.accessors[p.attributes.POSITION];
            const copy = new Uint8Array(chunks[a.bufferView]);
            const pos = new Float32Array(copy.buffer, a.byteOffset || 0, a.count * 3);
            if (slot === 'hair') {
              if (highHead(choice.person) !== highHead(donor)) fitHair(pos, highHead(choice.person));
              if (id === 'fringe') clearBrows(pos, highHead(choice.person));
            } else fitHoodie(pos, (donor || choice.person) === '06');
            a.max = [-Infinity, -Infinity, -Infinity];
            a.min = [Infinity, Infinity, Infinity];
            for (let i = 0; i < pos.length; i++) {
              const axis = i % 3;
              a.max[axis] = Math.max(a.max[axis], pos[i]);
              a.min[axis] = Math.min(a.min[axis], pos[i]);
            }
            chunks[a.bufferView] = copy;
          }
          if (slot === 'hair' && choice.hair === 'silver') {
            // Same dye field as the salon study, from linear RGB 2c2025 to cac4ce.
            // Recolour a private copy so switching back to tea is lossless.
            const a = dest.accessors[p.attributes.COLOR_0];
            if (a.componentType !== 5123 || a.type !== 'VEC4' || !a.normalized)
              throw Error('Expected normalized RGBA16 hair colours');
            const copy = new Uint8Array(chunks[a.bufferView]);
            const colors = new Uint16Array(copy.buffer, a.byteOffset || 0, a.count * 4);
            const scale = [202, 196, 206].map(
              (channel, i) => ((channel + 14.025) / ([44, 32, 37][i] + 14.025)) ** 2.4,
            );
            for (let j = 0; j < colors.length; j += 4)
              for (let k = 0; k < 3; k++)
                colors[j + k] = Math.min(65535, Math.round(colors[j + k] * scale[k]));
            chunks[a.bufferView] = copy;
          }
          p.indices = accessor(p.indices);
          p.material = material(p.material);
          if (slot === 'hair' && choice.hair === 'silver') dest.materials[p.material].name = 'silver_bob';
          if (p.targets) p.targets = p.targets.map((t) => mapFields(t, accessor));
        }
        return m;
      });
    const skin = g.skins?.[0],
      joints = new Set(skin?.joints);
    const ids = new Map(),
      first = slot !== 'desk' && !dest.skins.length;
    if (slot !== 'desk') {
      // Joint numbers, rest transforms and parentage must agree before linking.
      const ib = g.accessors[skin.inverseBindMatrices];
      const key = JSON.stringify([
        skin.joints.map((i) => {
          const n = g.nodes[i];
          return [n.name, n.translation, n.rotation, n.children?.map((j) => g.nodes[j].name)];
        }),
        Array.from(raw(g.bufferViews[ib.bufferView])),
      ]);
      if (signature && signature !== key) throw Error('Incompatible bind pose ' + id);
      signature = key;
    }
    const included = [];
    for (const [i, n] of g.nodes.entries()) {
      // The high shaft fits the flared or raised hems. Keep the embroidered
      // shoe and its rolled rim when a fitted trouser cuff covers the ankle.
      if (
        n.name === 'Shoes_gaiter' &&
        choice.bottom &&
        !['ranger', 'crane', 'wide', 'pearl'].includes(choice.bottom)
      )
        continue;
      if (
        n.name === 'Top_cloudpin' &&
        choice.person &&
        !(choice.person === '06' && ['tea', 'silver'].includes(choice.hair))
      )
        continue;
      const part = replace && n.name?.startsWith('Hair_') ? 'hair' : null;
      if (joints.has(i) ? !first : (part ?? classify(n)) !== slot) continue;
      ids.set(i, dest.nodes.length);
      const copy = { ...n, mesh: mesh(n.mesh) };
      if (slot === 'hair' && n.name === 'Hair_tea') copy.name = 'Hair_fringe';
      dest.nodes.push(copy);
      included.push(copy);
    }
    for (const n of included)
      if (n.children) n.children = n.children.filter((i) => ids.has(i)).map((i) => ids.get(i));
    for (const i of g.scenes[0].nodes) if (ids.has(i)) scene.nodes.push(ids.get(i));
    if (first) {
      dest.skins.push({
        ...skin,
        inverseBindMatrices: accessor(skin.inverseBindMatrices),
        joints: skin.joints.map((i) => ids.get(i)),
        skeleton: ids.get(skin.skeleton),
      });
    }
    if (slot === 'person' || slot === 'desk' || slot === 'bottom' || slot === 'hair')
      for (const a of g.animations) {
        let out = dest.animations.find((x) => x.name === a.name);
        if (!out) {
          out = { name: a.name, channels: [], samplers: [] };
          dest.animations.push(out);
        }
        for (const channel of a.channels) {
          // Bottoms contribute only their cloth shape, never duplicate the person rig.
          if (!first && (slot === 'bottom' || slot === 'hair') && channel.target.path !== 'weights') continue;
          const node = ids.get(channel.target.node);
          if (node === undefined) continue;
          const s = a.samplers[channel.sampler];
          const sampler =
            out.samplers.push({ ...s, input: accessor(s.input), output: accessor(s.output) }) - 1;
          out.channels.push({ sampler, target: { node, path: channel.target.path } });
        }
      }
  }
  if (withDesk) {
    // Only the desk edition starts seated when opened outside the viewer.
    const clip = dest.animations.find((a) => a.name === 'Seated');
    for (const { sampler, target } of clip.channels) {
      const a = dest.accessors[clip.samplers[sampler].output],
        chunk = chunks[a.bufferView];
      dest.nodes[target.node][target.path] = Array.from(
        new Float32Array(
          chunk.buffer,
          chunk.byteOffset + (a.byteOffset || 0),
          { VEC3: 3, VEC4: 4, SCALAR: a.count / dest.accessors[clip.samplers[sampler].input].count }[a.type],
        ),
      );
    }
  }
  dest.extensionsUsed = [...ext];
  return write(dest, chunks, length);
}
