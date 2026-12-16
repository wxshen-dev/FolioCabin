import * as T from 'three';
import { contactLight } from './rooms/occlusion.js';
import { atelierShell } from './rooms/room.js';
import { puppy } from './rooms/pets.js';
import { detailPose } from './camera.ts';
import { orbitalShell } from './orbital/room.js';
import { pi, group, put, plane, batch, shadowPainter } from './model.js';
import { paper, hills, songbird, random } from './paint.js';
import { studio } from './library/sketch.js';
import { sleep } from './library/sleep.ts';
import { moonlitWindow } from './library/twilight.js';
import { batch as combine } from './library/forms.js';
import { B, G, plate, mat } from './library/atelier.js';

function frame(parent, id, x, y, w, h, texture) {
  const f = G(parent, id, x, y, 0.05);
  B(f, '#5e3727', 0, 0, 0, w, h, 0.094, 0.025);
  B(f, '#ede3cc', 0, 0, 0.058, w - 0.106, h - 0.106, 0.027, 0.006);
  plate(f, mat('#fff', { map: texture }), 0, 0, 0.075, w - 0.24, h - 0.25);
  for (const s of [-1, 1]) {
    B(f, '#83593b', s * (w / 2 - 0.041), 0, 0.06, 0.072, h, 0.066, 0.012);
    B(f, '#825538', 0, s * (h / 2 - 0.041), 0.06, w - 0.04, 0.072, 0.064, 0.012);
  }
}
function studyShell(scene, { paintings: art, bag, pet: petId }, camera, dusk) {
  const shell = studio(scene, bag, petId === 'cat');
  // Map the rug surface in the original room to the shared rig's floor.
  const scale = 0.38;
  shell.root.scale.setScalar(scale);
  shell.root.position.set(0, -0.09 * scale, 0.12);
  shell.root.visible = true;
  if (art.includes('hills')) frame(shell.back, 'Hills', -2.59, 3.65, 1.71, 2.258, hills());
  if (art.includes('bird')) frame(shell.back, 'Bird', -0.28, 3.868, 1.486, 1.985, songbird());
  const panes = [];
  shell.root.traverse((o) => {
    if (o.userData.weather) panes.push(o);
  });
  // Use one interpolant for the window print, foliage and lighting.
  const moon = moonlitWindow();

  for (const { material } of panes) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.moon = { value: moon };
      shader.uniforms.dusk = dusk;
      shader.fragmentShader =
        'uniform sampler2D moon;uniform float dusk;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          'diffuseColor *= mix(texture2D(map,vMapUv),texture2D(moon,vMapUv),dusk);',
        );
    };
  }

  combine(shell.root);
  const pet =
    __HAS_CAT__ && petId === 'cat'
      ? { target: [-1.15, 0.165, 0.951], nap: sleep(scene, shell.root, camera) }
      : null;
  return {
    ...shell,
    pet,
    marks: [
      ['lamp', [-0.513, 0.989, 0.403], 0.22, 0.21],
      ['hills', [-0.984, 1.353, -1.12], 0.65, 0.858],
      ['bird', [-0.106, 1.436, -1.12], 0.565, 0.754],
    ],
    weather(time) {
      for (const p of panes) p.userData.weather(time, dusk.value);
    },
    dispose() {
      moon.dispose();
    },
  };
}

