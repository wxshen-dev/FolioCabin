import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Mesh, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { read, assemble } from '../tools/closet/assemble.mjs';
import { editorLine, readingPoint } from '../tools/study/library/live-screen.js';
import { actor } from '../tools/study/actor.js';
import { fitLaptopCup, laptopCup } from '../tools/study/desk-motion.js';
import { greetingDuration } from '../tools/motion/greeting.mjs';

async function load(person) {
  const look = { person, top: 'hoodie', bottom: 'joggers', shoes: 'trainers' };
  const files = {};
  for (const id of [...Object.values(look), 'desk']) {
    const item = read(readFileSync('assets/wardrobe/' + id + '.glb'));
    // Keep the actual skin, transforms and morphs. Node has no DOM image decoder.
    item.g.materials = item.g.materials.map(({ name }) => ({ name }));
    files[id] = item;
  }
  const gltf = await new GLTFLoader().parseAsync(assemble(files, look, true).buffer, '');
  fitLaptopCup(gltf);
  return gltf;
}

for (const who of ['01', '02', '03', '04', '05'])
  test(who + ' interrupts typing, looks at the visitor, waves and returns to the keyboard', async () => {
    const gltf = await load(who),
      { scene } = gltf;
    const camera = { position: new Vector3(0.97, 1.69, 4.45) };
    const player = actor(gltf, camera);
    const node = (name) => scene.getObjectByName(name);
    const point = (name) => node(name).getWorldPosition(new Vector3());
    const hand = node('Hand_R');
    const home = point('WristR');
    player.tick(13 / 30);
    const frozen = player.typing,
      start = point('WristR');
    player.greet();
    player.tick(0);
    assert.ok(point('WristR').distanceTo(start) < 1e-6);
    const palm = new Vector3(),
      eye = new Vector3();
    const waves = [];
    let reached = false;
    let blink = 0,
      travel = 0;
    const layers = [];
    scene.traverse((part) => {
      if (part.name.startsWith('Hair_') && part.morphTargetDictionary?.Follow != null) layers.push(part);
    });
    assert.ok(layers.length >= 2);
    for (let i = 1; i <= Math.floor(greetingDuration * 30); i++) {
      player.tick(1 / 30);
      scene.updateMatrixWorld(true);
      assert.equal(player.action, 'Greeting');
      assert.equal(player.typing, frozen);
      if (i >= 60 && i < 80) {
        const lids = node('Head_lids');
        blink = Math.max(blink, lids.morphTargetInfluences[lids.morphTargetDictionary.LidClosed]);
      }
      for (const lock of layers)
        travel = Math.max(travel, Math.abs(lock.morphTargetInfluences[lock.morphTargetDictionary.Follow]));
      if (i === 38) player.greet(); // no second greeting queued
      if (i >= 45 && i <= 74) {
        const wrist = point('WristR');
        assert.ok(wrist.y > 0.98 && wrist.x < -0.22);
        reached = true;
        waves.push(point('Middle2R').x - wrist.x);
        const head = node('HeadPivot');
        head.getWorldDirection(eye);
        assert.ok(eye.angleTo(camera.position.clone().sub(point('HeadPivot'))) < 0.09);
        const face = node('Head_skin');
        const smile = face.morphTargetInfluences[face.morphTargetDictionary.Smile];
        assert.ok(Math.abs(smile - 0.595) < 0.065, 'soft greeting near the standing portrait expression');
      }
      for (let k = 0; k < hand.geometry.attributes.position.count; k += 9) {
        hand.getVertexPosition(k, palm).applyMatrix4(hand.matrixWorld).multiplyScalar(1000);
        assert.ok(palm.z < 488, 'hand behind the display');
        assert.ok(
          palm.y > laptopCup.home.y + 60 ||
            Math.hypot(palm.x - laptopCup.home.x, palm.z - laptopCup.home.z) > 58,
          'hand clears the mug',
        );
      }
    }
    assert.equal(blink, 1);
    assert.ok(travel > 0.05 && travel <= 1);
    assert.ok(reached && Math.max(...waves) - Math.min(...waves) > 0.04);
    player.tick(0.04);
    assert.equal(player.action, 'Typing');
    assert.ok(point('WristR').distanceTo(home) < 1e-5);
    player.tick(0.3);
    assert.ok(player.typing > frozen);
    // Interrupting a drink must wait for the cup, saucer and hand to settle.
    for (let i = 0; player.action !== 'Drink' && i < 210; i++) player.tick(0.1);
    assert.equal(player.action, 'Drink');
    player.tick(3.1);
    player.greet();
    assert.equal(player.action, 'Drink');
    assert.ok(point('Mug').y > 0.8);
    for (let i = 0; player.action !== 'Greeting' && i < 60; i++) player.tick(0.1);
    assert.equal(player.action, 'Greeting');
    assert.ok(point('Mug').multiplyScalar(1000).distanceTo(laptopCup.home) < 0.01);
    player.tick(greetingDuration);
    assert.equal(player.action, 'Typing');
    player.dispose();
  });

