import { group, batch } from '../model.js';
import { finishes } from './forms.js';
import { hull } from './hull.js';
import { library } from './library.js';
import { furniture } from './furniture.js';
import { rover } from './cat.js';

export function orbitalShell(scene, contacts, { bag, pet: petId }, dusk, shade, sky) {
  const root = group(scene, 0, 0, 0);
  root.name = 'OrbitalLab';
  const m = finishes();
  for (const material of [m.steel, m.brass, m.hull, m.trim]) {
    material.envMap = scene.environment;
    material.envMapIntensity = 0.59;
  }
  const shell = hull(root, m, dusk, sky);
  const clock = library(shell.back, m, bag, shade);
  batch(shell.back);
  batch(shell.left);
  shell.back.add(clock);
  const projection = furniture(scene, root, m, contacts, shade);
  const pet = __HAS_CAT__ && petId === 'cat' ? rover(root, m, shade) : null;
  return {
    ...shell,
    pet,
    marks: [
      ['lamp', [-0.805, 0.978, 0.53], 0.422, 0.34],
      ['earth', [-1.163, 1.201, 0.122], 0.956, 0.85],
      ['orrery', [0.244, 1.558, -0.735], 0.456, 0.394],
    ],
    update(time) {
      clock.rotation.y = 0.31 * time;
      projection.rotation.y = 0.58 * time;
      projection.position.y = contacts.desk / 1000 + 0.376 + 0.014 * Math.sin(time * 1.72);
      m.glow.opacity = 0.53 + 0.28 * dusk.value;
    },
  };
}
