import { Matrix4, MathUtils, LatheGeometry, Vector2 } from 'three';
import { seatedCloth } from './seating.mjs';
import { buildLids } from './eyelids.mjs';
import { islands } from './glb.mjs';
import { braidElevation, v, Y, side, rot, skeleton, fingers, rigVersion } from './skeleton.mjs';
export { v, q, X, Y, Z, rot, side, fingers, rigVersion } from './skeleton.mjs';
const smooth = (x, lo, hi) => MathUtils.smoothstep(x, lo, hi);
function digit(p, s) {
  const k = side(s),
    a = p
      .clone()
      .sub(v(s * 205, 607, 25))
      .applyQuaternion(rot(Y, s * 0.14));
  const x = a.x * s,
    y = -a.y,
    z = a.z;
  // The thumb lies below the index finger in the bind pose. Blend through
  // their web before assigning the two free digits to separate chains.
  const across = z - 0.8 * x;
  const thumb = y < 105 && across > 48;
  const base = smooth(z, 26, 56) * (1 - smooth(x, -16, 9));
  const thumbWeight = smooth(y, 22, 52) * MathUtils.lerp(base, Number(thumb), smooth(y, 57, 81));
  const reach = thumb ? 0 : (1 - thumbWeight) * smooth(y, 66, 84);
  const result = [['Wrist' + k, 1 - thumbWeight - reach]];
  function chain(f, weight) {
    if (!weight) return;
    const [, [, mid], [, tip]] = fingers[f];
    const m = smooth(y, mid - 9, mid + 9),
      d = smooth(y, tip - 7, tip + 7);
    result.push(
      [f + '0' + k, weight * (1 - m)],
      [f + '1' + k, weight * (m - d)],
      [f + '2' + k, weight * d],
    );
  }
  chain('Thumb', thumbWeight);
  chain(z > 22.7 ? 'Index' : z > -0.5 ? 'Middle' : z > -23 ? 'Ring' : 'Little', reach);
  return result;
}
// Find the two free sleeves below the gussets. The new cloth is one island
// above this cut, including after welding the Blender UV splits.
export function sleeveInfluence(pos, indices, underarm = 0.872) {
  const lower = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    if (Math.min(pos[3 * a + 1], pos[3 * b + 1], pos[3 * c + 1]) < underarm) lower.push(a, b, c);
  }
  const mask = new Set();
  for (const group of islands(pos, lower)) {
    if (group.some((i) => Math.abs(pos[3 * i]) > 0.21)) for (const i of group) mask.add(i);
  }
  if (mask.size < 6000) throw Error('Missing sleeves');
  // Diffuse weights along fabric edges, never across the narrow air gap at
  // the armpit. Vertices duplicated for different UV projections move together.
  const nodes = new Map();
  const cloth = Array.from({ length: pos.length / 3 }, (_, i) => {
    const x = Math.abs(pos[i * 3]),
      y = pos[i * 3 + 1],
      z = Math.abs(pos[i * 3 + 2]);
    if (y < 0.79 || y > 1 || x < 0.09) return { weight: Number(mask.has(i)) };
    const key = pos.subarray(i * 3, i * 3 + 3).join(',');
    if (!nodes.has(key)) {
      const w = smooth(x, 0.114 + 0.23 * z, 0.214);
      const weight = MathUtils.lerp(Number(mask.has(i)), w, smooth(y, 0.842, 0.87));
      const ease = smooth(y, 0.804, 0.842) * (1 - smooth(y, 0.917, 0.986)) * smooth(x, 0.109, 0.136);
      nodes.set(key, { weight, ease, adjacent: new Set() });
    }
    return nodes.get(key);
  });
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = cloth[indices[i + j]],
        b = cloth[indices[i + ((j + 1) % 3)]];
      a.adjacent?.add(b);
      b.adjacent?.add(a);
    }
  }
  const zone = [...nodes.values()].filter((v) => v.ease && v.adjacent.size);
  for (let pass = 0; pass < 64; pass++) {
    for (const v of zone) {
      let sum = 0;
      for (const n of v.adjacent) sum += n.weight;
      v.next = MathUtils.lerp(v.weight, sum / v.adjacent.size, v.ease * 0.6);
    }
    for (const v of zone) v.weight = v.next;
  }
  return Float32Array.from(cloth, (v) => v.weight);
}

