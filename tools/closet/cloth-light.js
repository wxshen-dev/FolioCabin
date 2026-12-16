// The standing bake in model/lighting.mjs attenuates RGB by gain^(1,1.1,1.15).
// Once the arms lift, most of that occlusion must follow the animated mesh.
// Use each knit's dye as the reference. Leave the hoodie lining and trim alone.
const adjusted = new WeakSet();
export function relaxKnitShadow(mesh, top) {
  if (mesh.name !== 'Top_fabric' || !['cable', 'hoodie'].includes(top)) return;
  const rgb = mesh.geometry.getAttribute('color');
  if (!rgb || adjusted.has(rgb)) return;
  adjusted.add(rgb);
  for (let i = 0; i < rgb.count; i++) {
    const r = rgb.getX(i),
      g = rgb.getY(i),
      b = rgb.getZ(i);
    if (top === 'hoodie' && b < r * 1.5) continue;
    const gain = top === 'cable' ? r / 0.925 : (b / 0.133) ** (1 / 1.15);
    if (gain >= 1 || gain < 0.08) continue;
    const k = 1 + (0.66 * (1 - gain)) / gain;
    rgb.setXYZ(i, r * k, g * k ** 1.1, b * k ** 1.15);
  }
  rgb.needsUpdate = true;
}
