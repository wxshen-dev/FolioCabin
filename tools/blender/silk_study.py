"""Separate 06 salon study. The production wardrobe and its six slots are untouched."""

import sys
from pathlib import Path
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio
from surfaces import linear
from silk import cut

out = Path(__file__).resolve().parents[2] / "artifacts/10"
bpy.ops.wm.open_mainfile(filepath=str(out / "06-studio.blend"), load_ui=False)
scene = bpy.context.scene
studio.framing(scene, 0, 1.178, 0.593, 720, 760, 0.008)


def render(label):
    studio.still(scene, out / ("06-" + label + ".png"), 24)


render("original")
for o in bpy.data.objects:
    if o.name.startswith("Hair_"):
        o.hide_render = o.hide_viewport = True
mesh, _, mat = cut()
obj = mesh.build("Salon bob", "Hair", mat)
mod = obj.modifiers.new("Round hem", "SUBSURF")
mod.levels = mod.render_levels = 1
render("silver")
attr = obj.data.color_attributes["Color"]
c = np.empty((len(attr.data), 4), dtype=np.float32)
attr.data.foreach_get("color", c.ravel())
c[:, :3] *= np.array(linear("221921")) / np.array(linear("cac4ce"))
attr.data.foreach_set("color", c.ravel())
obj.data.update()
render("silk")
studio.framing(scene, 0.72, 1.178, 0.593, 720, 760, 0.008)
render("turn")
studio.framing(scene, 0, 1.178, 0.593, 720, 760, 0.008)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "06-silk-study.blend"), compress=True)
