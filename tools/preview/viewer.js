import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import bytes from '../../assets/characters/01/character.glb';
const canvas = document.querySelector('canvas'),
  status = document.querySelector('#status');
const rotate = document.querySelector('#rotate'),
  buttons = document.querySelectorAll('[data-view]');
async function mount() {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 15);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.minZoom = 0.65;
  controls.maxZoom = 24;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI - 0.18;
  const { scene: model } = await new GLTFLoader().parseAsync(bytes.buffer, '');
  // Fibre direction and knit detail come from the packed GLB materials.
  scene.add(model);
  scene.add(new T.HemisphereLight(0xfff7ef, 0xffe2cd, 1.66));
  function light(x, y, z, color, intensity) {
    const source = new T.DirectionalLight(color, intensity);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(-3, 4, 4, 0xfff2df, 1.94);
  light(3, 1, 3, 0xd7e7ff, 0.88);
  light(1, 4, -4, 0xffe4bf, 2.42);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.2, 0.9),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;
    void main(){vec2 d=vec2(abs(v.x)-.09,v.y);float a=.13*exp(-dot(v,v)*19.)+.38*exp(-dot(d,d)*98.);
    gl_FragColor=vec4(.16,.09,.04,a);}`,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -0.001, 0.03);
  scene.add(shadow);
  const render = () => renderer.render(scene, camera);
  let close = false,
    playing = false,
    frame;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
    renderer.setSize(w, h, false);
    const height = Math.max(1.595, (0.665 * h) / w),
      width = (height * w) / h;
    Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    camera.updateProjectionMatrix();
    render();
  }
  const selected = (key) =>
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === key)));
  function spin(on) {
    playing = on;
    controls.autoRotate = on;
    controls.autoRotateSpeed = 1.55;
    rotate.setAttribute('aria-pressed', String(on));
    rotate.textContent = on ? 'Stop rotating' : 'Auto rotate';
    cancelAnimationFrame(frame);
    if (!on) return;
    selected('');
    let prev = performance.now();
    function step(now) {
      if (!playing) return;
      controls.update(Math.min((now - prev) / 1000, 0.05));
      prev = now;
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  function view(key) {
    spin(false);
    selected(key);
    const details = {
      face: [0, 1.207, 0, 0, 0.595, 0.55],
      hand: [0.205, 0.537, 0.03, 0, 0.205, 0.165],
      ear: [0.136, 1.161, 0, 0.5, 0.17, 0.138],
    };
    const [x, y, z, angle, h, w] = details[key] || [
      0,
      0.737,
      0,
      { front: 0, three: 0.65, side: Math.PI / 2, back: Math.PI }[key],
    ];
    close = Boolean(details[key]);
    controls.target.set(x, y, z);
    camera.position.set(x + 4 * Math.sin(angle), y + (close ? 0 : 0.23), z + 4 * Math.cos(angle));
    camera.zoom = close
      ? Math.min(controls.maxZoom, (camera.top - camera.bottom) / h, (camera.right - camera.left) / w)
      : 1;
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }
  controls.addEventListener('change', render);
  controls.addEventListener('start', () => {
    spin(false);
    selected('');
  });
  buttons.forEach((b) => (b.onclick = () => view(b.dataset.view)));
  document.querySelector('#reset').onclick = () => view('front');
  rotate.onclick = () => spin(!playing);
  canvas.ondblclick = () => view(close ? 'front' : 'face');
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) spin(false);
  });
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') return view('front');
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(e.key)) return;
    e.preventDefault();
    spin(false);
    selected('');
    if (e.key.startsWith('Arrow')) {
      const polar = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      polar.theta += e.key === 'ArrowLeft' ? -0.13 : e.key === 'ArrowRight' ? 0.13 : 0;
      polar.phi += e.key === 'ArrowUp' ? -0.11 : e.key === 'ArrowDown' ? 0.11 : 0;
      camera.position.setFromSpherical(polar).add(controls.target);
    } else camera.zoom = T.MathUtils.clamp(camera.zoom * (e.key === '-' ? 1 / 1.15 : 1.15), 0.65, 6);
    camera.updateProjectionMatrix();
    controls.update();
    render();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  view('front');
  document.querySelector('#stats').textContent =
    'Model · ' + (renderer.info.render.triangles - 2).toLocaleString('en') + ' triangles';
  status.hidden = true;
  canvas.dataset.loaded = 'true';
}
mount().catch((error) => {
  status.textContent = 'Check your browser for WebGL 2or open the saved views.';
  console.error(error);
});
