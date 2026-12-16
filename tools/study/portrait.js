// The five control-rig close-ups are lit in Blender's Standard view transform.
export const isStudioPortrait = (person) => /^0[1-5]$/.test(person);

// Convert the softbox contribution to scene radiance before the room's
// ACES pass. Invert Three's RRT/ODT fit on the bounded diffuse component
// only. Actual highlights, moving shadows and dusk stay in the room.
const softbox = `
uniform float studioDay;
uniform float studioExposure;
vec3 studioRadiance(vec3 color) {
  const mat3 inputMat = mat3(.59719,.076,.0284, .35458,.90834,.13383, .04823,.01566,.83777);
  const mat3 outputMat = mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
  vec3 y = clamp(inverse(outputMat) * color, 0., .92);
  vec3 a = 1. - .983729*y;
  vec3 b = .0245786 - .432951*y;
  vec3 c = .238081*y + .000090537;
  vec3 x = (sqrt(b*b + 4.*a*c) - b) / (2.*a);
  return max(vec3(0.), inverse(inputMat) * x) * (.6/studioExposure);
}
`;

// World-space window, reflector and two warm back lights. Use the live
// skinned normals so the sheen moves over the curls when the head turns.
const lighting = `
  vec3 N = inverseTransformDirection(normal, viewMatrix);
  vec3 V = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
  vec3 keyDir = normalize(vec3(-1.6,1.75,2.1));
  vec3 fillDir = normalize(vec3(1.5,.4,2.25));
  vec3 edgeDir = normalize(vec3(1.1,1.15,-.85));
  vec3 hairDir = normalize(vec3(-.61,1.1,-.38));
  float keyLight = max(0.,.28+.72*dot(N,keyDir));
  float bounce = max(0.,dot(N,vec3(0.,-.44,.89)));
  float fill = max(0.,.3+.7*dot(N,fillDir));
  float edge = max(0.,dot(N,edgeDir)) + max(0.,dot(N,hairDir));
  vec3 studioDiffuse = vec3(.267,.25,.24) + vec3(.496,.471,.431)*keyLight
      + vec3(.25,.239,.24)*fill + vec3(.289,.234,.176)*bounce + vec3(.89,.665,.48)*edge;
  vec3 pigment = diffuseColor.rgb;
`;

const skin = `
  float wrap = 1. - max(0.,dot(N,V));
  vec3 soft = pigment * studioDiffuse * vec3(1.26,1.06,.968)
      + vec3(.012,.008,.007) + vec3(.057,.024,.02)*wrap*wrap;
  soft *= .74+.26*smoothstep(-.68,.26,N.y);
  soft *= vec3(1.,1.015,1.) + vec3(.09,.048,.006)*bounce;
`;
const fibers = `
  float windowShine = pow(max(0.,dot(N,normalize(V+keyDir))),18.);
  float rim = pow(max(0.,dot(N,normalize(V+edgeDir))),18.)
            + pow(max(0.,dot(N,normalize(V+hairDir))),18.);
  vec3 soft = (pigment*vec3(1.45,1.37,1.29) + vec3(.012,.009,.009))*studioDiffuse
            + vec3(1.,.82,.67)*(.017*windowShine + .54*rim*smoothstep(.43,.82,N.y))*smoothstep(.001,.013,pigment.r);
`;
const brows = `
  vec3 soft = (pigment*1.32+vec3(.025,.018,.017))*studioDiffuse;
`;
const eyes = `
  float iris = 1. - smoothstep(.08,.61,pigment.g);
  vec3 soft = pigment*studioDiffuse*(.98+.16*iris) + iris*vec3(.012,.009,.008);
  // Preserve the painted lid falloff independently of the moving iris UVs.
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    soft *= .63+.37*smoothstep(.48,.94,vColor.r);
  #endif
`;
const details = `
  vec3 soft = pigment*studioDiffuse + vec3(.008,.006,.005);
`;
const finish = {
  skin,
  chestnut: fibers,
  black_tea: fibers,
  silver_bob: fibers,
  brow: brows,
  beard: brows,
  eye: eyes,
};

export function studioLight(material, daylight, exposure) {
  const { name } = material;
  if (name === 'skin') material.roughness = 0.61;
  if (name === 'eye') material.roughness = 0.23;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.studioDay = daylight;
    shader.uniforms.studioExposure = { value: exposure };
    shader.fragmentShader =
      softbox +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `${lighting}
      ${finish[name] ?? details}
      vec3 studio = studioRadiance(soft) + totalSpecular*${finish[name] === fibers ? '.28' : '.69'} + totalEmissiveRadiance;
      // Keep some bounce from the cool screen under the warm desk lamp.
      studio *= mix(vec3(.79,.88,1.),vec3(1.),studioDay);
      outgoingLight = mix(outgoingLight,studio,mix(${name === 'skin' ? '.194' : '.35'},.80,studioDay));
      #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'studio-' + name;
}
