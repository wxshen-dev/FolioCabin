import * as T from 'three';

// Voxelize the assembled scenery once. A cone in the surface normal direction
// samples successively wider neighborhoods, including objects behind the viewer.
// Only fixed room meshes enter the field, never the rig, props it moves, or glass.
const W = 224,
  H = 160,
  D = 192;
const cell = 1 / 60;
export function density(roots) {
  const data = new Uint8Array(W * H * D);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone();
  const write = (x, y, z) => {
    x = Math.floor(x / cell + W / 2);
    y = Math.floor(y / cell + 14);
    z = Math.floor(z / cell + D / 2 - 6);
    if (x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D) data[x + W * (y + H * z)] = 255;
  };
  for (const root of roots) {
    root.updateWorldMatrix(true, true);
    root.traverseVisible((o) => {
      if (
        !o.isMesh ||
        o.isSkinnedMesh ||
        !o.material.isMeshStandardMaterial ||
        o.material.transparent ||
        o.material.emissiveIntensity > 1.1
      )
        return;
      const {
        index,
        attributes: { position },
      } = o.geometry;
      const n = index?.count ?? position.count,
        indices = index?.array;
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(position, indices ? indices[i] : i).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(position, indices ? indices[i + 1] : i + 1).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(position, indices ? indices[i + 2] : i + 2).applyMatrix4(o.matrixWorld);
        // Put the shortest edge along each scanline so narrow strips stay cheap.
        const ab = a.distanceToSquared(b),
          ac = a.distanceToSquared(c),
          bc = b.distanceToSquared(c);
        const p = ab < bc && ab < ac ? c : ac < bc ? b : a;
        const q = p === a ? b : a,
          r = p === c ? b : c;
        const rows = Math.ceil(Math.sqrt(Math.max(ab, ac, bc)) / (0.69 * cell));
        if (rows <= 1) {
          write(p.x, p.y, p.z);
          continue;
        }
        const cols = Math.sqrt(Math.min(ab, ac, bc)) / (0.69 * cell);
        for (let j = 0; j <= rows; j++) {
          const s = j / rows,
            count = Math.max(1, Math.ceil(cols * s));
          let x = p.x + (q.x - p.x) * s,
            y = p.y + (q.y - p.y) * s,
            z = p.z + (q.z - p.z) * s;
          const dx = ((r.x - q.x) * s) / count,
            dy = ((r.y - q.y) * s) / count,
            dz = ((r.z - q.z) * s) / count;
          for (let i = 0; i <= count; i++) {
            write(x, y, z);
            x += dx;
            y += dy;
            z += dz;
          }
        }
      }
    });
  }
  const volume = new T.Data3DTexture(data, W, H, D);
  volume.format = T.RedFormat;
  volume.magFilter = T.LinearFilter;
  volume.minFilter = T.LinearMipmapNearestFilter;
  volume.generateMipmaps = true;
  volume.needsUpdate = true;
  return volume;
}
const shading = `
vec3 dir=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
vec3 grid=vec3(${W}.,${H}.,${D}.);
vec3 origin=roomPoint*${(1 / cell).toFixed(1)}+vec3(${W / 2}.,14.,${D / 2 - 6}.);
vec3 P=origin/grid;
vec3 N=dir/grid;
float nearField=textureLod(densityMap,P+N*2.16,1.).r;
float midField=textureLod(densityMap,P+N*4.24,2.).r;
float farField=textureLod(densityMap,P+N*8.37,3.).r;
float corners=textureLod(densityMap,P+N*16.7,4.).r;
float broad=textureLod(densityMap,P+N*33.1,5.).r;
float blocked = dot(vec4(nearField,midField,farField,corners),vec4(1.14,1.77,2.25,2.89))+3.43*broad;
float ao=exp(-blocked*.766);
outgoingLight*=mix(vec3(.248,.171,.123),vec3(1.),ao);
#include <opaque_fragment>
`;
export function contactLight(roots) {
  const field = density(roots),
    seen = new Set();
  for (const root of roots)
    root.traverse((o) => {
      const m = o.material;
      if (!o.isMesh || !m.isMeshStandardMaterial || m.transparent || seen.has(m) || m.emissiveIntensity > 1.1)
        return;
      seen.add(m);
      const before = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.customProgramCacheKey = () => key + '-room-occlusion';
      m.onBeforeCompile = function (shader, renderer) {
        before.call(this, shader, renderer);
        shader.uniforms.densityMap = { value: field };
        shader.vertexShader =
          'varying vec3 roomPoint;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
          );
        shader.fragmentShader =
          'varying vec3 roomPoint;uniform highp sampler3D densityMap;\n' +
          shader.fragmentShader.replace('#include <opaque_fragment>', shading);
      };
    });
  return field;
}
