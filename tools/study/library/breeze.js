// Adapted from the owner’s My Portfolio. See ASSET_MANIFEST.md.
import { T, mesh } from './atelier.js';

// The sky, sun and mountains remain fixed. On both sides of the arch
// the fine silhouettes use the same seed and the same local coordinates.
function height(x, i) {
  return 517 + i * 114 + 98 * Math.sin(x * 0.007 + 2 * i) + 28 * Math.cos(x * 0.017 + 2 * i);
}
export function ridge(c, rng, i, colour, trees) {
  c.fillStyle = colour;
  for (let x = 0; x < 800; x += 2) {
    const y = height(x, i) + 6 * rng();
    c.fillRect(x, y, 3, 1100 - y);
    if (i > 1 && rng() < 0.29) {
      const h = 16 + rng() * 81;
      if (trees) trees.push({ i, x, y, h });
    }
  }
}

export function breeze(window, trees) {
  const time = { value: 0 },
    dusk = { value: 0 };
  // Wrap each bank separately, far enough beyond the frame for the whole
  // cloud to have passed. Draw the silhouettes in the arch's actual UVs.
  window.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { outsideTime: time, dusk });
    shader.fragmentShader =
      `
    uniform float outsideTime, dusk;
    float puff(vec2 p, vec2 r){
      return 1.-smoothstep(.88,1.,length(p/r));
    }
    float bank(vec2 p, float start, float h, float speed, float scale){
      p.x-=mod(start+outsideTime*speed,1.68)-.34;
      p.y-=h;
      p/=scale;
      p.y+=.016*p.x;
      return max(puff(p,vec2(.218,.009)),max(
        puff(p-vec2(-.047,.008),vec2(.079,.018)),
        puff(p-vec2(.047,.005),vec2(.063,.012))));
    }
    float wing(vec2 p,float phase){
      float d=abs(p.x);
      float t=d/.029;
      float y=t*(.012+.012*sin(phase))+.007*sin(3.14159*t);
      return (1.-smoothstep(.001,.007,abs(p.y-y)))*(1.-smoothstep(.68,1.,t));
    }
   ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 p=vMapUv;
      if(p.y>.535){
        float banks=bank(p,.34,.786,.034,1.)+bank(p,1.08,.662,.046,.82)
          +bank(p,.594,.614,.023,.66)+bank(p,.806,.907,.019,.57)
          +bank(p,.14,.71,.037,.65)+bank(p,1.41,.847,.028,.92);
        float glint=sin(6.8*p.y+outsideTime*1.95+21.*floor(p.x*18.));
        float stars=smoothstep(.29,.78,diffuseColor.b)*smoothstep(.11,.14,length(p-vec2(.354,.793)));
        diffuseColor.rgb*=1.+dusk*stars*.39*glint;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.95,.76),vec3(.43,.56,.8),dusk),
           min(banks,1.)*mix(.59,.25,dusk));
        float flight=mod(outsideTime+1.3,33.);
        vec2 v=p-vec2(flight*.108-.175,.70+.08*sin(.32*flight));
        float k=outsideTime*5.9+.8*sin(2.*outsideTime);
        float birds=wing(v,k)+wing((v+vec2(.083,.047))*1.27,k+1.5)+wing((v+vec2(.148,.004))*1.48,k+3.9);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.12,.12),birds*.85*(1.-dusk));
      }
   `,
      );
  };
  const forest = [];
  for (const layer of [2, 3]) {
    const xyz = [],
      bend = [];
    for (const { i, x, y, h } of trees) {
      if (i !== layer || (i === 2 && y + 14 > height(x, 3))) continue;
      const u = (x / 800 - 0.5) * 3.212,
        v = (1 - y / 1100) * 3.159;
      // Bury the base in its ridge. Only the tip follows the wind.
      const w = (h * 0.15 * 3.212) / 800,
        a = (h * 3.159) / 1100;
      xyz.push(u - w, v - 0.029, 0, u + w, v - 0.029, 0, u, v + a, 0);
      bend.push(0, 0, a);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('bend', new T.Float32BufferAttribute(bend, 1));
    geo.computeVertexNormals();
    const day = new T.Color(layer === 2 ? '#537f76' : '#375e58'),
      night = new T.Color(layer === 2 ? '#1a344f' : '#102638');
    const m = new T.MeshBasicMaterial({ color: day, toneMapped: false });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.outsideTime = time;
      shader.vertexShader =
        'attribute float bend; uniform float outsideTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float gust=.56+.38*sin(1.35*outsideTime-1.97*position.x);
       transformed.x+=bend*gust*(.13*sin(2.55*outsideTime-3.8*position.x+6.2*bend)+.09);
     `,
        );
    };
    const pines = mesh(window, 'Window pines', geo, m, 0, 0, 0.0003 * layer);
    pines.castShadow = pines.receiveShadow = false;
    forest.push({ day, night, m });
  }
  return (t, n) => {
    time.value = t;
    if (n !== dusk.value) for (const { day, night, m } of forest) m.color.copy(day).lerp(night, n);
    dusk.value = n;
  };
}
