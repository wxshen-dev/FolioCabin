import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { open } from './glb.mjs';
import { bind, rigVersion } from './rig.mjs';
import { pose, durations, fps } from './pose.mjs';
import { lidKeys, lidWeight } from './lid-pose.mjs';
import { studio } from './studio.mjs';

const braid = process.argv.includes('--03');
const outfit = process.argv.includes('--09') && process.argv.includes('--solo');
const member = process.argv.find((a) => /^--member=(02|04|05|06)$/.test(a))?.slice(-2);
const folder = process.argv.includes('--inkwear')
  ? `.cache/ink-${member}`
  : process.argv.includes('--tea')
    ? '.cache/06-tea'
    : `.cache/10-${member}`;
const base = member
    ? `${folder}/character.glb`
    : outfit
      ? '.cache/09-base/character.glb'
      : braid
        ? 'assets/characters/03/character.glb'
        : 'assets/characters/01/character.glb',
  dir = 'assets/characters/01/motion';
mkdirSync(dir, { recursive: true });
const doc = open(base),
  { g, add } = doc;
const { bones, morphs } = bind(doc, braid, member);
const solo = process.argv.includes('--solo');
const set = solo ? null : studio(doc);
g.asset.generator = 'FolioCabin · Workbench';
g.animations = [];
for (const [name, duration] of Object.entries(durations)) {
  const animation = { name, channels: [], samplers: [] };
  const times = Array.from({ length: duration * fps + 1 }, (_, i) => i / fps),
    frames = times.map((t) => pose(bones, name, t, undefined, braid));
  const input = add(times, 'SCALAR', true);
  function track(node, path, read) {
    const values = frames.map(read);
    // Generic glTF viewers may show a scene without autoplay. Keep the
    // desk version seated, and leave the standalone armature in bind pose.
    if (set && name === 'Seated') g.nodes[node][path] = values[0];
    if (path === 'rotation') {
      for (let i = 1; i < values.length; i++) {
        if (values[i].reduce((sum, x, k) => sum + x * values[i - 1][k], 0) < 0)
          values[i] = values[i].map((x) => -x);
      }
    }
    const output = add(values.flat(), path === 'weights' ? 'SCALAR' : path === 'rotation' ? 'VEC4' : 'VEC3');
    const sampler = animation.samplers.push({ input, output, interpolation: 'LINEAR' }) - 1;
    animation.channels.push({ sampler, target: { node, path } });
  }
  for (const b of bones.values()) {
    if (!b.parent || /^(Shin|Foot)/.test(b.name) || (braid && b.name === 'HeadPivot'))
      track(b.id, 'translation', ({ joints }) => {
        const p = joints.get(b.name).p.clone();
        const parent = joints.get(b.parent);
        if (parent) p.sub(parent.p).applyQuaternion(parent.r.clone().invert());
        return p.multiplyScalar(0.001).toArray();
      });
    track(b.id, 'rotation', (f) => f.joints.get(b.name).l.toArray());
  }
  for (const { id, kinds } of morphs)
    track(id, 'weights', (f) =>
      kinds.map((k, i) => {
        if (k === 'Sway' || k === 'Follow') return 0;
        if (k === lidKeys[i]) return lidWeight(i, f.m.Blink, f.m.LookDown, f.m.Smile);
        return k === 'DeskSweep' || k === 'LiftNape' || k === 'SeatFit' ? 1 : f.m[k];
      }),
    );
  if (set) {
    track(set.tea, 'translation', (f) => f.tea.p.clone().multiplyScalar(0.001).toArray());
    track(set.tea, 'rotation', (f) => f.tea.r.toArray());
    track(set.tea, 'scale', (f) => f.tea.scale);
    track(set.mug, 'translation', (f) => f.mug.p.clone().multiplyScalar(0.001).toArray());
    track(set.mug, 'rotation', (f) => f.mug.r.toArray());
    for (const [label, id] of set.moving)
      track(id, 'translation', (f) => [0, -0.002 * (f.hits[label] || 0), 0]);
  }
  g.animations.push(animation);
}
mkdirSync('artifacts/05', { recursive: true });
mkdirSync('artifacts/06', { recursive: true });
const file = member
  ? `${folder}/rig.glb`
  : outfit
    ? 'artifacts/09/outfit-rig.glb'
    : braid
      ? 'artifacts/06/03-rig.glb'
      : solo
        ? 'artifacts/05/character-rig.glb'
        : dir + '/workbench.glb';
await doc.save(file);
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
if (!solo && !braid)
  writeFileSync(
    dir + '/model.json',
    JSON.stringify(
      {
        rigVersion,
        source: hash(base),
        sha256: hash(file),
        joints: bones.size,
        fps,
        durations,
        bytes: readFileSync(file).length,
      },
      null,
      2,
    ) + '\n',
  );
