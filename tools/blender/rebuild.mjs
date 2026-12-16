import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import validator from 'gltf-validator';
import { bake } from '../model/lighting.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
function blender() {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH;
  if (process.env.ProgramFiles) {
    const dir = join(process.env.ProgramFiles, 'Blender Foundation');
    if (existsSync(dir)) {
      const versions = readdirSync(dir).filter((s) => /^Blender \d/.test(s));
      for (const version of versions.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))) {
        const exe = join(dir, version, 'blender.exe');
        if (existsSync(exe)) return exe;
      }
    }
  }
  return 'blender';
}
function run(file, ...args) {
  const result = spawnSync(file, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(file + ' failed, exit ' + result.status);
}

const member = process.argv.find((a) => /^--member=(02|04|05|06)$/.test(a))?.slice(-2);
const tea = process.argv.includes('--tea');
if (tea && member !== '06') throw Error('--tea requires --member=06');
const ink = process.argv.includes('--inkwear');
const tops = process.argv.includes('--tops');
if (ink && !process.argv.includes('--lookbook') && (tea || !['05', '06'].includes(member)))
  throw Error('Ink tailoring needs --member=05 or --member=06');
const cacheFolder = ink ? `.cache/ink-${member}` : tea ? '.cache/06-tea' : `.cache/10-${member}`;
const orbit = process.argv.includes('--09');
const braid = member ? ['02', '06'].includes(member) : process.argv.includes('--03');
const refineHair = process.argv.includes('--refine-hair');
if (process.argv.includes('--jianghu')) {
  const args = ['-b', '--factory-startup', '--python-exit-code', '1', '-P'];
  if (process.argv.includes('--film')) {
    run(process.execPath, 'tests/portrait-review.mjs', '--jianghu', '--movie');
    run(blender(), ...args, 'tools/blender/tea_movie.py', '--', '--jianghu');
  } else if (process.argv.includes('--fit')) {
    run(process.execPath, 'tools/closet/jianghu-motion.mjs');
    run(blender(), ...args, 'tools/blender/closet_check.py', '--', '--jianghu');
  } else {
    run(process.execPath, 'tools/closet/jianghu.mjs');
    run(process.execPath, 'tools/closet/split.mjs', '--manifest');
    run(blender(), ...args, 'tools/blender/jianghu.py');
  }
} else if (process.argv.includes('--blockout') || refineHair) {
  const { read, assemble } = await import('../closet/assemble.mjs');
  const ids = refineHair ? ['02', '04', '06'] : ['02', '03', '04', '05', '06'];
  const study = join(root, '.cache/blockout');
  await mkdir(study, { recursive: true });
  for (const person of ids) {
    const look = { person, top: 'bomber', bottom: 'cargo', shoes: 'runners' };
    const files = {};
    for (const id of Object.values(look))
      files[id] = read(await readFile(join(root, 'assets/wardrobe', id + '.glb')));
    await writeFile(join(study, person + '.glb'), assemble(files, look));
  }
  const revision = refineHair ? ['--refine-hair'] : [];
  for (const flag of [refineHair ? '--reference' : '--baseline', '--extra']) {
    run(
      blender(),
      '-b',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--disable-autoexec',
      '-P',
      'tools/blender/blockout.py',
      '--',
      ...ids,
      ...revision,
      flag,
    );
  }
  run(process.execPath, 'tools/closet/blockout.mjs', ...revision);
} else if (
  process.argv.includes('--tea-fit') ||
  process.argv.includes('--tea-video') ||
  process.argv.includes('--portrait-video')
) {
  const script = process.argv.includes('--tea-fit') ? 'closet_check' : 'tea_movie';
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/' + script + '.py',
    '--',
    process.argv.includes('--portrait-video') ? '--portraits' : '--tea',
  );
} else if (process.argv.includes('--silk-study')) {
  run(blender(), '-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools/blender/silk_study.py');
  run(process.execPath, 'tools/closet/boards.mjs', '--silk');
} else if (process.argv.includes('--hair-study')) {
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '--disable-autoexec',
    '-P',
    'tools/blender/hair_study.py',
  );
  run(process.execPath, 'tools/closet/boards.mjs', '--hair');
} else if (member) {
  const args = [
    `--member=${member}`,
    ...(ink ? ['--inkwear'] : []),
    ...(tea ? ['--tea'] : []),
    ...(braid ? ['--03'] : []),
  ];
  run(process.execPath, 'tools/model/build.mjs', ...args);
  const base = ['-b', '--factory-startup', '-t', '1', '--python-exit-code', '1', '-P'];
  run(
    blender(),
    ...base,
    'tools/blender/refine.py',
    '--',
    ...args,
    ...(process.argv.includes('--draft') ? ['draft'] : []),
  );
  if (!process.argv.includes('--draft')) {
    await publishModel();
    run(process.execPath, 'tools/motion/build.mjs', '--solo', ...args);
    if (!tea)
      run(
        blender(),
        ...base,
        'tools/blender/closet_thumbs.py',
        '--',
        ...args,
        ...(tops ? ['--tops'] : []),
        ...(process.argv.includes('--portrait-only') ? ['--portrait-only'] : []),
      );
  }
} else if (process.argv.includes('--lookbook')) {
  const stage = ink
    ? '--inkwear'
    : process.argv.includes('--faces')
      ? '--faces'
      : process.argv.includes('--10')
        ? '--10'
        : '--09';
  run(process.execPath, 'tools/closet/fixtures.mjs', stage);
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/outfit.py',
    '--',
    stage,
  );
} else if (process.argv.includes('--controls')) {
  const { read, assemble } = await import('../closet/assemble.mjs');
  const { outfits } = await import('../closet/catalog.mjs');
  await mkdir(join(root, '.cache/control'), { recursive: true });
  const cast = process.argv.includes('--portraits') ? ['01', '02', '03', '04', '05'] : ['01', '03'];
  for (const { person, top, bottom, shoes } of outfits) {
    if (!cast.includes(person)) continue;
    if ((braid && person !== '03') || (process.argv.includes('--01') && person !== '01')) continue;
    const look =
      person === '03'
        ? { person, top: 'hoodie', bottom: 'joggers', shoes: 'trainers' }
        : { person, top, bottom, shoes };
    const files = {};
    for (const id of Object.values(look))
      files[id] = read(await readFile(join(root, 'assets/wardrobe', id + '.glb')));
    await writeFile(join(root, '.cache/control', person + '.glb'), assemble(files, look));
    run(
      blender(),
      '-b',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '-P',
      'tools/blender/control_rig.py',
      '--',
      person,
      ...(process.argv.includes('--movie') ? ['--movie'] : []),
    );
  }
} else if (process.argv.includes('--site-art')) {
  const { loadProfile } = await import('../site/content.mjs');
  const { read, assemble } = await import('../closet/assemble.mjs');
  const { parseArgs } = await import('node:util');
  const { values } = parseArgs({
    options: {
      'site-art': { type: 'boolean' },
      profile: { type: 'string', default: 'portfolio' },
      covers: { type: 'boolean' },
    },
  });
  const { wardrobeChoice, assetIds } = await import('../closet/catalog.mjs');
  const config = loadProfile(values.profile).index.studio;
  const { character, pet } = config;
  if (pet !== null && pet !== 'cat') throw Error('The desk portrait supports cat or null');
  const look = wardrobeChoice(config);
  const files = {};
  for (const id of assetIds(look, true)) {
    files[id] = read(await readFile(join(root, 'assets/wardrobe', id + '.glb')));
  }
  await mkdir(join(root, '.cache/07'), { recursive: true });
  await mkdir(join(root, 'artifacts/07/art'), { recursive: true });
  await writeFile(join(root, '.cache/07/portrait.glb'), assemble(files, look, true));
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/site_art.py',
    '--',
    character,
    pet ?? 'none',
    ...(values.covers ? ['--covers'] : []),
  );
} else if (process.argv.includes('--fit')) {
  run(process.execPath, 'tools/closet/fixtures.mjs');
  run(blender(), '-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools/blender/closet_check.py');
} else if (orbit) {
  await mkdir(join(root, 'artifacts/09'), { recursive: true });
  run(process.execPath, 'tools/model/build.mjs', '--09');
  const args = ['-b', '--factory-startup', '-t', '1', '--python-exit-code', '1', '-P'];
  run(blender(), ...args, 'tools/blender/refine.py', '--', '--09');
  await publishModel();
  run(process.execPath, 'tools/motion/build.mjs', '--solo', '--09');
  run(blender(), ...args, 'tools/blender/closet_thumbs.py', '--', '--09');
} else if (braid && !process.argv.includes('--render')) {
  run(process.execPath, 'tools/model/build.mjs', '--03');
  // Keep floating-point accumulation order stable when generating cloth tangents.
  run(
    blender(),
    '-b',
    '--factory-startup',
    '-t',
    '1',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/refine.py',
    '--',
    '--03',
  );
  await publishModel();
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/closet_thumbs.py',
    ...(tops ? ['--', '--tops'] : process.argv.includes('--portrait-only') ? ['--', '--portrait-only'] : []),
  );
} else if (process.argv.includes('--movie')) {
  run(process.execPath, 'tools/motion/record.mjs');
  run(blender(), '-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools/blender/movie.py');
} else if (process.argv.includes('--motion')) {
  run(
    blender(),
    '-b',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/motion.py',
    '--',
    'check',
  );
} else if (process.argv.includes('--render')) {
  run(
    blender(),
    '-b',
    '--factory-startup',
    braid ? 'artifacts/06/03-studio.blend' : 'artifacts/01/01-studio.blend',
    '--python-exit-code',
    '1',
    '-P',
    'tools/blender/portraits.py',
  );
} else {
  run(process.execPath, 'tools/model/build.mjs');
  run(blender(), '-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools/blender/refine.py');
  await publishModel();
  if (tops || process.argv.includes('--portrait-only'))
    run(
      blender(),
      '-b',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '-P',
      'tools/blender/closet_thumbs.py',
      '--',
      '--01',
      tops ? '--tops' : '--portrait-only',
    );
}

