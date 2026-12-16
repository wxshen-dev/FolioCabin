import { T, plane, box, rod, bead, rings, disk, loop, pi, random, group, paper, finish } from './craft.js';
// Layer the flames inside the stove behind its brass latch and iron grate.
export function firebox(parent, m, animated) {
  const clock = { value: 0 };
  const noise = paper(128, 128, (c) => {
    const r = random(145);
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 128; i++) {
        c.fillStyle = 'rgb(' + Math.floor(255 * r()) + ',0,0)';
        c.fillRect(i, j, 1, 1);
      }
  });
  noise.colorSpace = T.NoColorSpace;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = noise.minFilter = T.LinearFilter;
  const ash = finish('#2b1914', null, 0.74, 0.021);
  const amber = finish('#ee7716', null, 0.44, 0.024);
  amber.emissive.set('#ff5005');
  amber.emissiveIntensity = 1.93;
  for (let j = 0; j < 2; j++) {
    const mat = new T.ShaderMaterial({
      uniforms: { smoke: { value: noise }, time: clock, layer: { value: j } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 v;
    void main(){ v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D smoke;
    uniform float time,layer;
    varying vec2 v;
    float n(vec2 p){return texture2D(smoke,p/128.).r;}
    void main(){
     float t=time*1.4+layer*4.1;
     float h=v.y;
     vec2 p=v*vec2(7.,3.)-vec2(.2,t*1.92);
     float wave=sin(t*3.-h*5.)*.27;
     p.x+=h*(wave+1.24*n(p*.65)-.52);
     float fuel=.59*n(p)+.24*n(p*2.23)+.17*n(p*4.33);
     float core=max(0.,1.-2.*abs(v.x-.49+.067*wave));
     float tongue=fuel+.349*core-h*.829-.17;
     float vig=smoothstep(.0,.11,v.x)*smoothstep(0.,.12,1.-v.x)*smoothstep(.0,.09,h)*smoothstep(0.,.21,1.-h);
     vec3 flame=mix(vec3(.62,.037,.002),vec3(3.22,.82,.013),smoothstep(.0,.34,tongue));
     flame=mix(flame,vec3(3.9,2.6,.487),smoothstep(.32,.623,tongue));
     float glow=.5*exp(-3.4*length((v-vec2(.5,.19))*vec2(1.1,1.)));
     gl_FragColor=vec4(flame*(glow+smoothstep(-.072,.041,tongue)),vig*(.71-layer*.47));
    }`,
    });
    const sheet = plane(animated, 1.04, 0.378, -0.517 + j * 0.033, 0.306 - j * 0.043, 0.213 - j * 0.047, mat);
    sheet.castShadow = sheet.receiveShadow = false;
  }
  for (const s of [-1, 1]) {
    rod(parent, ash, [0.123 * s, 0.28, 0.296], [-0.048 * s, 0.348, 0.296], 0.026);

    for (const v of [0.301, 0.48]) {
      disk(parent, m.steel, -0.19, v, 0.204, 0.013, 0.061);
      disk(parent, m.brass, -0.19, v + 0.024, 0.204, 0.014, 0.007);
    }
    for (const v of [0.178, 0.603])
      for (const x of [-0.197, 0.197]) bead(parent, m.brass, x, v, 0.208, 0.005);
  }
  for (let i = 0; i < 5; i++) box(parent, m.rim, -0.127 + i * 0.064, 0.311, 0.319, 0.009, 0.065, 0.013);
  for (const y of [0.663, 1.531, 1.925]) {
    rings(parent, m.steel, 0, y, -0.064, 0.086, 0.012);
    for (let k = 0; k < 10; k++)
      bead(parent, m.rim, 0.097 * Math.sin(k * pi * 0.2), y, 0.097 * Math.cos(k * pi * 0.2) - 0.064, 0.0048);
  }
  for (const y of [0.433, 0.501]) box(parent, m.rim, 0.218, y, 0, 0.018, 0.016, 0.273, 0.003);
  for (const z of [-0.115, -0.071, -0.028, 0.015, 0.058, 0.101]) {
    box(parent, m.steel, 0.223, 0.327, z, 0.016, 0.181, 0.017, 0.004);
  }
  const rnd = random(851);
  const sparks = Array.from({ length: 9 }, (_, i) => {
    const pt = bead(animated, amber, 1.04 + 0.21 * (rnd() - 0.5), 0.359, -0.45, 0.0015, 0.003, 0.0014);
    return { pt, seed: rnd(), speed: 0.6 + rnd() };
  });
  return {
    tick(t) {
      clock.value = t;
      for (const { pt, seed, speed } of sparks) {
        const q = (seed + t * speed) % 1;
        pt.position.y = 0.34 + 0.171 * q;
        pt.scale.set(0.00145, 0.003, 0.00145).multiplyScalar(Math.sin(pi * q));
      }
    },
    dispose() {
      noise.dispose();
    },
  };
}
