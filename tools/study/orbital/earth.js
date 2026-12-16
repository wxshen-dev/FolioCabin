import * as T from 'three';
import { profile, mesh } from './forms.js';

export async function decodeSky(sources) {
  return Promise.all(
    sources.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
}

// The panorama stays behind the three actual seals. Leave a little extra
// sky around the opening so a viewpoint change can reveal more coastline.
export function space(parent, dusk, images) {
  const [day, night] = images.map((image) => {
    const texture = new T.Texture(image);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  });

  const w = 1.91,
    h = 0.821;
  const geo = new T.ShapeGeometry(profile(w, h, h * 0.496), 36);
  const { position: p, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const mat = new T.MeshBasicMaterial({ map: day, toneMapped: false });
  const pane = mesh(parent, mat, 0, 0, 0.076, geo);
  // The wall is batched after construction. Capture its local axes first.
  const center = pane.getWorldPosition(new T.Vector3());
  const right = new T.Vector3().setFromMatrixColumn(pane.matrixWorld, 0).normalize();
  const up = new T.Vector3().setFromMatrixColumn(pane.matrixWorld, 1).normalize();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      nightSky: { value: night },
      dusk,
      paneCenter: { value: center },
      paneRight: { value: right },
      paneUp: { value: up },
    });
    shader.fragmentShader =
      `
      uniform sampler2D nightSky;
      uniform float dusk;
      uniform vec3 paneCenter, paneRight, paneUp;
      ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec3 sight = normalize(paneCenter - cameraPosition);
        vec2 angle = vec2(dot(sight,paneRight), dot(sight,paneUp));
        vec2 sky = (vMapUv - 0.5) * 0.948 + 0.5 + angle * vec2(0.016,0.025);
        vec3 morning = texture2D(map,sky).rgb;
        morning *= 1.0 + 0.55 * smoothstep(0.72,1.0,morning.r);
        vec3 midnight = texture2D(nightSky,sky).rgb;
        diffuseColor.rgb *= mix(morning,midnight,dusk);
      `,
      );
  };
  // The scene disposer takes care of the regular material map.
  return () => night.dispose();
}
