import * as T from 'three';
import { irisMapping } from './iris.js';
import { clipHair } from '../study/bob.js';
import { relaxKnitShadow } from './cloth-light.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { hangingBag } from '../study/bags.js';
import { durations } from '../motion/pose.mjs';
import { files, ensureItems } from './load.js';
import { assemble } from './assemble.mjs';
import {
  slots,
  looks,
  parseLook,
  outfits,
  code,
  getItem,
  hairstyles,
  bags,
  naturalHair,
  wardrobeChoice,
  assetIds,
} from './catalog.mjs';
const $ = (q) => document.querySelector(q),
  all = (q) => document.querySelectorAll(q),
  canvas = $('canvas');
const icons = {
  compare: 'M10 4H3v16h7z M14 4h7v16h-7z',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  prev: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  reset: 'M3 11a9 9 0 1 1 2 7 M3 4v7h7',
  rotate: 'M16 18c4-.7 6-2.1 6-5s-5-5-10-5S2 10 2 13s4 5 10 5m-3-3 3 3-3 3M12 3v8',
  play: 'M6 4v16l13-8z',
  pause: 'M7 4v16M17 4v16',
  shuffle: 'M3 6h3c5 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3',
  drag: 'M8 5a4 4 0 0 1 8 0v1M5 11l3 2V5m8 1v7l3-2a2 2 0 0 1 2 3l-5 7H8l-6-7a2 2 0 0 1 3-3Z',
};
const icon = (key) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[key] + '"/></svg>';
for (const b of all('[data-icon]')) b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon));
const pressed = (b, on) => b.setAttribute('aria-pressed', on);
const options = [slots[0], hairstyles, ...slots.slice(1), bags];
const image = (id) => 'thumbs/' + id + '.png';
const loader = new GLTFLoader();
const V = (...a) => new T.Vector3(...a);
const clamp = T.MathUtils.clamp;
const initial = parseLook(location.hash.slice(1));
let dirty = true,
  spin = false,
  compare = false,
  clip = 'Stand',
  elapsed = 0,
  playing = false,
  previous = 0;
let choice = initial ? looks.find((l) => code(l) === code(initial)) : outfits[1];
let hair = initial?.hair,
  bag = initial?.bag ?? 'satchel';
let peer = choice.person === '01' ? '03' : '01',
  tab = initial?.hair ? 'hair' : 'person',
  revision = 0;
const showBag = () => tab === 'bag';
const ready = () => document.body.dataset.loaded === 'true';
const hash = () =>
  code(choice) + (hair || bag !== 'satchel' ? '~' + (hair || '') + (bag !== 'satchel' ? '~' + bag : '') : '');
const chosen = () => wardrobeChoice({ ...choice, hair });
function webgl() {
  try {
    return new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    $('#status').textContent = 'Enable 3D previews in a browser with WebGL 2 and hardware acceleration.';
    throw error;
  }
}
const renderer = webgl();
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.04, 12);
const orbit = new OrbitControls(camera, canvas);
orbit.minPolarAngle = 0.08;
orbit.maxPolarAngle = 2.2;
orbit.maxZoom = 20;
orbit.minZoom = 0.2;
orbit.screenSpacePanning = true;
orbit.autoRotateSpeed = 1.6;
let width,
  height,
  actors = [];
