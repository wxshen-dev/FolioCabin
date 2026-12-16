import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Reconstruct depth in metres relative to the focus plane. Sample opposite pairs to avoid
// darkening the uniformly sloping desktop or walls. Limit the effect to
// nearby surfaces, so objects on the rug never cast a halo onto the wall.
const fragmentShader = `
uniform sampler2D frame;
uniform sampler2D distanceMap;
uniform vec2 size;
uniform vec2 span;
varying vec2 coord;
uniform vec3 lensPlanes;
uniform float night;
float depthAt(vec2 uv){
  float z=textureLod(distanceMap,uv,0.).r;
  float n=lensPlanes.x,f=lensPlanes.y;
  return 6.+n*f/(f-z*(f-n))-lensPlanes.z;
}
float obscured(float dz,float r){
  return smoothstep(.001,.003+r*.24,dz)*(1.-smoothstep(.02,.045+2.*r,abs(dz)));
}
void main(){
  vec4 c=texture2D(frame,coord);
  if(c.a<.001){gl_FragColor=vec4(0.);return;}
  float z=depthAt(coord);
  if(z<12.){
    float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec2 v=vec2(cos(phase),sin(phase));
    mat2 spin=mat2(-.7374,.6755,-.6755,-.7374);
    float occ=0.;
    for(int i=0;i<8;i++){
      float s=(float(i)+.5)/8.;
      float r=.003+.079*s*s;
      vec2 offset=v*r/span;
      float pair=obscured(z-depthAt(coord+offset),r)+obscured(z-depthAt(coord-offset),r);
      occ+=max(pair-1.,0.)+.19*pair;
      v=spin*v;
    }
    c.rgb*=max(vec3(.49),1.-vec3(.061,.067,.073)*occ);
    // The desk and face stay sharp. Blur only geometry farther behind
    // the sitter, rejecting foreground samples around the hair silhouette.
    float lens=1.-smoothstep(1.05,2.25,span.y);
    float blur=lens*smoothstep(6.26,7.19,z)*size.y*.0068;
    if(blur>.45){
      vec3 b=c.rgb;float n=1.;
      for(int i=0;i<16;i++){
        vec2 q=coord+v*sqrt((float(i)+.5)/16.)*blur/size;
        float accept=step(6.23,depthAt(q));
        b+=textureLod(frame,q,0.).rgb*accept;
        n+=accept;v=spin*v;
      }
      c.rgb=mix(c.rgb,b/n,.94);
    }
  }
  gl_FragColor=vec4(c.rgb/c.a,c.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(z<11.99){
    vec3 rgb=(gl_FragColor.rgb-.43)*1.043+.43;
    vec2 dp=1./size;
    float contour=max(max(depthAt(coord+vec2(dp.x,0.)),depthAt(coord-vec2(dp.x,0.))),max(depthAt(coord+vec2(0.,dp.y)),depthAt(coord-vec2(0.,dp.y))))-z;
    float fiber=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583715))))-.5;
    vec3 desat=mix(rgb,vec3(dot(rgb,vec3(.279,.58,.141))),.182);
    vec3 ink=mix(desat*.936+vec3(.052,.049,.038),mix(rgb,desat,.47)*.961+vec3(.014,.017,.032),night);
    ink*=1.-.13*smoothstep(.025,.111,contour);
    vec2 p=coord*2.-1.;
    gl_FragColor.rgb=mix(rgb,ink+fiber*.021,.83)*(1.-.016*dot(p,p));
  }
  gl_FragColor.rgb*=c.a;
}
`;

export function optics(renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) {
    return { render: (scene, camera) => renderer.render(scene, camera), dispose() {} };
  }
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: innerWidth < 600 ? 0 : Math.min(4, renderer.capabilities.maxSamples),
  });
  const uniforms = {
    night: { value: 0 },
    frame: { value: target.texture },
    distanceMap: { value: target.depthTexture },
    size: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
    lensPlanes: { value: new T.Vector3() },
  };
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    fragmentShader,
    vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  });
  const quad = new FullScreenQuad(material);
  return {
    // The offscreen color space determines the shader variant. Restore the
    // canvas as soon as the programs are queued, before waiting on the GPU.
    warm(scene, camera) {
      renderer.setRenderTarget(target);
      try {
        return renderer.compileAsync(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
      }
    },
    render(scene, camera, night) {
      uniforms.night.value = Number(night);
      const size = renderer.getDrawingBufferSize(uniforms.size.value);
      target.setSize(size.x, size.y);
      const { field, distance } = camera.userData;
      uniforms.span.value.set(camera.aspect * field, field);
      uniforms.lensPlanes.value.set(camera.near, camera.far, distance);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      quad.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
