// Preserve the portrait's packed PBR textures and mesh streams. Append aligned glTF data
// for the armature, morph targets and clips without re-encoding the artwork.
import { readFileSync, writeFileSync } from 'node:fs';
import validator from 'gltf-validator';
const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
export function open(file) {
  const bytes =
      file instanceof Uint8Array
        ? Buffer.from(file.buffer, file.byteOffset, file.byteLength)
        : readFileSync(file),
    end = 20 + bytes.readUInt32LE(12);
  const g = JSON.parse(bytes.toString('utf8', 20, end)),
    chunks = [bytes.subarray(end + 8)];
  let length = chunks[0].length;
  function data(index) {
    const a = g.accessors[index],
      view = g.bufferViews[a.bufferView],
      array = types[a.componentType];
    if (view.byteStride || !array) throw Error('Expected a packed attribute');
    return new array(
      bytes.buffer,
      bytes.byteOffset + end + 8 + (view.byteOffset || 0) + (a.byteOffset || 0),
      a.count * width[a.type],
    );
  }
  function addView(a, target) {
    const view =
      g.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: a.byteLength, target }) - 1;
    chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    const padding = -a.byteLength & 3;
    if (padding) chunks.push(Buffer.alloc(padding));
    length += a.byteLength + padding;
    return view;
  }
  function add(values, type, bounds = false, target) {
    const a = Array.isArray(values) ? new Float32Array(values) : values;
    const componentType = +Object.keys(types).find((key) => a instanceof types[key]);
    const count = a.length / width[type];
    if (!componentType || !Number.isInteger(count)) throw Error('Bad ' + type);
    const view = addView(a, target);
    const attr = { bufferView: view, componentType, count, type };
    if (bounds) {
      const n = width[type],
        min = Array(n).fill(Infinity),
        max = Array(n).fill(-Infinity);
      for (let i = 0; i < a.length; i++) {
        const k = i % n;
        min[k] = Math.min(min[k], a[i]);
        max[k] = Math.max(max[k], a[i]);
      }
      Object.assign(attr, { min, max });
    }
    return g.accessors.push(attr) - 1;
  }
  async function save(file) {
    g.buffers[0].byteLength = length;
    const json = Buffer.from(JSON.stringify(g)),
      padded = (json.length + 3) & ~3;
    const head = Buffer.alloc(20 + padded + 8, 32);
    [0x46546c67, 2, head.length + length, padded, 0x4e4f534a].forEach((v, i) =>
      head.writeUInt32LE(v, i * 4),
    );
    json.copy(head, 20);
    head.writeUInt32LE(length, 20 + padded);
    head.writeUInt32LE(0x004e4942, 24 + padded);
    const result = Buffer.concat([head, ...chunks]);
    const { issues } = await validator.validateBytes(result, { maxIssues: 200 });
    if (issues.numErrors || issues.numWarnings)
      throw Error(JSON.stringify(issues.messages.filter((m) => m.severity < 2).slice(0, 5)));
    writeFileSync(file, result);
    console.log(file, result.length, 'bytes · validator clean');
  }
  return { g, data, add, addView, save };
}

// Blender's UV seams split vertices. Reconnect positions to distinguish each
// sleeve from the touching torso without depending on exporter vertex order.
export function islands(pos, index) {
  const parent = new Int32Array(pos.length / 3),
    keys = new Map();
  for (let i = 0; i < parent.length; i++) {
    const k = pos.subarray(i * 3, i * 3 + 3).join(',');
    parent[i] = keys.get(k) ?? i;
    keys.set(k, parent[i]);
  }
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < index.length; i += 3) {
    const r = root(index[i]);
    parent[root(index[i + 1])] = r;
    parent[root(index[i + 2])] = r;
  }
  const groups = new Map();
  for (let i = 0; i < parent.length; i++) {
    const key = root(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  return [...groups.values()];
}
