import { applyTheme } from '../theme/theme.mjs';
import * as T from 'three';
import { studioMotion, glide } from '../ui/motion.ts';
import { relaxKnitShadow } from '../closet/cloth-light.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { wardrobeChoice, assetIds, highHead } from '../closet/catalog.mjs';
import { assemble, read } from '../closet/assemble.mjs';
import { optics } from './optics.js';
import { portraitContact } from './portrait-contact.js';
import { studioLight, isStudioPortrait } from './portrait.js';
import { createRoom } from './room.js';
import { binary, base64, modelLoader } from '../transport/load.js';
import { decodeSky } from './orbital/earth.js';
import { computer } from './stickers.js';
import { actor } from './actor.js';
import { fitLaptopCup } from './desk-motion.js';
import { roomPresets, interpolate, applyCamera, turnCamera, zoomCamera } from './camera.ts';
import { shortcuts, interactions } from './interactions.js';
import { setupRooms, applySelection } from './rooms/switcher.js';
const viewerURL = document.currentScript.src;

function loading(percent, status) {
  document.dispatchEvent(new CustomEvent('folio:loading', { detail: { percent, status } }));
}

const $ = (q) => document.querySelector(q);
const index = JSON.parse($('#manifest').textContent);
const canvas = $('canvas'),
  nav = $('#decals'),
  body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const events = new AbortController(),
  { signal } = events;
