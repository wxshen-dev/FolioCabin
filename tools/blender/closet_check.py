"""Check all interacting garment pairs on sampled frames of the common rig."""

import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree


root = Path(__file__).resolve().parents[2]
out = root / "artifacts/10"
out.mkdir(parents=True, exist_ok=True)
if not bpy.app.background:
    raise RuntimeError("Use Blender in background mode.")


jianghu = "--jianghu" in sys.argv

def check(label, source=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(source or root / ".cache/10" / (label + ".glb")))
    objects = bpy.data.objects
    arm = objects["FolioCabin"]
    names = [o.name for o in objects if o.type == "MESH"]
    anim = []
    for obj in [*objects, *bpy.data.shape_keys]:
        data = obj.animation_data
        if data and data.nla_tracks:
            anim.append(data)
            data.action = None
            for track in data.nla_tracks:
                track.mute = True
                strip = track.strips[0]
                strip.frame_start_ui = {"Seated": 1, "Idle": 61, "Typing": 241, "Drink": 391, "Greeting": 601}[
                    strip.action.name
                ]
                strip.extrapolation = "NOTHING"
                strip.blend_type = "REPLACE"
    for keys in bpy.data.shape_keys:
        for k in keys.key_blocks:
            k.value = 0
    arm.data.pose_position = "REST"
    scene.frame_set(1)
    # All armature children use the same bind space. Use fully evaluated
    # vertices, including corrective plait shapes and animated finger weights.
    hair = [x for x in names if x.startswith("Hair_")]
    if source:
        assert len(hair) >= 2, hair
    shirts = [x for x in names if x.startswith("Top_") and x != "Top_cloudpin"]
    if jianghu:
        assert "Top_fabric" in shirts, shirts
    desk = [x for x in names if x.startswith("WritingDesk_")]
    chair = [x for x in names if x.startswith("Chair_")]
    assert desk and chair and "Seat_594856" in names
    # Blender may put the skinned morph on a sibling of the named empty.
    (bottom,) = [
        n for n in names if objects[n].data.shape_keys and "SeatFit" in objects[n].data.shape_keys.key_blocks
    ]
    hits = defaultdict(list)
    totals = defaultdict(int)
    palms = {}
    for hand in ("Hand_L", "Hand_R"):
        m = objects[hand].data
        # The buried end of each wrist is intentionally inside the ribbing.
        palms[hand] = {p.index for p in m.polygons if p.center.z < 0.576}
        assert len(palms[hand]) > 1000

    static = {*desk, *chair, "Seat_594856"}
    furniture_trees = {}

    def sample(frame):
        dg = bpy.context.evaluated_depsgraph_get()
        moving_trees = {}

        def tree(name):
            cache = furniture_trees if name in static else moving_trees
            if name not in cache:
                cache[name] = BVHTree.FromObject(objects[name], dg)
            return cache[name]

        def pair(x, y):
            rows = tree(x).overlap(tree(y))
            if y in palms:
                rows = [r for r in rows if r[1] in palms[y]]
            if rows:
                hits[x + "/" + y].append(frame)
            totals[x + "/" + y] += 1

        fit = objects[bottom].data.shape_keys.key_blocks["SeatFit"].value
        assert abs(fit - float(bool(frame))) < 1e-4, (label, frame, fit)
        if frame:
            for part in ("Chair_e9dbea", "Chair_967d87"):
                for h in hair:
                    pair(part, h)
            for part in desk:
                for sleeve in shirts:
                    pair(part, sleeve)
                for hand in palms:
                    pair(part, hand)
                if frame == 1:
                    pair(part, bottom)
            for part in [*chair, "Seat_594856"]:
                for sleeve in shirts:
                    pair(part, sleeve)
                if frame == 1:
                    for shoe in [n for n in names if n.startswith("Shoes_")]:
                        pair(part, shoe)
        if frame in (0, 1, 61, 241, 391, 499, 600):
            for shoe in [n for n in names if n.startswith("Shoes_")]:
                pair(shoe, bottom)
        for top in shirts:
            for h in hair:
                pair(top, h)
            if top == "Top_fabric" or jianghu:
                for hand in palms:
                    pair(top, hand)
        for h in hair:
            if source or h.startswith(("Hair_plait", "Hair_band", "Hair_tassel")):
                for hand in palms:
                    pair(h, hand)

    sample(0)
    arm.data.pose_position = "POSE"
    for data in anim:
        for track in data.nla_tracks:
            track.mute = False
    scene.frame_start, scene.frame_end = 1, 600
    for name, f in [("Seated", 1), ("Idle", 61), ("Typing", 241), ("Drink", 391)]:
        scene.timeline_markers.new(name, frame=f)
    # Include all contact events and the manoeuvres near the hood.
    times = sorted(
        {
            1,
            61,
            241,
            391,
            600,
            *range(61, 391, 6),
            *range(391, 601, 3),
            *(241 + 13 + i * 7 + int(i % 3 == 2) for i in range(17)),
        }
    )
    if jianghu:
        times = sorted(set(times) | set(range(241,391)) | set(range(601,718)))
    for f in times:
        scene.frame_set(f)
        sample(f)
    print("FIT", label, len(times) + 1, {k: (min(v), max(v), len(v)) for k, v in hits.items()}, flush=True)
    return {"look": label, "samples": len(times) + 1, "pairs": len(totals), "hits": dict(hits)}


if jianghu:
    out = root / 'artifacts/11/jianghu'
    reports = [check(s, root / '.cache/jianghu' / (s + '-wave.glb')) for s in ['05','06']]
elif "--tea" in sys.argv:
    out = out / "tea"
    reports = [check("06-tea", out / "06-desk.glb")]
else:
    cases = json.loads((root / ".cache/10/looks.json").read_text())
    assert len(cases) == len(set(cases)) == 112
    reports = [check(case) for case in cases]
(out / "fit.json").write_text(json.dumps(reports, indent=2))
if any(r["hits"] for r in reports):
    raise ValueError(f"See {out}/fit.json")