export function weights(name, p, sleeve) {
  const { x, y, z } = p,
    s = x > 0 ? 1 : -1,
    k = side(s);
  const one = (n) => [[n, 1]],
    mix = (a, b, t) => [
      [a, 1 - t],
      [b, t],
    ];
  if (name.startsWith('Hand')) return digit(p, s);
  // Follow the turn at the roots, blend to the chest along the braid.
  if (/^Hair_(gather|plait|tassel|band)$/.test(name)) return mix('Chest', 'HeadPivot', smooth(y, 975, 1100));
  if (/^(Ear|Hair|Head)/.test(name)) return one('HeadPivot');
  if (name.startsWith('Shoes')) return mix('Foot' + k, 'Toe' + k, smooth(z, 90, 130));
  if (name === 'Body_skin')
    return y < 500 ? one('Foot' + k) : mix('Neck', 'HeadPivot', smooth(y, 1018, 1070));
  if (name.startsWith('Bottom')) {
    if (y > 413) return mix('Thigh' + k, 'Pelvis', smooth(y, 475 + z * 0.23, 613 + z * 0.14));
    return mix('Shin' + k, 'Thigh' + k, smooth(y, 244, 394));
  }
  if (name.startsWith('Top') && y >= 804) {
    // Keep the facing and embroidery with the chest. Roll the cap over the
    // clavicle and hand over to the arm progressively towards the outside.
    const radius = Math.abs(x);
    const across = smooth(radius, 114 + Math.abs(z) * 0.23, 214);
    const arm = sleeve ?? across * smooth(y, 842, 870);
    const clavicle = smooth(y, 867, 993) * smooth(radius, 85, 181);
    const elbow = 1 - smooth(y, 759, 841),
      spine = 1 - smooth(y, 717, 852);
    return [
      ['Chest', (1 - arm) * (1 - spine) * (1 - clavicle)],
      ['Spine', (1 - arm) * spine],
      ['Clavicle' + k, clavicle * (1 - arm)],
      ['Arm' + k, arm * (1 - elbow)],
      ['Elbow' + k, arm * elbow],
    ];
  }
  if (sleeve) {
    if (y > 763) return mix('Elbow' + k, 'Arm' + k, smooth(y, 759, 841));
    if (y > 697) return mix('Forearm' + k, 'Elbow' + k, smooth(y, 688, 767));
    return mix('Cuff' + k, 'Forearm' + k, smooth(y, 633, 705));
  }
  if (y < 698) return mix('Pelvis', 'Spine', smooth(y, 613, 696));
  return mix('Spine', 'Chest', smooth(y, 717, 852));
}

// Bind secondary movement to the hair itself so swapping a hairstyle
// transfers its response. Keep the hairline and the tied roots pinned.
function tipOffset(id, name, p, kind) {
  const { x, y, z } = p,
    fine = /wisps|accents/.test(name);
  let w;
  if (id === '03') {
    const braid = /^Hair_(band|plait|tassel)$/.test(name);
    w = braid
      ? 0.78 * (1 - smooth(y, 830, 1120))
      : (1 - smooth(y, 1060, 1325)) * (fine ? 0.91 : 0.54) * smooth(z, 30, 115);
  } else {
    const travel = { '01': 0.54, '02': 0.36, '04': 0.41, '05': 0.48 }[id];
    const front = smooth(z, 83, 154) * (1 - smooth(y, 1290, 1430));
    const crest = smooth(y, 1330, 1468) * smooth(z, -50, 93);
    w = travel * Math.max(front, 0.42 * crest) * (fine ? 1.3 : 1);
  }
  return kind === 'Sway' ? v(9.6 * w, (-1.9 * w * x) / 160, 0) : v(0, (-2.6 * w * z) / 160, 8.4 * w);
}

