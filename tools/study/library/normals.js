// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { BufferAttribute } from 'three';

// The high-density portraits and hand poses all have packed XYZ buffers.
// Keep Three's triangle order, Float32 rounding after each face and unit lengths.
export function vertexNormals(geometry) {
  const { position, normal } = geometry.attributes;
  const ix = geometry.index?.array;
  const packed = (a) =>
    a.itemSize === 3 && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array;
  if (!ix || !packed(position) || (normal && !packed(normal))) {
    geometry.computeVertexNormals();
    return;
  }
  const p = position.array;
  const out = normal ?? new BufferAttribute(new Float32Array(p.length), 3);
  if (!normal) geometry.setAttribute('normal', out);
  const n = out.array;
  n.fill(0);
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3,
      b = ix[i + 1] * 3,
      c = ix[i + 2] * 3;
    const u = p[c] - p[b],
      v = p[c + 1] - p[b + 1],
      w = p[c + 2] - p[b + 2];
    const r = p[a] - p[b],
      s = p[a + 1] - p[b + 1],
      t = p[a + 2] - p[b + 2];
    const x = v * t - w * s,
      y = w * r - u * t,
      z = u * s - v * r;
    for (let j = i; j < i + 3; j++) {
      const k = ix[j] * 3;
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2];
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] = x * scale;
    n[i + 1] = y * scale;
    n[i + 2] = z * scale;
  }
  out.needsUpdate = true;
}
