"""Build in a fresh background scene, preserving the artist's interactive file."""

import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
import anatomy
import braid
import expression
import finishes
import portrait_finish
import portraits
from head_fit import position_head
import jacket
import studio
import waves
from surfaces import pattern_uv, world

root = Path(__file__).resolve().parents[2]
is_braid = "--03" in sys.argv
tea = "--tea" in sys.argv
orbit = "--09" in sys.argv
member = next((s[-2:] for s in sys.argv if s.startswith("--member=")), None)
cache = root / (".cache/09-base" if orbit else ".cache/03-base" if is_braid else ".cache/01-base")
output = root / ("artifacts/09" if orbit else "artifacts/06" if is_braid else "artifacts/01")
if member:
    cache, output = root / f".cache/10-{member}", root / "artifacts/10"
if tea:
    cache = root / ".cache/06-tea"
if "--inkwear" in sys.argv:
    cache, output = root / f".cache/ink-{member}", root / "artifacts/11/tailoring"
output.mkdir(parents=True, exist_ok=True)
if not bpy.app.background:
    raise RuntimeError("Run the builder with Blender --background in a fresh process.")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(cache / "character.glb"))
skin = finishes.surface("skin", 0.62, specular=0.32)
export_settings = {
    "export_format": "GLB",
    "export_animations": False,
    "export_apply": True,
    "export_vertex_color": "ACTIVE",
    "export_tangents": True,
}
draft = "draft" in sys.argv
bpy.ops.object.select_all(action="DESELECT")
for side, sign in [("L", 1), ("R", -1)]:
    hand = anatomy.hand(side, skin, "ffc195" if is_braid else "ffb682", turn=0.14)
    if not draft:
        # Export before fitting the wrist. Room and outfit shadows stay out of the library.
        hand.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=str(cache / (hand.name + ".glb")), use_selection=True, **export_settings
        )
        hand.select_set(False)
    hand.parent = bpy.data.objects["Body"]
    hand.location = world((sign * 205, 885, 25))
    ear = anatomy.ear(side, skin, "ffad74" if is_braid else "ffb884", 0.788 if is_braid else 1)
    ear.parent = bpy.data.objects["Head"]
    ear.location = world((sign * 126, 298, 8) if is_braid else (sign * 136, 322, -3))
    anatomy.check_fit(hand, ear, bpy.data.objects["Bottom_fabric"])
who = member or ("03" if is_braid else "01")
polish = not orbit and who in portrait_finish.PROFILES
maps = portrait_finish.fibre_maps(who) if polish else finishes.strands(is_braid)
if not member:
    if is_braid:
        braid.style(maps)
        braid.freckles()
    else:
        waves.style(maps, groom=polish)
expression.sculpt(maps, is_braid, tea=tea, who=who if polish else None)
if polish:
    portraits.shape_face(who)
if member:
    portraits.sculpt(member, maps)
if is_braid:
    # The face details share their own chart. Place the assembled face above
    # the collar once, including the lids and freckles fitted to the skin.
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.name.startswith("Head_"):
            obj.data.transform(Matrix.Translation((0, 0, 0.040)))
        elif obj.type == "MESH" and obj.name.startswith("Hair_"):
            # Lower the roots with the head. Keep the ends clear of the
            # shoulders and leave the braid tie at chest height.
            for vertex in obj.data.vertices:
                t = min(1.0, max(0.0, (vertex.co.z - 1.097) / 0.108))
                vertex.co.z -= 0.016 * t * t * (3 - 2 * t)
            obj.data.update()
if tea:
    from tea import portrait

    portrait(portraits.guides)
elif member:
    portraits.style(member, maps)
if polish:
    portrait_finish.finish(who)
if is_braid:
    position_head(member or "03")
weave = finishes.yarn()
cloth = finishes.surface("fabric", 0.81, weave, 0.29)
if not is_braid and not member:
    jacket.drape(cloth)
for name in ["Top_fabric", "Bottom_fabric"] + (
    ["Shoes_fabric"] if bpy.data.objects.get("Shoes_fabric") else []
):
    pattern_uv(bpy.data.objects[name].data)

if not draft:
    bpy.ops.export_scene.gltf(filepath=str(cache / "refined.glb"), **export_settings)
scene = studio.setup()
if draft:
    scene.cycles.use_denoising = True
    if "anatomy" in sys.argv:
        studio.details(scene, cache, 12)
        sys.exit(0)
    studio.framing(scene, 0, 1.232, 0.56, 550, 570)
    studio.still(scene, cache / "test.png", 14)
    if member:
        for angle, name in [(1.32, "side"), (-2.83, "back")]:
            studio.framing(scene, angle, 1.232, 0.56, 428, 428, 0.08)
            studio.still(scene, cache / (name + ".png"), 8)
    if "whole" in sys.argv:
        studio.framing(scene, 0, 0.731, 1.558, 832, 1248, 0.14)
        studio.still(scene, cache / "whole.png", 32)
    if "sides" in sys.argv:
        for angle, name in [(0.72, "oblique"), (-1.57, "profile"), (2.8, "rear")]:
            studio.framing(scene, angle, 1.19, 0.65, 630, 720, 0.16)
            studio.still(scene, cache / (name + ".png"), 8)
else:
    if member:
        portraits.guide_collection()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(
            output
            / (
                ("06-tea.blend" if tea else f"{member}-studio.blend")
                if member
                else "09-outfit.blend"
                if orbit
                else "03-studio.blend"
                if is_braid
                else "01-studio.blend"
            )
        ),
        compress=True,
    )