// Closed lids follow the lower arc on the actual face. Sink iris/glints
// under the face at full closure. Move the pupil by shifting the interior
// of the UV-mapped patch while the boundary remains attached.
function expression(name, { x, y, z }, kind, normal, faceDepth, braid) {
  if (kind === 'Sway' || kind === 'Follow') {
    // Small deflections in head space. The part stays fixed and the
    // fringe travels less than the free ends at the nape.
    const tip = 1 - smooth(y, 1065, 1248);
    const fringe = (1 - smooth(y, 1250, 1360)) * smooth(z, 106, 155);
    const weight = Math.max(tip, 0.21 * fringe);
    return kind === 'Sway'
      ? v(10 * weight, (-1.9 * weight * x) / 160, 0)
      : v(0, (-2.8 * weight * z) / 155, 9 * weight);
  }
  if (kind === 'DeskSweep') {
    // Move the lower plait inwards when the left elbow comes forward.
    const f = 1 - smooth(y, 838, 1045);
    return v(-38 * f, 29 * f, 39 * f);
  }
  if (kind === 'LiftNape') return v(0, 30 * (1 - smooth(y, 1100, 1190)) * smooth(-z, 5, 105), 0);
  const elevation = braid ? braidElevation : 0;
  const u = (Math.abs(x) - (braid ? 56 : 58)) / (braid ? 30 : 32),
    h = y - (braid ? 1176 + elevation : 1186) - u * 2,
    r2 = u * u + (h / (braid ? 21.5 : 25)) ** 2;
  const arch = braid ? 1165 + elevation + u * 2 + 7 * u * u : 1175 + u * 2 + 7 * u * u;
  if (kind === 'Smile') {
    if (name === 'Head_brow') return v(0, 2.8 * (1 - Math.abs(x) / 110), 0.1);
    // Let the lower lid and cheek rise together with the smile. Keep the
    // iris highlights anchored to the same surface as the eye.
    if (!['Head_skin', 'Head_freckles', 'Head_beard'].includes(name)) {
      const lower = 1 - smooth(h, -20, 5);
      const upper = smooth(h, 6, 24);
      const lift = (3.1 * lower - 1.8 * upper) * Math.max(0, 1 - u * u);
      return v(0, lift, -0.07 * lift);
    }
    // Lift the corners on 01 without stretching the lip line into a wide grin.
    const cornerX = braid ? 33 : 35;
    const cornerY = braid ? 1103 + elevation : 1100;
    const corner = z > 80 ? Math.exp(-(((Math.abs(x) - cornerX) / 19) ** 2) - ((y - cornerY) / 13) ** 2) : 0;
    const cheek =
      z > 68 ? Math.exp(-(((Math.abs(x) - 67) / 26) ** 2) - ((y - elevation - 1138) / 17) ** 2) : 0;
    return v(
      Math.sign(x) * (braid ? 4 : 1.15) * corner,
      (braid ? 5.4 : 2.7) * corner + 3.5 * cheek,
      -(braid ? 0.65 : 0.22) * corner + 1.2 * cheek,
    );
  }
  if (kind === 'Sip') {
    const w = z > 82 ? Math.exp(-((x / 42) ** 2) - ((y - elevation - 1099) / 13) ** 2) : 0;
    return v(-0.27 * x * w, (1098 + elevation - y) * 0.62 * w, 3 * w);
  }
  if (kind === 'LookDown' || kind === 'LookSide') {
    // Follow the iris with the upper lid. Use the same seam as Blink
    // so the coloured patch does not pull away from the lashes.
    const down = kind === 'LookDown';
    const lid = down
      ? expression(name, { x, y, z }, 'Blink', normal, faceDepth, braid).multiplyScalar(0.31)
      : v();
    const glint = name === 'Head_glint';
    if (!glint && name !== 'Head_eye') return lid;
    const radial = Math.min(1, r2);
    const w = glint ? 0.96 : 1 - radial * (down ? 1 : radial);
    const dx = down ? 0 : -6.4 * w,
      dy = down ? -8.2 * w : 0;
    const dz = -0.94 * u * Math.sign(x) * dx - 0.032 * h * dy - 0.012 * (dx * dx + dy * dy);
    return lid.add(v(dx, dy, dz));
  }
  if (name === 'Head_brow') return v(0, -3, 0.4);
  const dy = arch - y;
  if (name === 'Head_liner') {
    const closed = arch + normal.y * 1.55 * Math.sqrt(Math.max(0, 1 - u * u));
    return v(0, closed - y, faceDepth(x, closed) + 1.2 + normal.z * 1.35 - z);
  }
  // Close the aperture onto the lash line. Pulling the whole eye backwards
  // left an empty socket during the intermediate frames of a blink.
  const inset = name === 'Head_glint' ? 1.45 : name === 'Head_lids' ? 2.5 : 0.48;
  return v(0, dy, faceDepth(x, arch) - inset - z);
}
export function bind(doc, braid = false, member) {
  const { g, data, add } = doc,
    bones = skeleton();
  const nodes = g.nodes.filter((n) => n.mesh !== undefined);
  const stage = { name: 'FC05', nodes: [] };
  g.scenes = [stage];
  g.nodes = nodes.slice();
  const inverse = [];
  for (const [name, b] of bones) {
    const parent = bones.get(b.parent),
      delta = b.point
        .clone()
        .sub(parent?.point ?? v())
        .multiplyScalar(0.001);
    b.id = g.nodes.push({ name, translation: delta.toArray() }) - 1;
    b.index = inverse.length / 16;
    if (parent) (g.nodes[parent.id].children ??= []).push(b.id);
    else stage.nodes.push(b.id);
    inverse.push(...new Matrix4().makeTranslation(b.point.clone().multiplyScalar(-0.001)).elements);
  }
  g.skins = [
    {
      name: 'FolioCabin',
      joints: [...bones.values()].map((b) => b.id),
      skeleton: bones.get('Pelvis').id,
      inverseBindMatrices: add(inverse, 'MAT4'),
    },
  ];
  const tones = {
    '02': [0.394, 0.239, 0.21],
    '04': [0.55, 0.374, 0.29],
    '05': [0.98, 1.09, 1.05],
    '06': [0.84, 0.821, 0.78],
  };
  const morphs = [];
  const portrait = member ?? (braid ? '03' : '01');
  const tea = nodes.some((n) => n.name === 'Hair_tea');
  const lids = portrait !== '06' || tea ? buildLids(doc, bones.get('HeadPivot').index, portrait) : null;
  // Interpolate the cheek under the blinking liner from nearby face samples.
  const face = data(
    g.meshes[nodes.find((n) => n.name === 'Head_skin').mesh].primitives[0].attributes.POSITION,
  );
  const samples = [];
  const eyeHeight = braid ? 1176 + braidElevation : 1186;
  for (let i = 0; i < face.length; i += 3) {
    const p = v().fromArray(face, i).multiplyScalar(1000);
    if (p.z > 70 && Math.abs(p.y - (eyeHeight - 6)) < 23) samples.push(p);
  }
  function depth(x, y) {
    let z = 0,
      w = 0;
    for (const p of samples) {
      const a = Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / 26);
      z += p.z * a;
      w += a;
    }
    return z / w;
  }
  for (const [id, node] of nodes.entries()) {
    const name = node.name,
      mesh = g.meshes[node.mesh],
      prim = mesh.primitives[0],
      attr = prim.attributes;
    if (lids && (name === 'Head_liner' || name === 'Head_lids')) {
      node.skin = 0;
      stage.nodes.push(id);
      continue;
    }
    const pos = data(attr.POSITION),
      count = pos.length / 3,
      joints = new Uint8Array(count * 4),
      weights4 = new Float32Array(count * 4);
    const armWeights = name === 'Top_fabric' ? sleeveInfluence(pos, data(prim.indices)) : null;
    const delta = v(...(node.translation || [0, 0, 0]));
    const normals = data(attr.NORMAL),
      color = data(attr.COLOR_0);
    const kinds = [];
    if (name === 'Hair_tea' || name === 'Hair_filaments') kinds.push('Sway', 'Follow');
    else if (name === 'Bottom_fabric') kinds.push('SeatFit');
    else if (/^Hair_(plait|tassel|band)$/.test(name)) kinds.push('DeskSweep');
    else if (name.startsWith('Hair_back_')) kinds.push('LiftNape');
    else if (name === 'Head_skin') kinds.push('Sip');
    else if (['Head_eye', 'Head_glint'].includes(name)) kinds.push('Blink', 'LookDown', 'LookSide');
    else if (['Head_liner', 'Head_lids', 'Head_brow'].includes(name)) kinds.push('Blink');
    if (['Head_liner', 'Head_lids'].includes(name)) kinds.push('LookDown');
    if (name === 'Head_freckles' || name === 'Head_beard' || kinds.includes('Blink') || kinds.includes('Sip'))
      kinds.push('Smile');
    if (
      portrait !== '06' &&
      /^Hair_(locks|wisps|waves_|quiff|accents|sweep|parting|temple|plait|tassel|band)/.test(name)
    )
      kinds.push('Sway', 'Follow');
    const targets = kinds.map(() => new Float32Array(pos.length));
    for (let i = 0; i < count; i++) {
      const p = v()
        .fromArray(pos, i * 3)
        .add(delta)
        .multiplyScalar(1000);
      // The standing portrait bakes the exposed eyeballs into the skin.
      // Restore the complexion under both moving lids for a clean blink.
      if (name === 'Head_skin' && p.z > 65) {
        const w =
          1 -
          smooth(
            Math.hypot((Math.abs(p.x) - (braid ? 56 : 58)) / (braid ? 30 : 32), (p.y - eyeHeight) / 27),
            0.95,
            1.26,
          );
        const blush = smooth(eyeHeight - 2 - p.y, 0, 41);
        for (const [k, c] of (braid
          ? [0.87, 0.415 - 0.152 * blush, 0.207 - 0.078 * blush]
          : [0.87, 0.416 - 0.077 * blush, 0.2 - 0.034 * blush]
        ).entries())
          color[4 * i + k] = Math.round(
            color[4 * i + k] * (1 - w) + 65535 * c * w * (tones[member]?.[k] ?? 1),
          );
      }
      const pairs = weights(name, p, armWeights?.[i])
        .filter(([, w]) => w > 0)
        .sort((a, b) => b[1] - a[1]);
      for (const [j, [key, w]] of pairs.entries()) {
        joints[4 * i + j] = bones.get(key).index;
        weights4[4 * i + j] = w;
      }
      for (let j = 0; j < kinds.length; j++) {
        if (portrait !== '06' && (kinds[j] === 'Sway' || kinds[j] === 'Follow')) {
          tipOffset(portrait, name, p, kinds[j])
            .multiplyScalar(0.001)
            .toArray(targets[j], 3 * i);
          continue;
        }
        // The iris looks around via its UVs. Only the glints travel
        // with gaze. A blink never retracts or squashes the cornea.
        if (lids && name === 'Head_eye') continue;
        if (lids && name === 'Head_glint') {
          const dx = kinds[j] === 'LookSide' ? -6.4 : 0;
          const dy = kinds[j] === 'LookDown' ? -10.6 : 0;
          const dz =
            -0.044 * (Math.abs(p.x) - 43) * Math.sign(p.x) * dx -
            (0.105 + 0.033 * (p.y - (braid ? 1184 : 1186))) * dy -
            0.017 * (dx * dx + dy * dy);
          v(dx, dy, dz)
            .multiplyScalar(0.001)
            .toArray(targets[j], 3 * i);
          continue;
        }
        const offset =
          kinds[j] === 'SeatFit'
            ? seatedCloth(p, pairs)
            : expression(name, p, kinds[j], v().fromArray(normals, i * 3), depth, braid);
        // Each face keeps its rest lip contour. Lift cheeks before pulling
        // the corners out, moving the moustache with the upper lip on 04.
        if (portrait !== '06' && kinds[j] === 'Smile') {
          if (name === 'Head_brow') {
            // Keep the original restrained rise on all three broad brows.
            if (braid) offset.y *= (portrait === '02' ? 0.85 : 0.69) * (1 + 0.17 * Math.sign(p.x));
          } else {
            offset.x *= braid ? 0.76 : 0.86;
            offset.y *=
              { '01': 0.94, '02': 0.78, '03': 0.82, '04': 0.91, '05': 0.87 }[portrait] *
              (1 + 0.045 * Math.sign(p.x));
          }
        }
        offset.multiplyScalar(0.001).toArray(targets[j], 3 * i);
      }
      if (node.translation) p.multiplyScalar(0.001).toArray(pos, 3 * i);
    }
    if (node.translation) {
      const a = g.accessors[attr.POSITION];
      for (let k = 0; k < 3; k++) {
        const col = pos.filter((v, i) => i % 3 === k);
        a.min[k] = Math.min(...col);
        a.max[k] = Math.max(...col);
      }
      delete node.translation;
    }
    node.skin = 0;
    stage.nodes.push(id);
    attr.JOINTS_0 = add(joints, 'VEC4', false, 34962);
    attr.WEIGHTS_0 = add(weights4, 'VEC4', false, 34962);
    if (kinds.length) {
      mesh.weights = kinds.map(() => 0);
      mesh.extras = { targetNames: kinds };
      prim.targets = targets.map((a) => ({ POSITION: add(a, 'VEC3', true, 34962) }));
      // Secondary dynamics are driven from the live head, even during
      // an interrupted action. Never reset them through the clip mixer.
      if (!kinds.includes('Sway') || kinds.includes('DeskSweep')) morphs.push({ id, kinds });
    }
  }
  if (lids) {
    for (const [id, node] of nodes.entries()) {
      if (!['Head_liner', 'Head_lids'].includes(node.name)) continue;
      const mesh = g.meshes[node.mesh];
      lids(mesh, node.name === 'Head_liner');
      morphs.push({ id, kinds: mesh.extras.targetNames });
    }
  }
  // The standing cuff has open undersides. Fold the knit back inside the
  // sleeve and bind both return edges to the moving cuff.
  const lining =
    g.materials.push({
      name: 'RibbedFacing',
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: braid ? [0.42, 0.316, 0.2, 1] : [0.005, 0.018, 0.044, 1],
        metallicFactor: 0,
        roughnessFactor: 0.87,
      },
    }) - 1;
  for (const s of [-1, 1]) {
    const geo = new LatheGeometry(
      [
        [24, 611],
        [25, 605],
        [28, 602],
        [36, 601.3],
        [38, 604],
        [39, 609],
      ].map((a) => new Vector2(...a)),
      96,
    );
    geo
      .scale(1, 1, 1.1)
      .translate(s * 200, 0, 25)
      .scale(0.001, 0.001, 0.001);
    const p = geo.attributes.position,
      j = new Uint8Array(p.count * 4),
      w = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      j[i * 4] = bones.get('Cuff' + side(s)).index;
      w[i * 4] = 1;
    }
    const attributes = {
      POSITION: add(p.array, 'VEC3', true, 34962),
      NORMAL: add(geo.attributes.normal.array, 'VEC3', false, 34962),
      JOINTS_0: add(j, 'VEC4', false, 34962),
      WEIGHTS_0: add(w, 'VEC4', false, 34962),
    };
    const mesh =
      g.meshes.push({
        primitives: [{ attributes, indices: add(geo.index.array, 'SCALAR', false, 34963), material: lining }],
      }) - 1;
    stage.nodes.push(g.nodes.push({ name: 'Facing_' + side(s), mesh, skin: 0 }) - 1);
  }
  stage.extras = {
    rigVersion,
    units: 'm',
    character: member ?? (braid ? '03' : '01'),
    sourceRevision: member || braid ? 8 : 6,
  };
  return { bones, morphs };
}
