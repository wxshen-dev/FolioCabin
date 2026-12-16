import { highHead } from '../closet/catalog.mjs';
import { cup, pose } from '../motion/pose.mjs';
import { skeleton, v } from '../motion/skeleton.mjs';

// Leave a gap beside the laptop and turn the handle towards the right hand.
// Positions are in millimetres until exported to the WebGL scene.
export const laptopCup = { ...cup, home: v(-400, cup.home.y, 328), yaw: -1.43 };

// Change only the in-memory tracks. Retain the exported face, finger curls,
// left hand, liquid level and the original rim pivot at the lips.
export function fitLaptopCup({ scene, animations }) {
  const bones = skeleton();
  const rest = pose(bones, 'Seated', 0, laptopCup);
  const mug = scene.getObjectByName('Mug');
  if (scene.userData.contacts) scene.userData.contacts.cupHome = rest.mug.p.toArray();
  mug.position.copy(rest.mug.p).multiplyScalar(0.001);
  mug.quaternion.copy(rest.mug.r);
  for (const clip of animations) {
    const drinking = clip.name === 'Drink';
    const frames = new Map();
    for (const track of clip.tracks) {
      const [node, channel] = track.name.split('.');
      const vessel = node === 'Mug';
      if (
        !vessel &&
        !(drinking && /^(Arm|Forearm|Wrist|Elbow|Cuff)R$/.test(node) && channel === 'quaternion')
      )
        continue;
      track.times.forEach((t, i) => {
        if (drinking && !frames.has(t))
          frames.set(t, pose(bones, 'Drink', t, laptopCup, highHead(scene.userData.person)));
        const frame = drinking ? frames.get(t) : rest;
        if (!vessel) frame.joints.get(node).l.toArray(track.values, 4 * i);
        else if (channel === 'position')
          frame.mug.p
            .clone()
            .multiplyScalar(0.001)
            .toArray(track.values, 3 * i);
        else frame.mug.r.toArray(track.values, 4 * i);
      });
    }
  }
}
