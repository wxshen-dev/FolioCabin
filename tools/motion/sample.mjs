// Read the delivered GLB independently of the pose solver. Evaluate sampled
// skinning and shape keys on the CPU, including the exported inverse binds.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { open } from './glb.mjs';
export function reader(path = 'assets/characters/01/motion/workbench.glb') {
  const { g, data } = open(path),
    rig = g.skins[0];
  const index = new Map(g.nodes.map((n, i) => [n.name, i]));
  const names = rig.joints.map((i) => g.nodes[i].name);
  const clips = g.animations.map((a) => ({
    name: a.name,
    tracks: a.channels.map((c) => {
      const s = a.samplers[c.sampler],
        v = data(s.output),
        t = data(s.input);
      return { ...c.target, v, t, size: v.length / t.length };
    }),
  }));
  const inverse = rig.joints.map((_, i) => new Matrix4().fromArray(data(rig.inverseBindMatrices), 16 * i));
  const ids = rig.joints.map((jid, i) => [jid, i]),
    parents = [];
  g.nodes.forEach((n, i) => n.children?.forEach((child) => (parents[child] = i)));
  const transforms = g.nodes.map((n) => ({
    p: new Vector3(...(n.translation || [])),
    r: new Quaternion(),
    w: [],
    mat: new Matrix4(),
  }));
  const unit = new Vector3(1, 1, 1),
    mats = ids.map(() => new Matrix4());
  function frame(name, i) {
    const { tracks } = clips.find((c) => c.name === name);
    for (const { node, path, v, size } of tracks) {
      const obj = transforms[node],
        k = i * size;
      if (path === 'translation') obj.p.fromArray(v, k);
      if (path === 'rotation') obj.r.fromArray(v, k);
      if (path === 'weights') obj.w = v.subarray(k, k + size);
    }
    for (const [jid, k] of ids) {
      const { mat, p, r } = transforms[jid];
      mat.compose(p, r, unit);
      if (parents[jid] != null) mat.premultiply(transforms[parents[jid]].mat);
      mats[k].multiplyMatrices(mat, inverse[k]);
    }
    return transforms[index.get('Mug')];
  }
  function mesh(name) {
    const id = index.get(name),
      p = g.meshes[g.nodes[id].mesh].primitives[0],
      a = p.attributes;
    const pos = data(a.POSITION),
      j = data(a.JOINTS_0),
      w = data(a.WEIGHTS_0),
      morphs = (p.targets || []).map((t) => data(t.POSITION));
    const base = new Vector3(),
      temp = new Vector3(),
      result = new Vector3();
    return {
      pos,
      j,
      w,
      count: pos.length / 3,
      dominant: (i) => names[j[4 * i]],
      point(i) {
        base.fromArray(pos, i * 3);
        morphs.forEach((m, k) => base.addScaledVector(temp.fromArray(m, 3 * i), transforms[id].w[k]));
        result.set(0, 0, 0);
        for (let k = i * 4; k < i * 4 + 4 && w[k] > 0; k++)
          result.addScaledVector(temp.copy(base).applyMatrix4(mats[j[k]]), w[k]);
        return result.multiplyScalar(1000);
      },
    };
  }
  return { g, data, rig, names, frame, mesh, clips, transforms, index };
}