function size(reset = false) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  if (width !== w || height !== h) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(w, h, false);
    width = w;
    height = h;
  }
  const standing = clip === 'Stand',
    aspect = w / (h * (compare ? 2 : 1));
  camera.left = -aspect;
  camera.right = aspect;
  const scale = showBag()
    ? 0.94
    : standing
      ? compare
        ? 1.75
        : 1.63
      : 1.83 + (compare && h < 360 ? 0.16 : 0);
  const span = showBag() ? 0.94 : standing ? (compare ? 0.83 : w < 450 ? 1.08 : 0.89) : 2.4;
  camera.zoom = Math.min(2 / scale, (2 * aspect) / span);
  if (reset) {
    orbit.target.set(0, showBag() ? 0.327 : standing ? 0.738 : 0.64, standing || showBag() ? 0 : 0.32);
    camera.position
      .copy(orbit.target)
      .add(showBag() ? V(-1.4, 0.6, 4) : standing ? V(-0.53, 0.195, 4) : V(-2.05, 0.98, 3.6));
  }
  camera.updateProjectionMatrix();
  orbit.update();
  dirty = true;
}
function lighting(scene) {
  scene.add(new T.HemisphereLight(0xfff9ef, 0xffe4cd, 1.66));
  function sun(x, y, z, color, power) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  }
  const key = sun(-2.7, 4, 3.8, 0xfff1de, 2.03);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    top: 1.7,
    bottom: -1.28,
    left: -1.56,
    right: 1.56,
    near: 0.2,
    far: 12,
  });
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.0025;
  key.shadow.bias = -0.0003;
  sun(3, 1.3, 3, 0xdfeaff, 0.96);
  sun(1, 3, -3, 0xffe8c8, 2.1);
  const floor = new T.Mesh(
    new T.PlaneGeometry(9, 9),
    new T.ShadowMaterial({ opacity: 0.078, color: 0x593120 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  floor.receiveShadow = true;
  scene.add(floor);
  const shadows = new T.Group();
  scene.add(shadows);
  const standingFloor = new T.Group();
  scene.add(standingFloor);
  const furniture = new T.Group();
  scene.add(furniture);
  function shade(x, z, w, h, intensity, group = shadows) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.ShaderMaterial({
        uniforms: { intensity: { value: intensity } },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 d;void main(){d=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 d;uniform float intensity;void main(){gl_FragColor=vec4(.23,.14,.06,intensity*pow(max(0.,1.-dot(d,d)),3.));}',
      }),
    );
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, 0, z);
    group.add(o);
  }
  shade(0, 0, 1.78, 0.87, 0.19, standingFloor);
  for (const s of [-1, 1]) shade(0.11 * s, 0.04, 0.31, 0.37, 0.45);
  // Anchor the worktop and chair in the split view, where long cast
  // shadows would otherwise be cut off at the split between characters.
  shade(0, 0.33, 2.98, 1.64, 0.145, furniture);
  shade(0, -0.04, 0.84, 0.7, 0.18, furniture);
  for (const [x, z] of files.desk.g.scenes[0].extras.contacts.pads)
    shade(x * 0.001, z * 0.001, 0.17, 0.16, 0.45, furniture);
  return { floor, shadows, furniture, standingFloor };
}
function animate(group, clips) {
  const mixer = new T.AnimationMixer(group);
  let active;
  return () => {
    if (active?.getClip().name !== clip) {
      active?.stop();
      active = undefined;
      const track = clips.find((c) => c.name === clip);
      if (track) {
        active = mixer.clipAction(track).reset().setLoop(T.LoopOnce, 1).play();
        active.paused = true;
      }
    }
    if (active) {
      active.time = elapsed;
      mixer.update(0);
    }
  };
}

