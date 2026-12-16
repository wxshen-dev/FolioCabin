import * as T from 'three';
import { irisMapping } from '../closet/iris.js';
import { clipHair } from '../study/bob.js';
import { relaxKnitShadow } from '../closet/cloth-light.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import bytes from '../../assets/characters/01/motion/workbench.glb';
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  status = $('#status'),
  slider = $('#timeline');
const V = (...args) => new T.Vector3(...args);

async function mount() {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 14);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.65;
  controls.maxZoom = 14;
  controls.minPolarAngle = 0.11;
  controls.maxPolarAngle = 1.75;
  const { scene: model, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '');
  const mug = model.getObjectByName('Mug');
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    relaxKnitShadow(obj, 'hoodie');
    obj.castShadow = true;
    obj.receiveShadow = !/^(Head|Ear)/.test(obj.name);
    obj.frustumCulled = false;
  });
  scene.add(model);
  scene.add(new T.HemisphereLight(0xfff8f0, 0xffdec5, 1.47));
  function light(x, y, z, color, intensity) {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  const sun = light(-2.6, 4.4, 3, 0xfff0d8, 2.12);
  light(3, 1, 2, 0xe0edff, 0.89);
  light(1.5, 2.4, -4, 0xffe6bd, 2.12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    top: 1.52,
    bottom: -1.28,
    left: -1.56,
    right: 1.56,
    near: 0.4,
    far: 11,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.002;
  sun.shadow.bias = -0.00025;
  const floor = new T.Mesh(
    new T.PlaneGeometry(8, 8),
    new T.ShadowMaterial({ opacity: 0.093, color: 0x583822 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  floor.receiveShadow = true;
  scene.add(floor);
  function soft(x, z, w, h, opacity, y = -0.0005) {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.ShaderMaterial({
        uniforms: { opacity: { value: opacity } },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 d;void main(){d=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 d;uniform float opacity;void main(){gl_FragColor=vec4(.24,.14,.05,opacity*pow(max(0.,1.-dot(d,d)),3.));}',
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y, z);
    scene.add(shadow);
  }
  soft(0, 0.23, 2.3, 1.83, 0.145);
  for (const s of [-1, 1]) {
    soft(0.096 * s, 0.309, 0.31, 0.37, 0.44);
  }
  soft(0, -0.04, 0.84, 0.7, 0.18);
  for (const [x, z] of model.userData.contacts.pads) soft(x * 0.001, z * 0.001, 0.17, 0.16, 0.45);
  const mixer = new T.AnimationMixer(model);
  const updateIris = irisMapping(model.getObjectByName('Head_eye'));
  const hair = clipHair(model);
  const actions = animations.map((c) => mixer.clipAction(c).setLoop(T.LoopOnce, 1));
  const views = {
    study: [-0.52, 0.232, [0, 0.64, 0.32], 1.83, 2.4],
    side: [Math.PI / 2, 0.07, [0, 0.68, 0.23], 1.59, 1.38],
    back: [2.63, 0.43, [0, 0.68, 0.28], 1.95, 2.34],
    face: [-0.33, 0.08, [0, 1.109, 0.09], 0.65, 0.63],
    keys: [-0.05, 1.18, [0, 0.639, 0.318], 0.46, 0.87],
    cup: [-1.08, 0.37, [-0.05, 0.808, 0.2], 0.74, 0.86],
  };
  let current,
    following,
    dirty = true;
  const pressed = (type, key) =>
    document
      .querySelectorAll('[data-' + type + ']')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset[type] === key));
  function follow() {
    if (current !== 'cup') return;
    const next = mug.position.clone().add(V(-0.056, 0.01, -0.02));
    const offset = next.clone().sub(following);
    camera.position.add(offset);
    controls.target.add(offset);
    following = next;
  }
  function view(key) {
    current = key;
    pressed('view', key);
    const [a, p, c, h, w] = views[key];
    controls.target.set(...c);
    following = controls.target.clone();
    camera.position
      .set(4 * Math.sin(a) * Math.cos(p), 4 * Math.sin(p), 4 * Math.cos(a) * Math.cos(p))
      .add(controls.target);
    camera.zoom = Math.min((camera.right - camera.left) / w, 2 / h);
    follow();
    camera.updateProjectionMatrix();
    controls.update();
    dirty = true;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!h || !w) return;
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.left = -w / h;
    camera.right = w / h;
    view(current || 'study');
  }
  const labels = ['Seated', 'Idle', 'Typing', 'Drink'];
  const total = animations.reduce((s, a) => s + a.duration, 0);
  let choice = -1,
    active = -1,
    time = 0,
    playing = false,
    previous = 0;
  const format = (t) => '0:' + String(Math.floor(t)).padStart(2, '0');
  function sample() {
    let idx = choice,
      t = time;
    if (idx < 0) {
      idx = 0;
      while (idx < animations.length - 1 && t >= animations[idx].duration) {
        t -= animations[idx++].duration;
      }
    }
    if (active !== idx) {
      if (active >= 0) actions[active].stop();
      actions[idx].reset().play().paused = true;
      active = idx;
    }
    actions[idx].time = t;
    mixer.update(0);
    updateIris();
    hair(idx, t, playing);
    follow();
    slider.value = String(time);
    $('#time').value = format(time) + ' / ' + format(+slider.max);
    $('#cue b').textContent = '0' + (idx + 1) + ' / 04';
    $('#cue span').textContent =
      idx === 3
        ? ['Reach', 'Grip', 'Lift', 'Sip', 'Set down', 'Release', 'Back to keys'][
            t < 1.48 ? 0 : t < 1.91 ? 1 : t < 3.32 ? 2 : t < 3.86 ? 3 : t < 5.02 ? 4 : t < 5.46 ? 5 : 6
          ]
        : labels[idx];
    dirty = true;
  }
  function play(enable) {
    playing = enable;
    previous = performance.now();
    $('#play').setAttribute('aria-label', enable ? 'Pause' : 'Play');
    $('#play').innerHTML =
      '<svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor"><path d="' +
      (enable ? 'M5 3h3v14H5zM12 3h3v14h-3z' : 'M5 2l13 8-13 8z') +
      '"/></svg>';
  }
  function choose(key) {
    choice = animations.findIndex((a) => a.name === key);
    time = 0;
    pressed('clip', key);
    slider.max = choice < 0 ? total : animations[choice].duration;
    sample();
    play(choice !== 0);
  }
  controls.addEventListener('change', () => (dirty = true));
  document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => view(b.dataset.view)));
  document.querySelectorAll('[data-clip]').forEach((b) => (b.onclick = () => choose(b.dataset.clip)));
  slider.oninput = () => {
    play(false);
    time = +slider.value;
    sample();
  };
  $('#play').onclick = () => play(!playing);
  canvas.ondblclick = () => view('study');
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') view('study');
    if (e.code === 'Space') {
      e.preventDefault();
      play(!playing);
    }
    if (e.key.startsWith('Arrow')) {
      const p = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      p.theta += e.key === 'ArrowLeft' ? -0.13 : e.key === 'ArrowRight' ? 0.13 : 0;
      p.phi += e.key === 'ArrowUp' ? -0.1 : e.key === 'ArrowDown' ? 0.1 : 0;
      camera.position.setFromSpherical(p).add(controls.target);
      controls.update();
    }
  };
  document.onvisibilitychange = () => {
    previous = performance.now();
  };
  function loop(now) {
    if (playing && !document.hidden) {
      time = (time + Math.max(0, Math.min(0.1, (now - previous) * 0.001)) * $('#speed').value) % slider.max;
      sample();
    }
    previous = now;
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(loop);
  }
  choose('All');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) play(false);
  resize();
  new ResizeObserver(resize).observe(canvas);
  status.hidden = true;
  loop(performance.now());
  document.body.dataset.loaded = 'true';
}
mount().catch((err) => {
  console.error(err);
  status.textContent = 'Check your browser for WebGL 2 support.';
});
