// Head parts in the wardrobe share metre-scale bind coordinates. Gather
// nearby surfaces once, after swapping hair. Looking outward along each
// normal darkens creases without pinning the window's shadow to the face.
const size = 80;
const plane = size * size;
const origin = size / 2;
const cell = 100; // cells per metre
const centerY = 1.15;

function soften(field, temp) {
  // Two separable binomial passes give a 14 mm falloff. The head fits
  // inside the empty border of the volume.
  for (const step of [1, size, plane]) {
    for (let i = 2 * step; i < field.length - 2 * step; i++) {
      temp[i] =
        (field[i - 2 * step] +
          4 * field[i - step] +
          6 * field[i] +
          4 * field[i + step] +
          field[i + 2 * step]) /
        16;
    }
    field.set(temp);
    temp.fill(0);
  }
}

function sample(field, x, y, z) {
  const left = Math.floor(x),
    bottom = Math.floor(y),
    back = Math.floor(z);
  const i = left + size * bottom + plane * back;
  const u = x - left,
    v = y - bottom,
    w = z - back;
  return (
    (1 - w) *
      ((1 - v) * (field[i] * (1 - u) + field[i + 1] * u) +
        v * (field[i + size] * (1 - u) + field[i + size + 1] * u)) +
    w *
      ((1 - v) * (field[i + plane] * (1 - u) + field[i + plane + 1] * u) +
        v * (field[i + plane + size] * (1 - u) + field[i + plane + size + 1] * u))
  );
}

export function portraitContact(scene) {
  const field = new Float32Array(size ** 3);
  const surfaces = [];
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || !/^(Hair_|Head_(skin|beard|brow|liner)|Ear_)/.test(mesh.name)) return;
    if (mesh.name !== 'Head_liner') surfaces.push(mesh);
    const p = mesh.geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = Math.round(origin + cell * p.getX(j));
      const y = Math.round(origin + cell * (p.getY(j) - centerY));
      const z = Math.round(origin + cell * p.getZ(j));
      if (y > 0 && y < size - 1 && x > 0 && x < size - 1 && z > 0 && z < size - 1)
        field[x + size * y + plane * z] = 1;
    }
  });
  const temp = new Float32Array(field.length);
  soften(field, temp);
  soften(field, temp);
  for (const mesh of surfaces) {
    const { position, normal, color } = mesh.geometry.attributes;
    if (!normal || !color) continue;
    const skin = mesh.material.name === 'skin';
    const offset = skin ? 2.3 : 2.05;
    for (let i = 0; i < position.count; i++) {
      const x = origin + cell * position.getX(i) + offset * normal.getX(i);
      const y =
        origin +
        cell * (position.getY(i) - centerY) +
        offset * normal.getY(i) +
        (skin ? 0.35 * Math.max(0, normal.getY(i)) : 0.05);
      const z = origin + cell * position.getZ(i) + offset * normal.getZ(i);
      if (x < 0 || y < 0 || z < 0 || x >= size - 1 || y >= size - 1 || z >= size - 1) continue;
      const contact = Math.max(0, sample(field, x, y, z) - (skin ? 0.114 : 0.078));
      const light = Math.exp(-(skin ? 1.57 : 3.23) * contact);
      color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
    }
  }
}
