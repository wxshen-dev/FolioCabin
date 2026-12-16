"""Import the validated animated scene and lay out all NLA takes on one timeline."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio

if not bpy.app.background:
    raise RuntimeError("Use a fresh background process.")
root = Path(__file__).resolve().parents[2]
out = root / "artifacts/05"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=str(root / "assets/characters/01/motion/workbench.glb"))
arm = bpy.data.objects["FolioCabin"]
assert len(arm.data.bones) == 55
arm.data.display_type = "STICK"
starts = {}
frame = 1
for name in ("Seated", "Idle", "Typing", "Drink"):
    starts[name] = frame
    scene.timeline_markers.new(name, frame=frame)
    frame += round(bpy.data.actions[name].frame_range[1])
scene.frame_start, scene.frame_end = 1, frame - 1

for obj in [*bpy.data.objects, *bpy.data.shape_keys]:
    data = obj.animation_data
    if not data or not data.nla_tracks:
        continue
    data.action = None
    for track in data.nla_tracks:
        strip = track.strips[0]
        strip.frame_start_ui = starts[strip.action.name]
        strip.extrapolation = "NOTHING"
        strip.blend_type = "REPLACE"
        track.mute = False

scene.frame_set(1)
home = bpy.data.objects["Mug"].matrix_world.translation.copy()
scene.frame_set(starts["Drink"] + 108)
assert bpy.data.objects["Mug"].matrix_world.translation.z > home.z + 0.25
assert max(k.key_blocks["Blink"].value for k in bpy.data.shape_keys if "Blink" in k.key_blocks) > 0.99
scene.frame_set(scene.frame_end)
assert (bpy.data.objects["Mug"].matrix_world.translation - home).length < 0.0001


def verify_lift():
    """Check deformed triangles, not only the control points of the IK solver."""
    face = next(
        obj
        for obj in bpy.data.objects
        if obj.type == "MESH" and obj.data.shape_keys and "Sip" in obj.data.shape_keys.key_blocks
    )

    def tree(obj):
        dg = bpy.context.evaluated_depsgraph_get()
        ev = obj.evaluated_get(dg)
        mesh = ev.data
        return BVHTree.FromPolygons(
            [ev.matrix_world @ point.co for point in mesh.vertices],
            [polygon.vertices[:] for polygon in mesh.polygons],
        )

    hits = {}
    mug = bpy.data.objects["Mug"]
    shell = [child for child in mug.children if child.type == "MESH"]
    assert len(shell) >= 2
    for offset in range(starts["Drink"], scene.frame_end + 2):
        scene.frame_set(offset)
        parts = {obj.name: tree(obj) for obj in shell}
        hand = tree(bpy.data.objects["Hand_R"])
        head = tree(face)
        for name, body in [
            ("fingers", hand),
            ("face", head),
            ("sleeve", tree(bpy.data.objects["Top_fabric"])),
            ("cuff", tree(bpy.data.objects["Facing_R"])),
        ]:
            for key, wall in parts.items():
                if body.overlap(wall):
                    hits.setdefault((name, key), []).append(offset)
        if hand.overlap(head):
            hits.setdefault(("fingers", "face"), []).append(offset)
    if hits:
        raise ValueError({key: (min(frames), max(frames), len(frames)) for key, frames in hits.items()})
    print("No hand/face/garment clashes with the mug over the entire Drink clip.")


if "check" in sys.argv:
    verify_lift()
if "probe" not in sys.argv:
    scene.frame_set(1)
    studio.setup()
    studio.framing(scene, -0.52, 0, 1.87, 1340, 1040, 0.96)
    scene.camera.location += Vector((0, -0.32, 0.64))
    scene.render.fps = 30
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "01-motion.blend"), compress=True)
    for name, f in [("seated", 1), ("sip", starts["Drink"] + 108)]:
        scene.frame_set(f)
        studio.still(scene, out / (name + ".png"), 24)
