import {
  BufferAttribute,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Mesh,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
} from 'three';
function ease(x: number) {
  const a = Math.max(0, Math.min(1, x));
  return a * a * (3 - 2 * a);
}
function pulse(t: number, rise: number, hold: number, fall: number) {
  return ease(t / rise) * ease((rise + hold + fall - t) / fall);
}

// One ink stroke, with a light paper edge so it reads on both walls at night.
function sleepMark() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const pen = c.getContext('2d')!;
  pen.lineJoin = pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(26, 35);
  pen.quadraticCurveTo(50, 23, 99, 22);
  pen.bezierCurveTo(77, 47, 44, 79, 28, 106);
  pen.quadraticCurveTo(58, 95, 101, 94);
  for (const [width, colour] of [
    [28, '#fffae7'],
    [16, '#30422f'],
  ] as const) {
    pen.lineWidth = width;
    pen.strokeStyle = colour;
    pen.stroke();
  }
  const ink = new CanvasTexture(c);
  ink.colorSpace = SRGBColorSpace;
  return ink;
}

function tailTip(tail: Mesh) {
  const geometry = tail.geometry,
    uv = geometry.attributes.uv;
  const curl = new BufferAttribute(new Float32Array(uv.count * 3), 3);
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      w = ease((u - 0.58) / 0.37);
    curl.setXYZ(i, 0.035 * w, 0.067 * w, 0.045 * w);
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [curl];
  tail.updateMorphTargets();
  return (amount: number) => {
    tail.morphTargetInfluences![0] = amount;
  };
}

export function sleep(scene: Scene, cat: Object3D, camera: PerspectiveCamera) {
  const head = cat.getObjectByName('Tabby portrait')!;
  const ears = head.children.filter((o) => o.name === 'Velvet ear');
  const chest = cat.getObjectByName('Loaf · tucked paws')!;
  const curl = tailTip(cat.getObjectByName('Ringed tail') as Mesh);
  const home = head.position.clone(),
    roll = head.rotation.z,
    homeYaw = head.rotation.y;
  const offset = new Vector3(),
    up = new Vector3(),
    right = new Vector3();
  const ink = sleepMark();
  const marks = [0, 1, 2].map((i) => {
    const m = new Sprite(
      new SpriteMaterial({ map: ink, depthWrite: false, toneMapped: false, transparent: true }),
    );
    m.name = 'Sleeping tabby · Z' + (i + 1);
    m.renderOrder = 6;
    m.visible = false;
    scene.add(m);
    return m;
  });

  // The room's base animation supplies breathing before each update.
  return (t: number, elapsed: number, height: number, visible: boolean, close: number) => {
    const startle = pulse(elapsed, 0.16, 0.065, 0.39);
    const lift = pulse(elapsed - 0.095, 0.34, 0.21, 0.83);
    const settle = pulse(elapsed - 0.73, 0.39, 0.06, 0.68);
    const idle = pulse(((t + 3.8) % 14.75) - 9.15, 0.09, 0, 0.24);
    const flick = pulse(elapsed - 0.34, 0.085, 0.025, 0.28);
    chest.scale.y += 0.036 * startle - 0.012 * settle;
    head.position.set(
      home.x + 0.038 * settle,
      head.position.y + 0.066 * lift - 0.009 * settle,
      home.z - 0.018 * lift,
    );
    head.rotation.x += -0.108 * lift + 0.027 * settle;
    head.rotation.y = 0.106 * lift - 0.045 * settle + homeYaw;
    head.rotation.z = roll - 0.115 * lift + 0.045 * settle;
    for (const ear of ears) {
      const left = ear.position.x < 0;
      const move = left
        ? startle + 0.53 * flick
        : 0.68 * pulse(elapsed - 0.085, 0.14, 0.02, 0.36) + 0.37 * idle;
      ear.rotation.z = (left ? 1 : -1) * 0.33 * move;
      ear.rotation.x = -0.22 * move;
    }
    curl(0.88 * pulse(elapsed - 0.23, 0.37, 0.035, 0.56) + 0.17 * pulse((t % 18.9) - 13, 0.42, 0, 0.77));

    // The marks are depth-tested against the room and anchored to the skull.
    // Size them in screen pixels, keeping the visual weight low in close-ups.
    if (!visible) {
      for (const mark of marks) mark.visible = false;
      return;
    }
    head.getWorldPosition(offset);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    const perPixel =
      (offset.distanceTo(camera.position) * 2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
    const size = Math.min(26, Math.max(14, height * 0.035)) * (1 + 0.78 * close) * perPixel;
    const cycle = (Number.isFinite(elapsed) ? Math.max(0, elapsed - 1.57) : t + 0.3) % 5.35;
    const hush = 1 - pulse(elapsed, 0.13, 1.47, 0.64);
    for (let i = 0; i < 3; i++) {
      const mark = marks[i],
        age = cycle - i * 0.49;
      const opacity = hush * pulse(age, 0.4, 1.7, 0.85);
      mark.visible = opacity > 0.005;
      if (!mark.visible) continue;
      mark.position
        .copy(offset)
        .addScaledVector(right, 0.008 + size * (i * 1.17 + age * 0.205 + 0.06 * Math.sin(3 * age)))
        .addScaledVector(up, 0.116 + size * (0.18 + 0.92 * i + age * 0.48));
      mark.scale.setScalar(size * (0.79 + 0.21 * i) * (0.82 + 0.18 * ease(age / 0.44)));
      mark.material.rotation = 0.1 * Math.sin(age * 2.15 + i * 3) - 0.09;
      mark.material.opacity = 0.93 * opacity;
    }
  };
}