for (const who of ['03', '01'])
  test(
    who + ' keeps parallel iris motion, reads the editor, meets the lens and resumes reading',
    async () => {
      const gltf = await load(who);
      const braid = who === '03';
      const eyes = gltf.scene.getObjectByName('Head_eye');
      const head = gltf.scene.getObjectByName('HeadPivot');
      const { position, uv } = eyes.geometry.attributes;
      const centers = [-1, 1].map((side) => {
        let best = Infinity,
          index;
        for (let j = 0; j < uv.count; j++) {
          if (Math.sign(position.getX(j)) !== side) continue;
          const distance = Math.hypot(uv.getX(j) - 0.5, uv.getY(j) - 0.5);
          if (distance < best) {
            best = distance;
            index = j;
          }
        }
        assert.ok(Math.abs(position.getX(index) - (braid ? 0.056 : 0.058) * side) < 0.003);
        return index;
      });
      const camera = { position: new Vector3(0, 1.1, 4) };
      const target = new Vector3(0.096, 0.81, 0.548);
      const player = actor(gltf, camera, () => target.clone());
      const weight = (k) => eyes.morphTargetInfluences[eyes.morphTargetDictionary[k]];
      function checkReading() {
        const pitch = weight('LookDown') * 0.44;
        const yaw = -weight('LookSide') * 0.24;
        const ray = new Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          -Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        );
        ray.applyQuaternion(head.getWorldQuaternion(new Quaternion()));
        const origin = head.localToWorld(new Vector3(0, braid ? 0.117 : 0.119, braid ? 0.112 : 0.116));
        assert.ok(ray.angleTo(target.clone().sub(origin)) < 0.01);
        assert.ok(weight('LookDown') > 0.52);
        checkSpacing();
      }
      function checkSpacing() {
        // Compare in head space after morphing and before skeleton rotation.
        const pupils = centers.map(
          (j) => Mesh.prototype.getVertexPosition.call(eyes, j, new Vector3()).x - (uv.getX(j) - 0.5) * 0.092,
        );
        assert.ok(Math.abs(pupils[1] - pupils[0] - (braid ? 0.1088 : 0.1152)) < 0.0001);
      }
      player.tick(0.7);
      checkReading();
      player.greet();
      player.tick(1.67);
      assert.ok(Math.abs(weight('LookDown')) < 0.1);
      checkSpacing();
      player.tick(greetingDuration - 1.67 + 0.001);
      player.tick(0.7);
      checkReading();
      player.dispose();
    },
  );

test('screen fixation follows the highlighted code row', () => {
  const rows = new Set();
  for (let k = 0; k < 104; k++) {
    const t = k / 5;
    const { row } = editorLine(t);
    const [x, y] = readingPoint(t);
    rows.add(row);
    assert.ok(x > -0.5 && x < 0);
    assert.ok(Math.abs((0.5 - y) * 800 - (126 + 43 * (row + 4) - 14)) < 0.01);
  }
  assert.equal(rows.size, 4);
});