export function createRoom(scene, contacts, config, camera, sky) {
  const room = group(scene, 0, 0, 0),
    shade = shadowPainter(),
    dusk = { value: 0 };
  const orbital = config.room === 'orbital';
  const custom = !orbital && config.room !== 'study';
  const start = scene.children.length;
  const shell = custom
    ? atelierShell(scene, contacts, config, camera, dusk, shade, sky)
    : orbital
      ? orbitalShell(scene, contacts, config, dusk, shade, sky)
      : studyShell(scene, config, camera, dusk);
  const field = contactLight(scene.children.slice(start));
  const blueHour = new T.Color();
  const baseShadow = paper(768, 640, (c) => {
    for (const [spread, opacity] of [
      [44, 0.139],
      [16, 0.13],
      [5, 0.16],
    ]) {
      c.filter = 'blur(' + spread + 'px)';
      c.fillStyle = 'rgba(48,31,19,' + opacity + ')';
      c.fillRect(126, 116, 516, 409);
    }
  });
  plane(
    room,
    0.024,
    -0.168,
    0.163,
    4.66,
    4.23,
    new T.MeshBasicMaterial({ map: baseShadow, transparent: true, depthWrite: false }),
  ).rotation.x = -pi / 2;
  // Move the fixed desktop still life inward without changing the interchangeable rig.
  const props = scene.getObjectByName('DeskObjects');
  if (props && !orbital && !custom) {
    props.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setX(i, x < 0 ? x + 0.094 : x > 0.49 ? x - 0.049 : x - 0.019);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingSphere();
      o.geometry.computeBoundingBox();
    });
  }
  const top = contacts.desk * 0.001 + 0.0006;
  for (const [x, z, w, d] of orbital || custom
    ? [[0, 0.356, 0.847, 0.482]]
    : [
        [0, 0.356, 0.847, 0.482],
        [-0.543, 0.531, 0.19, 0.194],
        [-0.393, 0.552, 0.139, 0.142],
        [-0.691, 0.33, 0.288, 0.26],
        [0.371, 0.639, 0.162, 0.136],
        [0.655, 0.54, 0.481, 0.315],
      ]) {
    shade(room, x, top, z, w, d, 0.38);
  }
  shade(room, 0, 0.0002, 0.33, 2.98, 1.64, 0.26);
  shade(room, 0, 0.0004, -0.04, 0.9, 0.75, 0.22);
  for (const s of [-1, 1]) shade(room, 0.11 * s, 0.0007, 0.04, 0.31, 0.37, 0.45);
  if (!orbital && !custom)
    for (const [x, z] of contacts.pads) shade(room, x * 0.001, 0.0008, z * 0.001, 0.195, 0.188, 0.614);
  batch(room);
  const hemi = put(scene, new T.HemisphereLight(0xfff8ef, 0xffe1bf, 1.62), 0, 4, 0);
  const key = put(scene, new T.DirectionalLight(0xfff0d7, 2.19), -2.32, 4.8, 3.65);
  key.castShadow = true;
  key.shadow.intensity = 0.669;
  key.shadow.radius = 4.3;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, bottom: -2, top: 3, near: 0.3, far: 11 });
  key.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  key.shadow.normalBias = 0.003;
  key.shadow.bias = -0.00026;
  const fill = put(scene, new T.DirectionalLight(0xe6f3ff, 0.76), 4, 2.4, 3);
  const rim = put(scene, new T.DirectionalLight(0xffdfaa, 1.15), 1, 3, -3);
  const lamp = put(scene, new T.PointLight(0xffae57, 0, 2.35, 1.55), -0.472, 0.94, 0.403);
  const bounce = put(scene, new T.PointLight(0xffc087, 0, 2.4, 1.4), 0.815, 1.194, 0.13);
  const face = put(scene, new T.PointLight(0xffebcc, 0, 1.05, 1.2), 0.042, 1.227, 0.545);
  const windowLight = put(scene, new T.PointLight(0xa2cfff, 0, 1.98, 1.68), -1.219, 1.618, 0.259);
  const wash = [1.345, 0.971].map((y, i) => {
    const s = put(scene, new T.SpotLight(0xffbf7e, 0, 0.79, 1.18, 0.88, 1.28), 0.855, y, -0.905);
    put(scene, s.target, 0.854, y - 0.361, -1.137);
    return s;
  });
  const aura = paper(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#ffcc87');
    g.addColorStop(0.2, '#f8a0388a');
    g.addColorStop(0.53, '#ff8e411a');
    g.addColorStop(1, '#ff722000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = put(
    scene,
    new T.Sprite(new T.SpriteMaterial({ map: aura, blending: T.AdditiveBlending, depthWrite: false })),
    -0.511,
    1.017,
    0.456,
  );
  glow.scale.setScalar(0.374);
  if (orbital) {
    glow.visible = false;
    lamp.color.set('#7be6ff');
    lamp.position.set(-0.805, 0.87, 0.53);
    bounce.position.set(0.56, 1.27, -0.53);
    wash.forEach((o, i) => {
      o.position.set(0.586, 1.845 - i * 0.55, -0.64);
      o.target.position.set(0.586, 1.404 - i * 0.54, -0.78);
    });
  }
  if (custom) {
    key.position.set(
      ...{
        loft: [-5.75, 2.36, 1.5],
        forest: [-4.58, 3.99, 1.84],
        nordic: [1.55, 3.43, -4.25],
        ink: [1.614, 3.32, -4.63],
        garden: [-5.69, 3.18, 1.93],
      }[config.room],
    );
    glow.visible = false;
    lamp.position.set(...shell.light);
    bounce.position.set(...shell.accent);
    wash.forEach((o, i) => {
      const x = config.room === 'nordic' ? -1.03 : config.room === 'garden' ? 0.85 : 0.06 + i * 0.83;
      o.position.set(x, 1.84, -0.719);
      o.target.position.set(x, 1.21, -1.13);
      o.distance = 1.39;
    });
    if (config.room === 'nordic') windowLight.position.set(0.728, 1.505, -0.918);
    if (config.room === 'ink') {
      windowLight.position.set(0.55, 1.306, -0.788);
      windowLight.color.set('#ffdfa9');
      wash[0].position.set(-0.94, 1.944, -0.06);
      wash[0].target.position.set(-1.47, 0.912, 0.09);
      wash[1].position.set(0.412, 1.716, -0.546);
      wash[1].target.position.set(0.82, 0.313, -0.922);
      lamp.color.set('#ffab52');
      bounce.color.set('#ffb165');
    }
    if (config.room === 'forest') {
      bounce.color.set('#ff782a');
      wash[0].position.set(-0.24, 1.54, -0.84);
      wash[0].target.position.set(-0.24, 1.343, -1.169);
      wash[1].position.set(1.048, 0.431, -0.462);
      wash[1].target.position.set(1.18, 0, -0.16);
      wash[1].color.set('#ff8338');
    }
    if (config.room === 'loft') {
      wash[0].position.set(-0.807, 1.548, -0.943);
      wash[0].target.position.set(-0.798, 1.032, -1.113);
      wash[0].angle = 0.881;
      wash[0].penumbra = 0.731;
      wash[1].position.set(-0.644, 0.901, 0.286);
      wash[1].target.position.set(-0.546, 0.597, 0.498);
    }
  }
  if (__HAS_CAT__ && ['retriever', 'shiba'].includes(config.pet)) {
    shell.pet = puppy(scene, config.pet, shade);
    shell.views = {
      ...shell.views,
      cat: { ...detailPose([-1.049, 0.172, 1.065], 0.576, 0.941, 0.29, 0.261), fov: 24, portrait: 0, cat: 1 },
    };
  }
  // The light passes through the centre of the shade.
  const bulb = scene.getObjectByName('DeskObjects_3b352e');
  const opal = scene.getObjectByName('DeskObjects_403627');
  const mug = scene.getObjectByName('Mug_cf6041');
  if (mug) {
    mug.material.color.set('#cebba7');
    mug.material.roughness = 0.39;
    mug.material.map = paper(256, 256, (c) => {
      c.fillStyle = '#fffaf3';
      c.fillRect(0, 0, 256, 256);
      const r = random();
      for (let i = 0; i < 950; i++) {
        c.fillStyle = '#69412e87';
        c.fillRect(256 * r(), 256 * r(), 1, 1);
      }
    });
    if (!mug.geometry.attributes.uv) {
      const { position } = mug.geometry.attributes,
        uv = [];
      for (let i = 0; i < position.count; i++)
        uv.push(
          0.5 + Math.atan2(position.getZ(i), position.getX(i)) / (2 * pi),
          0.5 + position.getY(i) / 0.12,
        );
      mug.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    }
  }
  // Map the crema to the moving liquid, so the surface stays level through a sip.
  const coffee = scene.getObjectByName('Tea_8f4823');
  if (coffee) {
    const pos = coffee.geometry.attributes.position;
    coffee.geometry.computeBoundingSphere();
    const diameter = 2 * coffee.geometry.boundingSphere.radius;
    const uv = [];
    for (let i = 0; i < pos.count; i++) uv.push(0.5 + pos.getX(i) / diameter, 0.5 + pos.getZ(i) / diameter);
    coffee.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    coffee.material = new T.MeshStandardMaterial({
      roughness: 0.31,
      map: paper(
        256,
        256,
        (c) => {
          const g = c.createRadialGradient(103, 117, 0, 128, 128, 128);
          for (const [p, color] of [
            [0, '#58280f'],
            [0.76, '#713418'],
            [0.91, '#965025'],
            [0.97, '#d59454'],
            [1, '#6b3117'],
          ])
            g.addColorStop(p, color);
          c.fillStyle = g;
          c.fillRect(0, 0, 256, 256);
          const r = random();
          for (let i = 0; i < 145; i++) {
            const a = 2 * pi * r();
            const d = 122 - (7 + 7 * Math.sin(3 * a)) * r();
            c.fillStyle = i % 3 ? '#ffdf9899' : '#66260780';
            c.beginPath();
            c.arc(128 + d * Math.cos(a), 128 + d * Math.sin(a), r() * 2.6, 0, pi * 2);
            c.fill();
          }
        },
        5,
      ),
    });
  }
  const cup = scene.getObjectByName('Mug');
  const cupShadow = cup && shade(scene, cup.position.x, top, cup.position.z, 0.152, 0.152, 0.39);
  const steamTexture = paper(96, 192, (c) => {
    c.filter = 'blur(6px)';
    c.strokeStyle = 'white';
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(47, 178);
    c.bezierCurveTo(4, 116, 95, 105, 45, 30);
    c.stroke();
  });
  const wisps = Array.from({ length: 3 }, () =>
    put(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          map: steamTexture,
          opacity: 0,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      0,
      0,
      0,
    ),
  );

  return {
    pet: shell.pet,
    views: shell.views,
    marks: shell.marks,
    walls(inside) {
      shell.back.visible = shell.left.visible = !inside;
    },
    tick(time) {
      shell.weather?.(time);
      shell.update?.(time);
      if (config.room === 'forest')
        bounce.intensity =
          (0.236 + 0.242 * dusk.value) * (1 + 0.091 * Math.sin(time * 7) + 0.063 * Math.sin(time * 13.5));
      if (!cup) return;
      const resting = 1 - T.MathUtils.smoothstep(cup.position.y, contacts.cupHome[1] * 0.001, 0.698);
      cupShadow.material.opacity = resting * 0.39;
      wisps.forEach((w, i) => {
        const t = (i / 3 + time * 0.48) % 1;
        w.position.copy(cup.position);
        w.position.x += Math.sin(5 * t + i * 18) * 0.019;
        w.position.y += 0.075 + t * 0.142;
        w.scale.set(0.056 + 0.036 * t, 0.08 + t * 0.085, 1);
        w.material.opacity = 0.102 * Math.sin(pi * t) * resting;
      });
    },
    setNight(t) {
      const mix = (day, night) => T.MathUtils.lerp(day, night, t);
      dusk.value = t;
      scene.environmentIntensity = mix(0.199, 0.06);
      wash[0].intensity = 0.199 * t;
      wash[1].intensity = 0.428 * t;
      windowLight.intensity = mix(0.016, 0.385);
      glow.material.opacity = mix(0.275, 0.64);
      if (bulb) bulb.material.emissiveIntensity = mix(3, 5);
      if (opal) opal.material.emissiveIntensity = mix(1.9, 3.4);
      hemi.color.set(0xfffbf6).lerp(blueHour.set(0x84a2ed), t);
      hemi.groundColor.set(0xf0dace).lerp(blueHour.set(0x655a80), t);
      hemi.intensity = mix(1.09, 0.68);
      key.color.set(0xffefe2).lerp(blueHour.set(0x7fa8ff), t);
      key.intensity = mix(2.04, 0.56);
      rim.color.set(0xffeed7).lerp(blueHour.set(0x7489eb), t);
      fill.intensity = mix(0.64, 0.24);
      lamp.intensity = orbital ? mix(0.026, 0.116) : mix(0.125, 0.66);
      bounce.intensity = orbital ? mix(0.035, 0.17) : 0.08 * t;
      face.intensity = (orbital ? 0.35 : 0.237) * t;
      if (custom) {
        const loft = config.room === 'loft',
          nordic = config.room === 'nordic',
          garden = config.room === 'garden';
        const warm = loft || config.room === 'forest';
        // Let the key travel through the actual mullions. Keep the secondary
        // lamps independent of this shadow map when switching to night.
        lamp.intensity = mix(warm ? 0.219 : 0.082, nordic ? 0.345 : 0.588);
        bounce.intensity = mix(nordic ? 0.082 : loft ? 0.328 : 0.236, 0.478);
        key.shadow.intensity = 0.946;
        key.shadow.radius = loft ? 3.6 : 4.7;
        hemi.intensity = mix(warm ? 0.885 : 1.013, 0.849);
        key.intensity = mix(garden ? 3.66 : nordic ? 2.84 : loft ? 2.22 : 2.68, 0.678);
        fill.intensity = mix(nordic ? 0.954 : 0.752, 0.382);
        rim.intensity = mix(nordic ? 0.66 : 0.907, 0.83);
        key.color.set(loft ? 0xffb277 : nordic ? 0xffeed5 : 0xffd69d).lerp(blueHour.set(0x91b6ff), t);
        fill.color.set(warm ? 0xffedda : 0xfff7f1).lerp(blueHour.set(0xadb8e6), t);
        windowLight.intensity = mix(nordic ? 0.33 : 0.165, 0.446);
        if (nordic) lamp.color.set('#c5e4ff');
        wash[0].intensity = mix(nordic ? 0.072 : loft ? 0.132 : 0.25, 0.472);
        wash[1].intensity = mix(garden ? 0.124 : 0.094, 0.268);
        face.intensity = mix(0.053, 0.43);
        if (config.room === 'ink') {
          key.intensity = mix(3.28, 0.57);
          windowLight.intensity = mix(0.371, 0.253);
          windowLight.color.set('#ffc980').lerp(blueHour.set('#96befe'), t);
          lamp.intensity = mix(0.205, 0.679);
          bounce.intensity = mix(0.191, 0.648);
          fill.intensity = mix(1.027, 0.586);
          face.intensity = mix(0.255, 0.784);
          hemi.intensity = mix(1.147, 0.989);
          wash[0].intensity = mix(0.173, 0.42);
        }
      }
      if (orbital) {
        wash[0].intensity = mix(0.266, 0.328);
        wash[1].intensity = mix(0.24, 0.287);
        hemi.intensity = mix(1.24, 0.79);
        windowLight.intensity = mix(0.14, 0.41);
        fill.color.set('#eae2ff');
        rim.color.set('#cccbff');
        key.intensity = mix(1.86, 0.62);
        key.shadow.intensity = 0.67;
      }
    },
    dispose() {
      field.dispose();
      shell.dispose();
      key.shadow.dispose();
    },
  };
}