async function publishModel() {
  // The editable file uses physical lighting. Bake visibility for the WebGL
  // mesh only, directly in Blender's tightly packed, linear RGBA16 stream.
  const file = await readFile(
    join(
      root,
      member
        ? `${cacheFolder}/refined.glb`
        : orbit
          ? '.cache/09-base/refined.glb'
          : braid
            ? '.cache/03-base/refined.glb'
            : '.cache/01-base/refined.glb',
    ),
  );
  const length = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + length));
  function attribute(id, expected) {
    const a = gltf.accessors[id],
      view = gltf.bufferViews[a.bufferView];
    const itemSize = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    if (view.byteStride || !itemSize || !Type || (expected && expected !== a.componentType))
      throw new Error('Unexpected Blender attribute layout at accessor ' + id);
    const start = file.byteOffset + length + 28 + (view.byteOffset || 0) + (a.byteOffset || 0);
    return { count: a.count, itemSize, array: new Type(file.buffer, start, a.count * itemSize) };
  }
  // Hand and ear meshes retain local origins. Translate only a scratch copy
  // for occlusion so moving or reusing a component keeps its pivot intact.
  if (gltf.nodes.some((n) => n.matrix || n.rotation || n.scale || (n.translation && n.mesh == null)))
    throw new Error('Only mesh translations are supported by the visibility bake');
  function worldPositions(id, meshId) {
    const nodes = gltf.nodes.filter((n) => n.mesh === meshId);
    if (nodes.length !== 1) throw new Error('Visibility bake requires one instance per mesh');
    const attr = attribute(id, 5126),
      delta = nodes[0].translation;
    if (delta) attr.array = attr.array.map((x, i) => x + delta[i % 3]);
    return attr;
  }
  const meshes = gltf.meshes.flatMap((mesh, meshId) =>
    mesh.primitives.map((p) => ({
      name: gltf.nodes.find((n) => n.mesh === meshId).name,
      material: gltf.materials[p.material],
      geometry: {
        attributes: {
          position: worldPositions(p.attributes.POSITION, meshId),
          normal: attribute(p.attributes.NORMAL, 5126),
          color: attribute(p.attributes.COLOR_0, 5123),
        },
        index: attribute(p.indices),
      },
    })),
  );
  // Bake the head without the interchangeable fringe. Otherwise the old
  // locks leave dark silhouettes on a bare forehead when the haircut changes.
  const faceOnly =
    !tea && !orbit && member !== '06'
      ? meshes
          .filter((m) => m.name.startsWith('Head_'))
          .map((m) => {
            const a = m.geometry.attributes;
            return {
              ...m,
              geometry: {
                ...m.geometry,
                attributes: { ...a, color: { ...a.color, array: a.color.array.slice() } },
              },
            };
          })
      : [];
  if (braid) {
    // Do not paint a permanent braid-shaped shadow on the transferable pullover.
    // The viewport renders its shadow live for the selected pose and character.
    const plait = (m) => /^Hair_(plait|band|tassel|gather)/.test(m.name);
    bake(
      meshes.filter((m) => !plait(m)),
      132,
    );
    bake(meshes.filter(plait), 132);
  } else bake(meshes, 132);
  if (faceOnly.length) {
    bake(faceOnly, 132);
    for (const head of faceOnly) {
      if (!['Head_skin', 'Head_brow'].includes(head.name)) continue;
      const original = meshes.find((m) => m.name === head.name).geometry.attributes;
      const pos = original.position.array,
        rgb = original.color.array,
        unshadowed = head.geometry.attributes.color.array;
      for (let j = 0; j < pos.length; j += 3) {
        const amount = Math.max(0, Math.min(1, (pos[j + 1] - 1.2) / 0.047));
        for (let k = (4 * j) / 3; k < (4 * j) / 3 + 3; k++)
          rgb[k] = Math.round(rgb[k] + amount * (unshadowed[k] - rgb[k]));
      }
    }
  }
  const { issues } = await validator.validateBytes(file);
  if (issues.numErrors || issues.numWarnings) throw new Error(JSON.stringify(issues.messages.slice(0, 5)));
  const record = {
    id: braid ? 'copper-braid' : 'chestnut-wave',
    revision: member || braid ? 8 : 6,
    kind: 'static-study',
    file: 'character.glb',
    units: 'm',
    up: '+Y',
    front: '+Z',
    parts: gltf.nodes
      .find((n) => n.name === (braid ? 'FC03' : 'FC01'))
      .children.map((i) => gltf.nodes[i].name),
    vertices: meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0),
    triangles: meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0),
    primitives: meshes.length,
    textures: gltf.images.length,
    bytes: file.length,
    sha256: createHash('sha256').update(file).digest('hex'),
  };
  if (member) {
    console.log(record.triangles, 'triangles', record.bytes, 'bytes');
    if (record.triangles >= 350000 || record.bytes >= 12 * 1024 ** 2) throw Error('Exceeded study budget');
    return writeFile(join(root, `${cacheFolder}/character.glb`), file);
  }
  if (orbit) return writeFile(join(root, '.cache/09-base/character.glb'), file);
  if (record.bytes >= 12 * 1024 * 1024 || record.triangles >= 350000)
    throw new Error('Exceeded study budget');
  if (!braid) {
    const shared = join(root, 'assets/shared/hands');
    await mkdir(shared, { recursive: true });
    for (const name of ['Hand_L.glb', 'Hand_R.glb'])
      await copyFile(join(root, '.cache/01-base', name), join(shared, name));
  }
  const out = join(root, braid ? 'assets/characters/03' : 'assets/characters/01');
  await mkdir(out, { recursive: true });
  await writeFile(join(out, record.file), file);
  await writeFile(join(out, 'model.json'), JSON.stringify(record, null, 2) + '\n');
  console.log(record);
}
