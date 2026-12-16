"""Show the same groom as cap, primary clumps, quad cage and finished hair."""

import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio

if not bpy.app.background:
    raise RuntimeError("Run this inspection in background mode.")

out = Path(__file__).resolve().parents[2] / "artifacts/10"
bpy.ops.wm.open_mainfile(filepath=str(out / "05-studio.blend"), load_ui=False)
scene = bpy.context.scene
studio.framing(scene, .56, 1.228, .584, 548, 566, .45)
hair = [bpy.data.objects["Hair_" + name] for name in ["roots", "locks", "wisps"]]
clay = bpy.data.materials.new("Warm clay")
clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.36, .29, .23, 1)
original = hair[0].data.materials[0]
for obj in hair:
    obj.data.materials[0] = clay
hair[1].hide_render = hair[2].hide_render = True
studio.still(scene, out / "cap.png", 12)
hair[1].hide_render = False
studio.still(scene, out / "mass.png", 12)

# Preserve the original quad edges before the real-time triangulation.
mesh = hair[1].data
cage = bpy.data.curves.new("Quad edges", "CURVE")
cage.dimensions = '3D'
cage.bevel_depth = .00042
cage.bevel_resolution = 0
wire = bpy.data.materials.new("Edge ink")
wire.use_nodes = True
wire.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.011,.047,.049,1)
cage.materials.append(wire)
for edge in mesh.edges:
    path = cage.splines.new("POLY")
    path.points.add(1)
    for point,i in zip(path.points,edge.vertices):
        point.co = (*mesh.vertices[i].co,1)
obj = bpy.data.objects.new("Hair cage", cage)
bpy.context.collection.objects.link(obj)
studio.still(scene, out / "loops.png", 15)
obj.hide_render = True
for obj in hair:
    obj.hide_render = False
    obj.data.materials[0] = original
studio.still(scene,out / "finish.png", 18)
