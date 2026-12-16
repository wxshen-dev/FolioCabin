import { bobDynamics, warmGreeting } from './bob.js';
import { isStudioPortrait } from './portrait.js';
import { highHead } from '../closet/catalog.mjs';
import { AnimationMixer, LoopOnce, MathUtils, Vector3, Quaternion } from 'three';
import { skeleton } from '../motion/skeleton.mjs';
import { pose, gazeAt } from '../motion/pose.mjs';
import { greetingDuration } from '../motion/greeting.mjs';

import { trackLids } from '../motion/lid-pose.mjs';
import { irisMapping } from '../closet/iris.js';

// The original GLB actions keep driving the desk, keys and cup. A greeting
// takes over only the actor, using the live camera as its eye target.
export function actor({ scene, animations }, camera, screenFocus) {
  const mixer = new AnimationMixer(scene);
  const actions = ['Typing', 'Idle', 'Typing', 'Drink'].map((name) =>
    mixer.clipAction(animations.find((c) => c.name === name)),
  );
  const bones = skeleton();
  const joints = Array.from(bones.keys(), (name) => scene.getObjectByName(name));
  const braid = highHead(scene.userData.person);
  const studio = isStudioPortrait(scene.userData.person);
  const face = [],
    keys = [];
  scene.traverse((node) => {
    if (/^Key(Index|Middle|Ring|Little|Thumb)[LR]$/.test(node.name)) keys.push(node);
    if (!node.morphTargetDictionary) return;
    for (const [field, index] of Object.entries(node.morphTargetDictionary)) {
      if (['Blink', 'LookDown', 'LookSide', 'Smile', 'Sip'].includes(field))
        face.push({ values: node.morphTargetInfluences, field, index });
    }
  });
  let i = 0,
    typing = 0,
    pending = false,
    hello = null;
  function play(index) {
    i = index;
    const a = actions[i];
    a.reset().setLoop(LoopOnce, 1).play();
    a.clampWhenFinished = true;
    mixer.update(0);
  }
  const head = scene.getObjectByName('HeadPivot');
  const secondary = bobDynamics(scene, head);
  const patch = scene.getObjectByName('Head_eye');
  const mapIris = irisMapping(patch);
  const moveLids = trackLids(scene, patch);
  function updateIris() {
    moveLids?.();
    mapIris();
  }
  const orientation = new Quaternion();
  let previous;
  function readLine(dt) {
    if (screenFocus && i % 2 === 0) {
      const target = screenFocus(typing);
      if (!previous) previous = target;
      else previous.lerp(target, 1 - Math.exp(-dt * 13));
      const eye = head.localToWorld(new Vector3(0, braid ? 0.117 : 0.119, braid ? 0.112 : 0.116));
      const goal = gazeAt(eye, head.getWorldQuaternion(orientation), previous);
      const visible = 1 - patch.morphTargetInfluences[patch.morphTargetDictionary.Blink];
      const weight =
        MathUtils.smoothstep(actions[i].time, 0, 0.32) * (1 - MathUtils.smoothstep(actions[i].time, 4.7, 5));
      for (const { values, index, field } of face)
        if (field in goal) values[index] = MathUtils.lerp(values[index], visible * goal[field], weight);
    }
    updateIris();
  }
  play(0);
  readLine(0);

  function begin() {
    pending = false;
    // Hold the exact interrupted frame, including any depressed key.
    hello = {
      time: 0,
      joints: joints.map((j) => j.quaternion.clone()),
      face: face.map(({ values, index }) => values[index]),
      keys: keys.map((k) => k.position.y),
    };
  }

  function wave(dt) {
    hello.time += dt;
    const t = Math.min(greetingDuration, hello.time);
    const blend = MathUtils.smoothstep(t, 0, 0.235);
    const { x, y, z } = camera.position;
    const frame = pose(bones, 'Seated', t, undefined, braid, {
      studio,
      gathered: ['pine', 'lilac'].includes(scene.userData.top),
      yaw: Math.atan2(x, z),
      pitch: Math.atan2((braid ? 1.078 : 1.08) - y, Math.hypot(x, z)),
    });
    if (moveLids) warmGreeting(t, frame.m, scene.userData.person);
    for (const [k, j] of joints.entries())
      j.quaternion.slerpQuaternions(hello.joints[k], frame.joints.get(j.name).l, blend);
    for (const [k, { values, index, field }] of face.entries())
      values[index] = MathUtils.lerp(hello.face[k], frame.m[field], blend);
    for (const [k, key] of keys.entries()) key.position.y = hello.keys[k] * (1 - blend);
    if (t >= greetingDuration) {
      hello = null;
      actions[i].stop();
      play(i === 1 || i === 2 ? 2 : 0);
    }
  }
  return {
    get typing() {
      return typing;
    },
    get action() {
      return hello ? 'Greeting' : actions[i].getClip().name;
    },
    greet() {
      if (hello || pending) return;
      // Never release a moving cup. The last Drink frame is at rest.
      if (i === 3) pending = true;
      else begin();
    },
    tick(dt) {
      if (hello) {
        wave(dt);
        secondary?.(dt);
        updateIris();
        return;
      }
      if (!actions[i].isRunning()) {
        if (pending) {
          begin();
          wave(dt);
          secondary?.(dt);
          updateIris();
          return;
        }
        actions[i].stop();
        play((i + 1) % actions.length);
      }
      if (i % 2 === 0) typing += dt;
      mixer.update(dt);
      readLine(dt);
      secondary?.(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