async function actor(look) {
  const scene = new T.Scene();
  const shadow = lighting(scene);
  const [model, table] = await Promise.all([
    loader.parseAsync(assemble(files, look).buffer, ''),
    loader.parseAsync(files.desk.bin.buffer, ''),
  ]);
  const body = model.scene,
    desk = table.scene;
  scene.add(body, desk);
  const hair = clipHair(body);
  const refresh = [
    animate(body, model.animations),
    animate(desk, table.animations),
    irisMapping(body.getObjectByName('Head_eye')),
    () => hair(clip, elapsed, playing),
  ];
  for (const parent of [body, desk])
    parent.traverse((o) => {
      if (!o.isMesh) return;
      relaxKnitShadow(o, look.top);
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = !/^(Head|Ear)/.test(o.name);
    });
  return {
    scene,
    id: look.person,
    update() {
      shadow.floor.visible = !compare;
      desk.visible = clip !== 'Stand';
      shadow.shadows.position.z = desk.visible ? 0.269 : 0;
      shadow.furniture.visible = desk.visible;
      shadow.standingFloor.visible = !desk.visible;
      for (const run of refresh) run();
    },
  };
}
function release(list) {
  for (const { scene } of list) {
    const disposed = new Set();
    const free = (obj) => {
      if (!obj || disposed.has(obj)) return;
      disposed.add(obj);
      obj.dispose?.();
      // ImageBitmap may still be shared by another glTF parser in this frame.
    };
    scene.traverse((o) => {
      free(o.geometry);
      free(o.shadow);
      free(o.skeleton);
      if (o.material) {
        for (const property of Object.values(o.material)) if (property?.isTexture) free(property);
        free(o.material);
      }
    });
  }
}
function bagScene() {
  const scene = new T.Scene();
  const shadow = lighting(scene);
  shadow.standingFloor.visible = shadow.shadows.visible = shadow.furniture.visible = false;
  const model = hangingBag(scene, bag);
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(V());
  model.position.set(-center.x, -bounds.min.y, -center.z);
  return { scene, update() {} };
}
function failed(err) {
  console.error(err);
  $('#status').hidden = false;
  $('#status').textContent = 'Could not load this look. Try again or refresh.';
}
async function refreshView() {
  const serial = ++revision;
  document.body.dataset.loaded = 'loading';
  $('#save').disabled = true;
  $('#status').textContent = 'Trying on…';
  const timer = setTimeout(() => {
    if (serial === revision && !ready()) $('#status').hidden = false;
  }, 300);
  const items = [chosen()];
  if (compare) items.push({ ...choice, person: peer });
  try {
    const active = new Set(items.flatMap((l) => assetIds(l, true)));
    await ensureItems([...active]);
    if (serial !== revision) return;
    const list = showBag() ? [bagScene()] : await Promise.all(items.map(actor));
    if (serial !== revision) {
      release(list);
      return;
    }
    // Retain the active outfit and a few recent parts, even on long mobile sessions.
    for (const id of Object.keys(files)) {
      if (Object.keys(files).length <= 10) break;
      if (!active.has(id)) delete files[id];
    }
    release(actors);
    actors = list;
    sample();
    draw();
    document.body.dataset.loaded = 'true';
    $('#status').hidden = true;
    $('#save').disabled = false;
  } catch (error) {
    if (serial === revision) failed(error);
  } finally {
    clearTimeout(timer);
  }
}
function selectTab(key) {
  const change = (key === 'bag') !== showBag();
  tab = key;
  updateHint();
  document.body.classList.toggle('bag', showBag());
  if (showBag()) {
    compare = false;
    pressed($('#compare'), false);
    play(false);
  }
  for (const b of all('[data-tab]')) pressed(b, b.dataset.tab === key);
  for (const rail of all('.rail')) rail.classList.toggle('active', rail.dataset.slot === key);
  if (change) {
    select(choice);
    size(true);
  }
}
function buildPicker() {
  for (const slot of options) {
    const tab = document.createElement('button');
    tab.dataset.tab = slot.key;
    tab.textContent = slot.key === 'person' ? 'Cast' : slot.label;
    tab.onclick = () => selectTab(slot.key);
    $('#mobile').append(tab);
    const rail = document.createElement('section');
    rail.className = 'rail';
    rail.dataset.slot = slot.key;
    rail.classList.toggle('extended', slot.items.length > 6);
    rail.innerHTML = '<div class="choices"></div>';
    for (const item of slot.items) {
      const button = document.createElement('button');
      button.dataset.item = item.id;
      button.innerHTML =
        '<div class="img"><img alt="" loading="lazy" decoding="async" fetchpriority="low" src="' +
        image(item.id) +
        '"></div><span>' +
        (slot.key === 'person' ? item.id + ' · ' : '') +
        item.name +
        '</span>';
      button.onclick = () => {
        if (slot.key === 'bag') {
          bag = item.id;
          select(choice);
        } else if (slot.key === 'hair') {
          hair = item.id === naturalHair(choice.person) ? undefined : item.id;
          select(choice);
        } else select({ ...choice, [slot.key]: item.id });
      };
      rail.firstChild.append(button);
    }
    $('#rails').append(rail);
  }
  selectTab(tab);
}
function select(look) {
  if (look.person !== choice.person) {
    peer = choice.person;
    hair = undefined;
  }
  choice = look;
  const id = looks.findIndex((l) => code(l) === code(choice));
  const selection = { ...choice, bag, hair: hair || naturalHair(choice.person) };
  for (const rail of all('.rail'))
    for (const b of rail.querySelectorAll('button'))
      pressed(b, b.dataset.item === selection[rail.dataset.slot]);
  if (showBag()) {
    $('.rail.active [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  document.body.classList.toggle('paired', compare);
  $('#no').textContent = showBag()
    ? 'BAG ' + String(bags.items.findIndex((i) => i.id === bag) + 1).padStart(2, '0') +
      ' / ' + String(bags.items.length).padStart(2, '0')
    : 'LOOK ' + String(id + 1).padStart(4, '0') + ' / ' + looks.length;
  $('h1').textContent = showBag()
    ? getItem(bags, bag).name
    : compare
      ? 'Compare'
      : choice.person + ' · ' + getItem(hairstyles, selection.hair).name;
  for (const el of [$('#split'), $('.labels')]) el.hidden = !compare;
  all('.labels span').forEach((el, i) => {
    const who = i ? peer : choice.person;
    el.textContent = who + ' · ' + getItem(hairstyles, i ? naturalHair(who) : selection.hair).name;
  });
  updateHint();
  try {
    history.replaceState(null, '', location.href.split('#')[0] + '#' + hash());
  } catch {}
  return refreshView();
}
function updateHint() {
  $('#hint').textContent = showBag()
    ? 'Room accessory · Saved with the look. The character GLB exports separately.'
    : compare
      ? 'Choose a new character on the left to compare with the previous one.'
      : tab === 'hair'
        ? 'Changing character resets the hairstyle.'
        : 'Mix and match characters, clothes and shoes.';
}
function step(amount) {
  if (showBag()) {
    const count = bags.items.length;
    bag = bags.items[(bags.items.findIndex((x) => x.id === bag) + count + amount) % count].id;
    select(choice);
    return;
  }
  const i = looks.findIndex((l) => code(l) === code(choice));
  select(looks[(i + looks.length + amount) % looks.length]);
}
const visible = () => actors;
function sample() {
  for (const a of visible()) a.update();
  $('#timeline').value = elapsed;
  $('#time').value = elapsed.toFixed(1) + ' / ' + (durations[clip] || 0) + '.0 s';
  dirty = true;
}
function play(on) {
  playing = on;
  previous = performance.now();
  $('#play').innerHTML = icon(on ? 'pause' : 'play');
  $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play');
}
function turn(on) {
  orbit.autoRotate = spin = on;
  pressed($('#rotate'), on);
}
function choose(next) {
  if (showBag()) selectTab('person');
  const change = (clip === 'Stand') !== (next === 'Stand');
  clip = next;
  elapsed = 0;
  const moving = clip !== 'Stand' && clip !== 'Seated';
  for (const b of all('[data-act]')) pressed(b, b.dataset.act === clip);
  $('.transport').hidden = !moving;
  $('footer').hidden = moving;
  $('#timeline').max = durations[clip] || 1;
  sample();
  size(change);
  play(moving);
}
function zoom(f) {
  camera.zoom = clamp(camera.zoom * f, orbit.minZoom, orbit.maxZoom);
  camera.updateProjectionMatrix();
  dirty = true;
}
let messageTimer;
function message(s) {
  const popup = $('#toast');
  popup.textContent = s;
  popup.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (popup.hidden = true), 2300);
}
function save() {
  const scene = clip !== 'Stand';
  const bytes = assemble(files, chosen(), scene);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'FolioCabin-' + code(choice) + (hair ? '-' + hair : '') + (scene ? '-desk' : '') + '.glb';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  message('Saved ' + choice.person + '  · ' + (scene ? 'desk scene' : 'character') + ' · animated');
}
function draw() {
  renderer.setScissorTest(true);
  const list = visible();
  list.forEach(({ scene }, i) => {
    const x = Math.round((width * i) / list.length),
      w = Math.round((width * (i + 1)) / list.length) - x;
    renderer.setViewport(x, 0, w, height);
    renderer.setScissor(x, 0, w, height);
    renderer.clear();
    renderer.render(scene, camera);
  });
  renderer.setScissorTest(false);
  dirty = false;
}
async function init() {
  buildPicker();
  await select(choice);
  if (initial?.hair)
    $('.rail.active [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (!ready()) return;
  if (__TRY_ROOM__) {
    const visit = document.createElement('button');
    visit.id = 'visit';
    visit.textContent = 'View in room ↗';
    visit.onclick = () => {
      location.href = __TRY_ROOM__ + '?room=study&look=' + encodeURIComponent(hash());
    };
    $('.look').append(visit);
  }
  $('#config').onclick = async () => {
    const { person, ...rest } = chosen();
    const text = JSON.stringify({ character: person, ...rest, bag }, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      message('Copied. Paste into your studio settings.');
    } catch {
      window.prompt('Copy these fields into your studio settings', text);
    }
  };
  choose('Stand');
  size(true);
  for (const b of all('[data-act]')) b.onclick = () => choose(b.dataset.act);
  $('#save').onclick = save;
  $('#compare').onclick = () => {
    compare = !compare;
    pressed($('#compare'), compare);
    select(choice);
    size(true);
  };
  $('#shuffle').onclick = () => step(1 + Math.floor(Math.random() * ((showBag() ? 6 : looks.length) - 1)));

  $('#closeup').onclick = () => {
    if (showBag()) selectTab('person');
    choose('Stand');
    size(true);
    orbit.target.set(0, 1.227, 0);
    camera.position.copy(orbit.target).add(V(-0.22, 0.026, 4));
    camera.zoom = Math.min(3.05, (2 * camera.right) / (compare ? 0.62 : 0.68));
    camera.updateProjectionMatrix();
    orbit.update();
    dirty = true;
  };
  $('#prev').onclick = () => step(-1);
  $('#next').onclick = () => step(1);
  $('#reset').onclick = canvas.ondblclick = () => {
    turn(false);
    size(true);
  };
  $('#rotate').onclick = () => turn(!spin);
  $('#zoomIn').onclick = () => zoom(1.26);
  $('#zoomOut').onclick = () => zoom(1 / 1.26);
  $('#play').onclick = () => play(!playing);
  $('#timeline').oninput = (e) => {
    play(false);
    elapsed = Number(e.target.value);
    sample();
  };
  orbit.addEventListener('change', () => (dirty = true));
  orbit.addEventListener('start', () => turn(false));
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') $('#reset').click();
    if (e.key === '+' || e.key === '=') zoom(1.2);
    if (e.key === '-') zoom(1 / 1.2);
    if (e.key.startsWith('Arrow')) {
      const p = new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      p.theta += e.key === 'ArrowLeft' ? -0.16 : e.key === 'ArrowRight' ? 0.16 : 0;
      p.phi += e.key === 'ArrowUp' ? -0.12 : e.key === 'ArrowDown' ? 0.12 : 0;
      camera.position.setFromSpherical(p).add(orbit.target);
      orbit.update();
    }
  };
  new ResizeObserver(() => size()).observe(canvas);
  document.onvisibilitychange = () => (previous = performance.now());
  function frame(now) {
    const dt = clamp((now - previous) * 0.001, 0, 0.1);
    previous = now;
    if (!document.hidden) {
      if (playing) {
        elapsed = (elapsed + dt * $('#speed').value) % durations[clip];
        sample();
      }
      if (spin) orbit.update(dt);
      if (dirty) draw();
    }
    requestAnimationFrame(frame);
  }
  $('#status').hidden = true;
  frame(performance.now());
  document.body.dataset.loaded = 'true';
}
init().catch((err) => {
  console.error(err);
  $('#status').hidden = false;
  $('#status').textContent = 'Wardrobe unavailable. Use a browser with WebGL 2 support.';
});
