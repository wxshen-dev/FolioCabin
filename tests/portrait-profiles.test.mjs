import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../tools/motion/glb.mjs';

// Inspect the assembled face in bind space, independent of hair and clothes.
function dimensions(id) {
  const { g, data } = open('assets/wardrobe/' + id + '.glb');
  const positions = (name) => {
    const node = g.nodes.find((n) => n.name === name);
    return data(g.meshes[node.mesh].primitives[0].attributes.POSITION);
  };
  const bounds = (name, side) => {
    const pos = positions(name);
    let left = Infinity,
      right = -Infinity,
      top = -Infinity,
      bottom = Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i] * side <= 0) continue;
      left = Math.min(left, pos[i]);
      right = Math.max(right, pos[i]);
      top = Math.max(top, pos[i + 1]);
      bottom = Math.min(bottom, pos[i + 1]);
    }
    return { width: 1000 * (right - left), height: 1000 * (top - bottom), top, bottom };
  };
  return [-1, 1].map((side) => ({
    brow: bounds('Head_brow', side),
    eye: bounds('Head_eye', side),
    liner: bounds('Head_liner', side),
  }));
}

test('the three original broad brows and the two shorter arches clear the open lash line', () => {
  for (const id of ['01', '02', '03', '04', '05']) {
    for (const { brow, eye, liner } of dimensions(id)) {
      assert.ok(brow.bottom > liner.top, id + ' brow meets eyelashes');
      if (['01', '04', '05'].includes(id)) {
        // The original male sweep spans (103 − 21) × 0.956 mm on each side.
        assert.ok(Math.abs(brow.width - 78.392) < 0.2, id + ' lost the long brow');
        assert.ok(brow.height > (id === '05' ? 20 : 32));
      } else {
        assert.ok(brow.width < eye.width && brow.width > eye.width * 0.77);
      }
    }
  }
});

test('round, intermediate and elongated eye contours survive wardrobe export', () => {
  const ratio = (id) => {
    const { eye } = dimensions(id)[0];
    return eye.height / eye.width;
  };
  assert.ok(ratio('01') > ratio('04') + 0.1 && ratio('04') > ratio('05') + 0.04);
  assert.ok(ratio('03') > ratio('02') + 0.1);
});
