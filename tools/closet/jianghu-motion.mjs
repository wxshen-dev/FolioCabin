// A test-only take of the camera-driven gesture, with the real scene skeleton.
import { open } from '../motion/glb.mjs';
import { skeleton } from '../motion/skeleton.mjs';
import { pose, fps } from '../motion/pose.mjs';
import { greetingDuration } from '../motion/greeting.mjs';
const bones = skeleton();
for (const person of ['05', '06']) {
  const doc = open('artifacts/11/jianghu/' + person + '-desk.glb');
  const { g, add } = doc;
  const rest = g.animations.find((a) => a.name === 'Seated');
  const hello = structuredClone(rest);
  hello.name = 'Greeting';
  const times = Array.from({ length: Math.ceil(greetingDuration * fps) + 1 }, (_, i) => i / fps);
  const frames = times.map((t) =>
    pose(bones, 'Seated', t, undefined, person === '06', {
      gathered: true,
      studio: true,
      yaw: -0.285,
      pitch: -0.33,
    }),
  );
  const input = add(times, 'SCALAR', true);
  for (const { sampler, target } of hello.channels) {
    const track = hello.samplers[sampler],
      name = g.nodes[target.node].name;
    const w = g.accessors[track.output].count / g.accessors[track.input].count;
    const stride = { rotation: 4, translation: 3, scale: 3, weights: w }[target.path];
    const start = Array.from(doc.data(track.output).subarray(0, stride));
    const values = frames.flatMap((frame) =>
      target.path === 'rotation' && bones.has(name) ? frame.joints.get(name).l.toArray() : start,
    );
    track.output = add(values, g.accessors[track.output].type);
    track.input = input;
  }
  g.animations.push(hello);
  await doc.save('.cache/jianghu/' + person + '-wave.glb');
}
