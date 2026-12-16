import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { read } from './glb.mjs';
import { PACKED } from './unpack.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');
const raw = (bin, v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);

// Only externalize identical image streams used by multiple files. Different
// images may have the same Blender label. Use the bytes, never the name.
export function sharedImages(inputs) {
  const unique = new Map(),
    offsets = new Map(),
    images = [];
  let length = 0;
  for (const bytes of inputs) {
    const { g, bin } = read(bytes);
    const seen = new Set();
    for (const img of g.images ?? []) {
      const b = raw(bin, g.bufferViews[img.bufferView]),
        key = hash(b);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!unique.has(key)) unique.set(key, b);
      else if (!offsets.has(key)) {
        offsets.set(key, length);
        images.push(b);
        length += b.length;
      }
    }
  }
  if (!length) return;
  const bytes = Buffer.concat(images, length);
  return { id: 'shared-' + hash(bytes).slice(0, 16), offsets, bytes };
}

// Reversible predictor on *integer bit patterns*. No floating point operations
// on vertices, morphs or normals. Separate high and low byte planes for gzip.
function filter(block, width, stride) {
  const Type = width === 4 ? Uint32Array : Uint16Array;
  const words = new Type(block.buffer, block.byteOffset, block.byteLength / width);
  const src = words.slice();
  const count = src.length / stride;
  const shift = 32 - width * 8;
  for (let c = 0; c < stride; c++) {
    let prev = 0;
    for (let j = 0; j < count; j++) {
      const word = src[j * stride + c];
      const delta = ((word - prev) << shift) >> shift;
      const bits = (delta << 1) ^ (delta >> 31);
      prev = word;
      const start = c * width * count + j;
      block[start] = bits;
      block[start + count] = bits >>> 8;
      if (width === 4) {
        block[start + 2 * count] = bits >>> 16;
        block[start + 3 * count] = bits >>> 24;
      }
    }
  }
}

export function packModel(input, shared) {
  const data = Buffer.from(input);
  const { g, bin } = read(data);
  const base = data.length - bin.length;
  const ops = [],
    prior = new Map();
  let external = false;
  const accessors = new Map(g.accessors.map((a) => [a.bufferView, a]));
  for (const [index, v] of g.bufferViews.entries()) {
    if (v.byteLength < 128) continue;
    const block = raw(bin, v);
    const offset = base + (v.byteOffset || 0);
    const key = hash(block);
    if (shared?.offsets.has(key)) {
      external = true;
      ops.push([offset, block.length, 1, shared.offsets.get(key)]);
      block.fill(0);
    } else if (prior.has(key)) {
      ops.push([offset, block.length, 0, prior.get(key)]);
      block.fill(0);
    } else {
      prior.set(key, offset);
      const a = accessors.get(index);
      if (!a || v.byteStride || a.byteOffset || a.sparse) continue;
      const width = { 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
      const stride = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
      if (!width || !stride || a.count * stride * width !== block.length || offset % width) continue;
      ops.push([offset, block.length, width, stride]);
      filter(block, width, stride);
    }
  }
  // The GLB length still marks the end of the original file. A short trailing
  // table describes the inverse transform. No changes to source or export GLBs.
  data.writeUInt32LE(PACKED);
  const meta = Buffer.from(JSON.stringify({ ops, shared: external ? shared.id : undefined }));
  return gzipSync(Buffer.concat([data, meta]), { level: 6 });
}

export function packItems(items, write) {
  const shared = sharedImages(Object.values(items));
  if (shared) write(shared.id, gzipSync(shared.bytes));
  for (const [id, bytes] of Object.entries(items)) write(id, packModel(bytes, shared));
}
