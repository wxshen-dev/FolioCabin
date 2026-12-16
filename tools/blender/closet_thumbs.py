"""Isolated, transparent product photographs of the wardrobe."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio

if not bpy.app.background:
    raise RuntimeError("Use Blender in background mode.")
root = Path(__file__).resolve().parents[2]
out = root / "assets/wardrobe/thumbs"
out.mkdir(parents=True, exist_ok=True)
portrait = "01" if "--01" in sys.argv else "03"
orbit = "--09" in sys.argv
member = next((s[-2:] for s in sys.argv if s.startswith("--member=")), None)
collection = {
    "02": ("bomber", "cargo", "runners"),
    "04": ("worker", "indigo", "boots"),
    "05": ("cardigan", "pleats", "hightops"),
    "06": ("stripe", None, None),
}
ink = "--inkwear" in sys.argv
if ink:
    collection = {"05": ("bamboo", "slate", "linen"), "06": ("plum", "pearl", "petal")}
for person, top, bottom, shoes in (
    [(member, *collection[member])]
    if member
    else [("01", "hoodie", "wide", "canvas")]
    if orbit
    else [
        ("01", "hoodie", "joggers", "trainers"),
        ("03", "cable", "denim", "loafers"),
    ]
):
    if ("--portrait-only" in sys.argv or "--tops" in sys.argv) and person != (member or portrait):
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(
        filepath=str(
            root
            / (
                f".cache/ink-{member}/character.glb"
                if ink
                else f".cache/10-{member}/character.glb"
                if member
                else ".cache/09-base/character.glb"
                if orbit
                else f"assets/characters/{person}/character.glb"
            )
        )
    )
    scene = studio.setup()
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    for key, prefix, y, size, angle, tilt, depth in [
        (person, ("Hair_", "Ear_", "Head_"), 1.256, 0.482, -0.22, 0.07, 0),
        (top, ("Top_",), 0.831, 0.598, -0.21, 0.35, 0),
        (bottom, ("Bottom_",), 0.404, 0.553, 0.24, 0.19, 0),
        (shoes, ("Shoes_",), 0.083, 0.434, -0.7, 1.42, 0.041),
    ]:
        if "--tops" in sys.argv and key != top:
            continue
        if not key or (ink and key == person):
            continue
        if orbit and key not in (bottom, shoes):
            continue
        if "--portrait-only" in sys.argv and key != (member or portrait):
            continue
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                obj.hide_render = not obj.name.startswith(prefix)
        studio.framing(scene, angle, 0, size, 288, 288, tilt)
        scene.camera.location += Vector((0, -depth, y))
        studio.still(scene, out / (key + ".png"), 20)
