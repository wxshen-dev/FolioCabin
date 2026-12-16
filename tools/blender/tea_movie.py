"""Encode the captured WebGL sessions in order using the Blender sequencer."""

import sys

from pathlib import Path

import bpy

if not bpy.app.background:
    raise RuntimeError("Run Blender in background mode.")
if "--jianghu" in sys.argv:
    shots = [(Path(f".cache/jianghu-roll/{i:02}"), 166) for i in [6, 5]]
    output = Path("artifacts/11/jianghu/jianghu.mp4")
elif "--portraits" in sys.argv:
    shots = [(Path(f".cache/portrait-roll/{i:02}"), 166) for i in range(1, 7)]
    output = Path("artifacts/10.5/portraits.mp4")
else:
    shots = [(Path(".cache/tea-frames"), 888)]
    output = Path("artifacts/10/tea/06-in-study.mp4")
output.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30
sc.frame_start = 1
sc.frame_end = sum(length for _, length in shots)
sc.render.resolution_x = 1440
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Standard"
seq = sc.sequence_editor_create()
start = 1
for folder, count in shots:
    frames = [folder.resolve() / f"{i:04}.jpg" for i in range(count)]
    if any(not f.is_file() for f in frames):
        raise FileNotFoundError(f"Incomplete capture in {folder}")
    strip = seq.strips.new_image(name=folder.name, filepath=str(frames[0]), channel=1, frame_start=start)
    for frame in frames[1:]:
        strip.elements.append(frame.name)
    strip.frame_final_duration = count
    start += count
sc.render.image_settings.media_type = "VIDEO"
sc.render.image_settings.file_format = "FFMPEG"
sc.render.ffmpeg.format = "MPEG4"
sc.render.ffmpeg.codec = "H264"
sc.render.ffmpeg.constant_rate_factor = "HIGH"
sc.render.filepath = str(output.resolve())
bpy.ops.render.render(animation=True)
