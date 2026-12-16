"""Open the assembled wardrobe parts on their shared rig for full-length inspection."""

import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio

if not bpy.app.background:
    raise RuntimeError("Use Blender in background mode.")
collection = "--10" in sys.argv
root = Path(__file__).resolve().parents[2]
output = root / ("artifacts/10" if collection else "artifacts/09")
people = ("02", "04", "05", "06", "01", "03") if collection else ("03", "01")
views = ("reference", "matched") if collection else ("reference",)
if "--inkwear" in sys.argv:
    output = root / "artifacts/11/tailoring"
    people = ("05", "06")
if "--faces" in sys.argv:
    output = root / ".cache/faces"
    people = ("01", "04", "05", "02", "03", "06")
    views = ("face",)
for person, view in [(p, v) for p in people for v in views]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(output / (person + "-" + view + ".glb")))
    # Preserve imported actions, but leave the wardrobe in its standing bind pose.
    for obj in [*bpy.data.objects, *bpy.data.shape_keys]:
        data = obj.animation_data
        if data:
            data.action = None
            for track in data.nla_tracks:
                track.mute = True
    for keys in bpy.data.shape_keys:
        for key in keys.key_blocks:
            key.value = 0
    bpy.data.objects["FolioCabin"].data.pose_position = "REST"
    scene = studio.setup()
    if "--inkwear" in sys.argv:
        for angle, name in [(0, "front"), (-0.62, "turn")]:
            studio.framing(scene, angle, 0.737, 1.602, 760, 1440, 0.065)
            studio.still(scene, output / (person + "-" + name + ".png"), 24)
        continue
    if view == "face":
        # Fix the lens, eye line, haircut, clothes and lighting across all six.
        studio.framing(scene, 0, 1.243, 0.536, 555, 608, 0)
        studio.still(scene, output / (person + "-face.png"), 32)
        continue
    if view == "matched":
        studio.framing(scene, 0, 1.177, 0.699, 780, 830, 0.01)
        studio.still(scene, output / (person + "-matched.png"), 32)
        continue
    if collection:
        for angle, name in [(0, "face"), (1.42, "side"), (-2.87, "back")]:
            studio.framing(scene, angle, 1.202, 0.595, 536, 536, 0.02)
            studio.still(scene, output / (person + "-" + name + ".png"), 16)
        studio.framing(scene, 0, 0.74, 1.596, 466, 998, 0.09)
        studio.still(scene, output / (person + "-look.png"), 20)
        continue
    studio.framing(scene, 0.11, 0.732, 1.591, 800, 1200, 0.14)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(output / (person + "-outfit.blend")), compress=True)
    studio.still(scene, output / (person + "-outfit.png"), 32)
