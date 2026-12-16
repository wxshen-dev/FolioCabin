// The eye surface deforms with the lid. Compensate its UVs so a round iris
// rolls behind that moving edge instead of stretching with the triangles.
export function irisMapping(mesh) {
  const { geometry, morphTargetDictionary: fields, morphTargetInfluences: weights } = mesh;
  const uv = geometry.attributes.uv;
  const base = uv.array.slice();
  const offsets = geometry.morphAttributes.position;
  return () => {
    const dx = -0.0064 * weights[fields.LookSide];
    const dy = -0.0106 * weights[fields.LookDown];
    for (let j = 0; j < uv.count; j++) {
      let x = -dx,
        y = -dy;
      for (let k = 0; k < offsets.length; k++) {
        x += weights[k] * offsets[k].getX(j);
        y += weights[k] * offsets[k].getY(j);
      }
      uv.setXY(j, base[j * 2] + x / 0.092, base[j * 2 + 1] - y / 0.092);
    }
    uv.needsUpdate = true;
  };
}