function on(el, event, fn) {
  el.addEventListener(event, fn, { signal });
}
function pressed(button, value) {
  button.setAttribute('aria-pressed', String(value));
  if (button.dataset.on) {
    const was = button.title;
    button.title = value ? button.dataset.on : button.dataset.off;
    button.setAttribute('aria-label', button.title);
    if (was !== button.title)
      glide(button.querySelector(value ? 'svg:last-child' : 'svg:first-child'), 0, 250, 6);
  }
}
const key = 'folio:' + $('#studioMode').href;
function saved() {
  try {
    return JSON.parse(sessionStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
// A switch only selects a shell. The same manifest supplies the GLB, URLs and text.
const configuredRoom = index.studio.room;
const selection = applySelection(index.studio, new URL(location.href), saved(), __ITEMS__);
body.dataset.room = index.studio.room;
if (index.studio.bag) body.dataset.bag = index.studio.bag;
applyTheme(document.documentElement, index.studio.room);
setupRooms(index.studio, viewerURL, on, __ITEMS__, selection);
const presets = { ...roomPresets(index.studio.room, index.navigation.length) };
const buttons = [...document.querySelectorAll('[data-view]')];
async function loadAsset(name, key) {
  const script = document.createElement('script');
  script.src = new URL(name, viewerURL).href;
  try {
    await new Promise((ok, fail) => {
      script.onload = ok;
      script.onerror = fail;
      document.head.append(script);
    });
    return window[key];
  } finally {
    delete window[key];
    script.remove();
  }
}
async function loadViews() {
  const room = index.studio.room,
    paths = __VIEWS__[room];
  if (!paths) return null;
  const urls =
    location.protocol === 'file:'
      ? await loadAsset('offline/' + room + '.js', 'folioView')
      : paths.map((path) => new URL(path, viewerURL).href);
  return decodeSky(urls);
}
async function compressedModel() {
  let progress = 18;
  const transfer = (fraction) => {
    const percent = 18 + Math.floor(37 * fraction);
    if (percent > progress) {
      progress = percent;
      loading(progress);
    }
  };
  if (!__ITEMS__) {
    const load = modelLoader(async () =>
      location.protocol === 'file:'
        ? base64(await loadAsset('offline/model.js', 'folioModel'))
        : binary(new URL('model.bin', viewerURL), signal, transfer),
    );
    return (await load('model')).buffer;
  }
  const choice = wardrobeChoice(index.studio),
    ids = assetIds(choice, true),
    files = {};
  const parts = new Map();
  const update = (id, fraction) => {
    parts.set(id, fraction);
    let done = 0;
    for (const part of parts.values()) done += part;
    transfer(done / (ids.length + Number(!!__SHARED_ID__)));
  };
  const load = modelLoader(
    (id) => binary(new URL(__ITEMS__ + id + '.bin', viewerURL), signal, (fraction) => update(id, fraction)),
    __SHARED_ID__,
  );
  await Promise.all(
    ids.map(async (id) => {
      files[id] = read(await load(id));
      update(id, 1);
    }),
  );
  loading(56, 'Putting the pieces together…');
  return assemble(files, choice, true).buffer;
}
// Only short contact shadows follow the bind mesh. The room's key light
// supplies the longer shadows, which move as the head turns.
function shadePortrait(mesh, braid, tea, studio) {
  const neck = mesh.name === 'Body_skin';
  const geometry = mesh.geometry;
  const { color, position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (!neck && position.getZ(i) < 0.04) continue;
    const side = Math.min(1, Math.abs(position.getX(i)) / 0.086);
    const x = position.getX(i);
    // The swept forelock casts a short shadow over the left brow.
    const edge = braid
      ? 1.304 - 0.085 * side * side
      : 1.331 -
        0.046 * Math.exp(-(((x + 0.075) / 0.043) ** 2)) -
        0.065 * T.MathUtils.smoothstep(Math.abs(x), 0.077, 0.131);
    const occ = neck
      ? T.MathUtils.smoothstep(position.getY(i), braid ? 1.016 : 1.008, braid ? 1.077 : 1.069)
      : T.MathUtils.smoothstep(position.getY(i), edge - 0.052, edge);
    // Restore soft light under the projecting nose on the tea portrait.
    // Only use the bind-space skin, leaving nostrils and lip lines intact.
    if (tea && !neck && position.getZ(i) > 0.118 && color.getX(i) > 0.32) {
      const tip = Math.exp(-((x / 0.017) ** 2) - ((position.getY(i) - 1.135) / 0.011) ** 2);
      color.setXYZ(i, color.getX(i) + 0.08 * tip, color.getY(i) + 0.105 * tip, color.getZ(i) + 0.065 * tip);
    }
    const shade = 1 - (studio ? (neck ? 0.68 : 0.26) : 0.47) * occ;
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade ** 1.12, color.getZ(i) * shade ** 1.2);
  }
}
// Keep the bright paper room, but let the key light model the face.
// RoomEnvironment and the hemisphere both add unshadowed diffuse light.
// Reduce only that fill on the sitter, retaining reflections in the eyes.
function portraitLight(material, tea, person) {
  const skin = material.name === 'skin';
  const satin = material.name === 'black_tea';
  const hair = material.name === 'chestnut' || satin;
  const eye = material.name === 'eye';
  if (skin) material.color.multiply(new T.Color(1.105, 0.86, 0.77));
  if (tea && skin) {
    material.color.multiply(new T.Color(1.026, 1.115, 1.18));
    material.roughness = 0.61;
  }
  if (tea && eye) material.roughness = 0.23;
  if (hair) {
    material.color.multiply(new T.Color(1.09, 0.986, 0.95));
    if (satin || !material.anisotropy) material.roughness = satin ? 0.39 : 0.43;
  }
  // Wrap the diffuse fill under the nose and chin. The iris needs some of
  // the light lost to filmic black compression, without lifting the whites.
  const response = skin
    ? `
    float facing = max(dot(normal, normalize(vViewPosition)), 0.0);
    reflectedLight.indirectDiffuse *= 0.65 + 0.16 * facing;
    float wrap = 1.0 - smoothstep(0.0, 0.55, facing);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.087,.043,.028) * (facing + 1.5 * wrap);
    reflectedLight.indirectDiffuse += vec3(.059, .026, .014) * wrap;
  `
    : eye
      ? `
    float iris = 1.0 - smoothstep(.035,.32,diffuseColor.g);
    reflectedLight.indirectDiffuse *= .84 + .72 * iris;
    reflectedLight.indirectDiffuse += vec3(.017, .009, .006) * iris;
  `
      : `reflectedLight.indirectDiffuse *= ${hair ? 0.63 : 0.8};`;
  // A wide sheen follows the curved surface in view space. Both accents
  // are modulated by light received in the room, including after dusk.
  const fiber = hair && material.anisotropy > 0.35;
  const finish =
    satin || fiber
      ? `
    vec3 viewDir = normalize(vViewPosition);
    float velvet = pow(1.0 - clamp(dot(normal,viewDir),0.,1.),3.);
    float band = exp(-pow(abs(dot(normal,normalize(viewDir+vec3(-.1,.38,.0)))-.993)*12.,2.));
    vec3 ambient = min(vec3(.18),reflectedLight.indirectDiffuse*2.3+reflectedLight.directDiffuse);
    reflectedLight.indirectSpecular += (ambient+vec3(.007,.006,.008))*(vec3(1.,.86,.88)*band*${satin ? '.94' : '.58'} + vec3(1.18,.61,.94)*velvet*${satin ? '2.7' : '1.65'});
  `
      : tea && skin
        ? `
    float peach = pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),2.);
    reflectedLight.indirectDiffuse+=vec3(.036,.022,.024)+vec3(.108,.06,.055)*peach;
  `
        : '';
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `#include <aomap_fragment>
        ${response}\n${finish}`,
    );
  };
  material.customProgramCacheKey = () => 'portrait-' + material.name + (person || '') + fiber;
}
function release(scene) {
  const textures = new Set(),
    mats = new Set();
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    if (o.isMesh) o.geometry.dispose();
    o.skeleton?.dispose();
    mats.add(o.material);
  });
  for (const m of mats) {
    for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
    m.dispose();
  }
  for (const t of textures) {
    t.source.data?.close?.();
    t.dispose();
  }
}
let cleanup = () => {};
function fallback(error) {
  console.warn('Study unavailable', error);
  body.classList.add('fallback');
  $('#hero').classList.remove('desk', 'inspecting');
  delete canvas.dataset.ready;
  delete body.dataset.ready;
  nav.classList.remove('active');
  $('#error').hidden = false;
  loading(-1);
  cleanup();
}
async function mount() {
  loading(18, 'Setting up the room…');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context || !window.DecompressionStream) throw Error('WebGL 2 or gzip unavailable');
  // Start fetching before constructing shaders and the environment map.
  const assets = Promise.all([compressedModel(), loadViews()]);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.899;
  const lens = optics(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const studioLights = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studioLights, 0.028);
  scene.environment = environment.texture;
  studioLights.dispose();
  pmrem.dispose();
  let frame = 0,
    closed = false,
    player,
    room,
    cameraDirty = true;
  cleanup = () => {
    if (closed) return;
    closed = true;
    events.abort();
    cancelAnimationFrame(frame);
    player?.dispose();
    room?.dispose();
    release(scene);
    lens.dispose();
    environment.dispose();
    renderer.dispose();
  };
  on(canvas, 'webglcontextlost', () => fallback('3D context lost'));
  const [bytes, sky] = await assets;
  if (closed) return;
  loading(62, 'Arranging the desk…');
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  if (closed) {
    release(gltf.scene);
    return;
  }
  loading(76, 'Bringing the room to life…');
  // Give the opening and its 2D link a paint opportunity before room construction.
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  if (closed) {
    release(gltf.scene);
    return;
  }
  const tea = !!gltf.scene.getObjectByName('Hair_tea');
  const { person } = gltf.scene.userData;
  const studio = isStudioPortrait(person);
  if (studio) portraitContact(gltf.scene);
  const daylight = new T.Uniform(1);
  const portrait = new Set();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    relaxKnitShadow(o, index.studio.top);
    o.castShadow = true;
    o.receiveShadow = true;
    if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      if (o.name === 'Head_skin' || o.name === 'Body_skin')
        shadePortrait(o, highHead(index.studio.character), tea, studio);
      if (/^(Hair|Head|Body|Hand|Ear)_/.test(o.name)) portrait.add(o.material);
    }
  });
  const fittedEyes = !!gltf.scene.getObjectByName('Head_lids')?.morphTargetDictionary?.LidClosed;
  const fringe = !!gltf.scene.getObjectByName('Hair_fringe');
  if (index.studio.room === 'ink' && new URL(location.href).searchParams.get('view') === 'outfit') {
    // See both wrists and the keyboard over the near edge of the display.
    presets.person = {
      ...presets.person,
      x: -0.098,
      y: 2.65,
      z: 0.046,
      field: 2.34,
      width: 2.32,
      fov: 29,
      yaw: -0.285,
      tilt: 0.48,
    };
  } else if (fittedEyes || fringe) {
    // Use a long lens for the studio portraits and fringe. Keep a small
    // downward angle to clear the lid of the laptop when typing.
    presets.person = {
      ...presets.person,
      field: tea ? 2.18 : 2.34,
      width: 2.13,
      y: tea ? 2.83 : studio ? 2.89 : 2.87,
      fov: studio || fringe ? 6.5 : presets.person.fov,
      yaw: studio || fringe ? 0.012 : 0.136,
      tilt: studio || fringe ? 0.107 : 0.092,
      z: 0.32,
    };
  }
  portrait.forEach((m) =>
    studio || (fringe && (m.name === 'black_tea' || m.name === 'silver_bob'))
      ? studioLight(m, daylight, renderer.toneMappingExposure)
      : portraitLight(m, tea, person),
  );
  fitLaptopCup(gltf);
  scene.add(gltf.scene);
  const { contacts } = gltf.scene.userData;
  room = createRoom(scene, contacts, index.studio, camera, sky);
  if (room.views) Object.assign(presets, room.views);
  const screen = computer(scene, contacts, index.navigation, index.studio);
  player = actor(gltf, camera, screen.focus);
  body.dataset.action = player.action;
  room.tick(0);

  loading(91, saved().night ? 'Lighting the studio…' : 'Letting the daylight in…');
  // Queue room and portrait shaders together so a cold GPU can compile them
  // in parallel while the visitor can still switch to the reading view.
  if (renderer.extensions.has('KHR_parallel_shader_compile')) {
    if (lens.warm) await lens.warm(scene, camera);
    else await renderer.compileAsync(scene, camera);
    if (closed) return;
  }

  const options = saved(),
    hero = $('#hero'),
    hint = $('#hint span');
  let night = !!options.night,
    paused = reduced.matches || !!options.paused;
  let width,
    height,
    elapsed = 0,
    last = 0,
    view,
    transition,
    pose,
    target;
  let orbit = false,
    keyboard = false,
    editorTime = -1,
    catStart = -Infinity;
  const observer = new ResizeObserver(resize);
  observer.observe($('#stage'));
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  const clear = shortcuts(screen, schedule, on);
  function schedule() {
    if (!frame && !document.hidden && !closed && !hero.hidden)
      frame = requestAnimationFrame((t) => {
        try {
          draw(t);
        } catch (error) {
          fallback(error);
        }
      });
  }
  let dusk = Number(night),
    lighting = null;
  function lights(level) {
    dusk = level;
    daylight.value = 1 - level;
    room.setNight(level);
    screen.night(level);
    room.tick(elapsed);
  }
  function settings() {
    if (reduced.matches || !pose) {
      lighting = null;
      lights(Number(night));
    } else if (dusk !== Number(night)) lighting = { from: dusk, start: performance.now() };
    body.classList.toggle('night', night);
    body.dataset.night = String(night);
    pressed($('#light'), night);
    pressed($('#motion'), paused);
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ night, paused, room: index.studio.room, configuredRoom, ...selection }),
      );
    } catch {}
    renderer.shadowMap.needsUpdate = true;
    schedule();
  }
  function resize() {
    if (hero.hidden) return;
    width = Math.max(canvas.clientWidth, 1);
    height = Math.max(canvas.clientHeight, 1);
    const ratio = Math.min(Math.max(devicePixelRatio, 1.45), 2, Math.sqrt(2097152 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    cameraDirty = true;
    schedule();
  }
  function orbiting(v) {
    orbit = v;
    pressed($('#orbit'), v);
    $('#tip').hidden = true;
    schedule();
  }
  function choose(next, animate) {
    if (
      !Object.hasOwn(presets, next) ||
      (!['room', 'screen', 'computer'].includes(next) && !$('[data-view="' + next + '"]'))
    )
      next = 'room';
    transition = animate && pose && !reduced.matches ? { from: { ...pose }, start: performance.now() } : null;
    target = { ...presets[next] };
    cameraDirty = true;
    if (next === 'cat' && view !== 'cat') catStart = elapsed;
    view = next;
    body.dataset.view = next;
    delete body.dataset.settled;
    studioMotion(hero, view === 'computer', view !== 'room', !!transition);
    hero.classList.toggle('inspecting', view !== 'room');
    $('#extras').inert = view === 'room';
    hint.textContent =
      view === 'computer'
        ? matchMedia('(pointer:coarse)').matches
          ? hint.dataset.touch
          : hint.dataset.desk
        : hint.dataset.room;
    pressed($('#coffee'), view === 'screen');
    buttons.forEach((b) => {
      if (b.tagName === 'BUTTON') pressed(b, b.dataset.view === view);
    });
    orbiting(false);
    nav.classList.remove('active');
    clear();
    resize();
  }
  const route = () => location.hash.slice(1) || body.dataset.initial;
  function go(next, focus = false, direct = false) {
    if (next === 'person' && !paused && !reduced.matches) {
      helloPreview = false;
      player.greet();
      // A direct tap in the laptop close-up should not move the sticker targets.
      if (view === 'person' || (direct && view === 'computer')) return;
    }
    keyboard = focus;
    if (view !== next) {
      if (next === 'room' && history.state?.fromRoom) {
        history.back();
        return;
      }
      const dest = location.href.split('#')[0] + (next === body.dataset.initial ? '' : '#' + next);
      if (view === 'room') history.pushState({ fromRoom: true }, '', dest);
      else history.replaceState(history.state, '', dest);
    }
    choose(next, true);
  }
  function position(t) {
    if (transition) {
      const f = T.MathUtils.clamp((t - transition.start) / 860, 0, 1);
      pose = interpolate(transition.from, target, f);
      if (f === 1) transition = null;
    } else pose = { ...target };
    applyCamera(camera, pose, width / height);
    room.walls(view === 'screen' && camera.position.z < -1.23);
    if (view === 'computer' && !transition) {
      screen.place(camera, nav.children, width, height);
      nav.classList.add('active');
      if (keyboard) nav.firstElementChild.focus({ preventScroll: true });
    }
    if (!transition) keyboard = false;
  }
  let helloPreview = new URL(location.href).searchParams.get('hello') === '1';
  function draw(t) {
    frame = 0;
    if (!paused && !transition && !cameraDirty && !orbit && last && t - last < 30) {
      schedule();
      return;
    }
    const dt = last ? Math.min(0.072, (t - last) / 1000) : 0;
    last = t;
    if (!paused) {
      elapsed += dt;
      if (helloPreview && elapsed >= 1.42) {
        helloPreview = false;
        if (view === 'person' && !reduced.matches) player.greet();
      }
      player.tick(dt);
      if (body.dataset.action !== player.action) body.dataset.action = player.action;
      room.tick(elapsed);
      renderer.shadowMap.needsUpdate = true;
    }
    if (lighting) {
      const progress = T.MathUtils.smoothstep(t - lighting.start, 0, 470);
      lights(T.MathUtils.lerp(lighting.from, Number(night), progress));
      if (progress >= 1) lighting = null;
    }
    if (orbit) {
      target.yaw += dt * 0.36;
      cameraDirty = true;
    }
    if (transition || cameraDirty) {
      position(t);
      cameraDirty = false;
    }
    if ((view === 'screen' || camera.position.z < 0) && elapsed - editorTime > 1 / 15) {
      screen.draw(elapsed, player.typing);
      editorTime = elapsed;
    }
    if (room.pet) {
      room.pet.nap(
        elapsed,
        elapsed - catStart,
        height,
        !reduced.matches && pose.room + pose.cat > 0.76,
        pose.cat,
      );
    }
    const glowing = screen.shade(reduced.matches ? 1 : Math.max(0.016, dt));
    lens.render(scene, camera, dusk);
    if (!body.dataset.ready) {
      body.dataset.ready = canvas.dataset.ready = 'true';
      loading(100);
    }
    if (!transition && body.dataset.settled !== view) body.dataset.settled = view;
    if (transition || !paused || orbit || glowing || lighting) schedule();
  }
  function adjust() {
    transition = null;
    orbiting(false);
    cameraDirty = true;
  }
  function rotate(dx, dy) {
    if (target.portrait) return;
    turnCamera(target, view, dx, dy);
    adjust();
  }
  function zoom(amount) {
    zoomCamera(target, view, amount);
    adjust();
  }
  interactions({
    screen,
    room,
    camera,
    canvas,
    view: () => (transition ? null : view),
    go: (next, focus) => go(next, focus, true),
    rotate,
    zoom,
    on,
  });
  function leave() {
    go('room');
    canvas.focus({ preventScroll: true });
  }
  on(window, 'keydown', (e) => {
    if (!hero.hidden && e.key === 'Escape' && !$('#rooms').open) leave();
  });
  for (const b of buttons)
    on(b, 'click', (e) => {
      if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      go(b.dataset.view, e.detail === 0);
    });
  on($('#leave'), 'click', leave);
  on($('#orbit'), 'click', () => orbiting(!orbit));
  on($('#coffee'), 'click', () => go(view === 'screen' ? 'room' : 'screen'));
  on($('#out'), 'click', () => zoom(1.14));
  on($('#in'), 'click', () => zoom(1 / 1.14));
  on($('#reset'), 'click', () => choose(view, true));
  on($('#light'), 'click', () => {
    night = !night;
    settings();
  });
  on($('#motion'), 'click', () => {
    paused = !paused;
    settings();
  });
  on(reduced, 'change', () => {
    paused = reduced.matches;
    adjust();
    settings();
  });
  on(window, 'hashchange', () => {
    if (!hero.hidden && route() !== view) choose(route(), true);
  });
  on(document, 'folio:route', () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
    if (!hero.hidden) choose(route(), false);
    else delete body.dataset.settled;
  });
  on(window, 'pagehide', (e) => {
    if (!e.persisted) cleanup();
  });
  on(window, 'pageshow', schedule);
  on(document, 'visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
    schedule();
  });
  settings();
  choose(route(), false);
}
mount().catch(fallback);
