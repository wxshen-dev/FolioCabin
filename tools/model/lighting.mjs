// Approximate local ambient visibility by rasterizing orthogonal depth maps
// around the actual model. The result travels with the vertices, never as a
// separate lookup table tied to another character's topology.
export function bake(meshes, samples = 44) {
  const N = 988,
    scale = N / 1.64;
  const count = meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count, 0);
  const X = new Float32Array(count),
    Y = new Float32Array(count),
    Z = new Float32Array(count);
  const total = new Float32Array(count),
    occluded = new Float32Array(count);
  const buffer = new Float32Array(N * N);
  for (let d = 0; d < samples; d++) {
    const y = 1 - (2 * d + 1) / samples,
      a = d * 2.39996323,
      r = Math.sqrt(1 - y * y),
      s = Math.sin(a),
      c = Math.cos(a);
    let start = 0;
    buffer.fill(-Infinity);
    for (const { geometry: g } of meshes) {
      const p = g.attributes.position.array,
        idx = g.index.array;
      for (let i = 0, k = start; i < p.length; i += 3, k++) {
        const x = p[i],
          h = p[i + 1] - 0.745,
          z = p[i + 2];
        X[k] = N / 2 + (c * x - s * z) * scale;
        Y[k] = N / 2 + (r * h - y * (s * x + c * z)) * scale;
        Z[k] = r * (s * x + c * z) + y * h;
      }
      for (let i = 0; i < idx.length; i += 3) {
        const A = start + idx[i],
          B = start + idx[i + 1],
          C = start + idx[i + 2];
        const x = X[A],
          h = Y[A],
          bx = X[B] - x,
          by = Y[B] - h,
          cx = X[C] - x,
          cy = Y[C] - h;
        const det = bx * cy - by * cx;
        if (det < 0.001) continue;
        const x0 = Math.ceil(Math.min(x, X[B], X[C])),
          x1 = Math.max(x, X[B], X[C]);
        const y0 = Math.ceil(Math.min(h, Y[B], Y[C])),
          y1 = Math.max(h, Y[B], Y[C]);
        for (let j = y0; j <= y1; j++)
          for (let k = x0; k <= x1; k++) {
            const u = (k - x) * cy - (j - h) * cx,
              v = (j - h) * bx - (k - x) * by;
            if (u < 0 || v < 0 || u + v > det) continue;
            const depth = Z[A] + (u * (Z[B] - Z[A]) + v * (Z[C] - Z[A])) / det;
            const slot = j * N + k;
            if (depth > buffer[slot]) buffer[slot] = depth;
          }
      }
      start += p.length / 3;
    }
    let k = 0;
    for (const { geometry: g } of meshes) {
      const normals = g.attributes.normal.array;
      for (let i = 0; i < normals.length; i += 3, k++) {
        const w = r * (s * normals[i] + c * normals[i + 2]) + y * normals[i + 1];
        if (w <= 0.08) continue;
        const dz = buffer[Math.round(Y[k]) * N + Math.round(X[k])] - Z[k];
        total[k] += w;
        if (dz > 0.0015 + 0.0009 / w) occluded[k] += w / (1 + dz * dz * 27);
      }
    }
  }
  let k = 0;
  for (const { geometry: g, material } of meshes) {
    const colors = g.attributes.color.array;
    for (let i = 0; i < colors.length; i += g.attributes.color.itemSize, k++) {
      const ao = occluded[k] / Math.max(1, total[k]);
      const t = material.name === 'eye' || material.name === 'glint' ? 0.22 : 0.86;
      const gain = 1 - t * ao;
      colors[i] *= gain;
      colors[i + 1] *= gain ** 1.1;
      colors[i + 2] *= gain ** 1.15;
    }
  }
}
