import { Vector3, Quaternion } from 'three';
import { bindHip, bindKnee } from './seating.mjs';

export const v = (...a) => new Vector3(...a),
  q = () => new Quaternion(),
  X = v(1, 0, 0),
  Y = v(0, 1, 0),
  Z = v(0, 0, 1);
export const rot = (axis, t) => q().setFromAxisAngle(axis, t),
  side = (s) => (s === 1 ? 'L' : 'R');
// Offset of 03's facial chart above 01, in millimetres (Blender refine.py).
export const braidElevation = 8;
export const rigVersion = 'fc-01.2';
export const fingers = {
  Little: [
    [6, 65, -34],
    [2, 89, -35],
    [-10, 104, -33],
  ],
  Ring: [
    [11, 66, -12],
    [6, 99, -12],
    [-10, 117, -12],
  ],
  Middle: [
    [11, 66, 11],
    [8, 104, 11],
    [-6, 126, 12],
  ],
  Index: [
    [9, 66, 35],
    [6, 100, 35],
    [-4, 120, 35],
  ],
  Thumb: [
    [-10, 33, 43],
    [-18, 63, 53],
    [-24, 86, 54],
  ],
};
export function skeleton() {
  const bones = new Map();
  function joint(name, parent, p) {
    bones.set(name, { name, parent, point: p });
  }
  joint('Pelvis', null, v(0, bindHip, 0));
  joint('Spine', 'Pelvis', v(0, 636, 0));
  joint('Chest', 'Spine', v(0, 792, 0));
  joint('Neck', 'Chest', v(0, 1002, 0));
  joint('HeadPivot', 'Neck', v(0, 1067, 0));
  for (const s of [-1, 1]) {
    const k = side(s);
    joint('Thigh' + k, 'Pelvis', v(s * 82, bindHip, 0));
    joint('Shin' + k, 'Thigh' + k, v(s * 93, bindKnee, 0));
    joint('Foot' + k, 'Shin' + k, v(s * 96, 116, -6));
    joint('Toe' + k, 'Foot' + k, v(s * 96, 53, 108));
    joint('Clavicle' + k, 'Chest', v(s * 51, 935, 0));
    joint('Arm' + k, 'Clavicle' + k, v(s * 157, 931, 0));
    joint('Forearm' + k, 'Arm' + k, v(s * 192, 763, 9));
    joint('Wrist' + k, 'Forearm' + k, v(s * 205, 607, 25));
    // Independent twist/bend controls keep the knit sleeves round at the elbow.
    joint('Elbow' + k, 'Arm' + k, v(s * 192, 763, 9));
    joint('Cuff' + k, 'Forearm' + k, v(s * 205, 607, 25));
    for (const [name, path] of Object.entries(fingers)) {
      for (const [i, [x, y, z]] of path.entries()) {
        const offset = v(x * s, -y, z).applyQuaternion(rot(Y, -s * 0.14));
        joint(
          name + i + k,
          i ? name + (i - 1) + k : 'Wrist' + k,
          bones
            .get('Wrist' + k)
            .point.clone()
            .add(offset),
        );
      }
    }
  }
  return bones;
}
