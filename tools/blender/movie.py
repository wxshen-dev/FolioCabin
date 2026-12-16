"""Encode the 600 frames captured by record.mjs with Blender's sequencer."""

from pathlib import Path

import bpy

if not bpy.app.background:
    raise RuntimeError("Run Blender in background mode.")
Path("artifacts/05").mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30
sc.frame_start = 1
sc.frame_end = 600
sc.render.resolution_x = 1280
sc.render.resolution_y = 960
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Standard"
seq = sc.sequence_editor_create()
path = Path(".cache/movie05").resolve()
seqstrip = seq.strips.new_image(
    name="FolioCabin", filepath=str(path / "0000.jpg"), channel=1, frame_start=1
)
for i in range(1, 600):
    seqstrip.elements.append(f"{i:04}.jpg")
seqstrip.frame_final_duration = 600
sc.render.image_settings.media_type = "VIDEO"
sc.render.image_settings.file_format = "FFMPEG"
sc.render.ffmpeg.format = "MPEG4"
sc.render.ffmpeg.codec = "H264"
sc.render.ffmpeg.constant_rate_factor = "HIGH"
sc.render.filepath = str(Path("artifacts/05/01-motion.mp4").resolve())
bpy.ops.render.render(animation=True)
