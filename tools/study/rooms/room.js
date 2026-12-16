import { joinery, luminous } from './details.js';
import { T, group, materials, pi } from './craft.js';
import { batch } from '../model.js';
import { base, structure, furniture } from './structure.js';
import { loft } from './loft.js';
import { nordic } from './nordic.js';
import { forest } from './forest.js';
import { ink, inkWalls } from './ink.js';
import { garden } from './garden.js';
import { houseCat } from './pets.js';
import { detailPose, presets } from '../camera.ts';

export function atelierShell(scene, contacts, { room: key, bag, pet: petId }, camera, dusk, shade, sky) {
  const p = group(scene, 0, 0, 0),
    back = group(scene, 0, 0, -1.19),
    left = group(scene, -1.54, 0, 0.12),
    moving = group(scene, 0, 0, 0);
  left.rotation.y = pi / 2;
  const artwork = new T.Texture(sky[2] ?? sky[0]);
  artwork.colorSpace = T.SRGBColorSpace;
  artwork.anisotropy = 6;
  artwork.needsUpdate = true;
  const ctx = {
    artwork,
    dusk,
    key,
    sky,
    m: materials(key, scene.environment, sky.slice(3)),
    p,
    back,
    left,
    moving,
    shade,
    city: key === 'loft',
    forest: key === 'forest',
    garden: key === 'garden',
    nordic: key === 'nordic',
  };
  base(ctx);
  if (key === 'ink') inkWalls(ctx);
  else structure(ctx, dusk);
  furniture(ctx, scene, contacts, bag);
  joinery(ctx);
  const info = { loft, nordic, forest, garden, ink }[key](ctx);
  for (const root of [back, left, p]) batch(root);
  const bulbs = key === 'ink' ? () => {} : luminous(ctx, info, dusk);
  const [point, w, h, yaw] = ctx.vista;
  const pet = __HAS_CAT__ && petId === 'cat' ? houseCat(scene, camera) : null;
  return {
    back,
    left,
    pet,
    light: info.light,
    accent: info.accent,
    marks: [
      ['lamp', info.light, 0.119, 0.113],
      ...(info.wallMarks ?? [
        ['feature', info.target, info.width * 0.425, info.field * 0.437],
        ['vista', point, w * (ctx.nordic ? 0.43 : 0.231), h * 0.428],
      ]),
    ],
    views: {
      room: {
        ...presets.room,
        y: 2.405,
        field: 9.064,
        tilt: 0.227,
        yaw: 0.428,
      },
      feature: {
        ...detailPose(info.target, info.field, info.width, info.yaw, info.tilt),
        port: key === 'ink' ? 1 : 0,
      },
      vista: { ...detailPose(point, h * 1.03, w * 1.06, yaw), port: 1 },
    },
    update(t) {
      info.update?.(t);
      pet?.update(t);
      bulbs(t);
    },
    dispose() {
      info.dispose?.();
      ctx.moon.dispose();
    },
  };
}
