"""Portrait variations on two head blocks. Work in front-elevation mm."""

from math import cos, sin, pi
from random import Random
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from surfaces import Surface, world, linear, spline
from finishes import surface


# Sculpt in the original head chart. Leave the scalp, eye axes, ear sockets,
# eyebrow seats and the central lip contact fixed for the wardrobe rig.
# Half-width offsets in mm, sampled down the cheek, jaw and chin.
CONTOURS = {
    "01": (0, 0, 2, 5, 6, 5, 3, 0),  # round, short chin
    "02": (0, 0, 2, 4, 2, 0, -1, 0),  # high cheeks, tapered lower face
    "03": (0, 0, -1, -2, -4, -3, 1, 0),  # slender oval
    "04": (0, 0, 0, 2, 6, 12, 9, 0),  # strong jaw below the beard
    "05": (0, 0, -2, -2, -3, 0, 3, 0),  # long chin, lean cheeks
}


def shape_face(who):
    # Skin, nostril ink, lip line and freckles follow one continuous field.
    # Beard hairs are projected onto the result later in sculpt().
    for obj in bpy.data.objects:
        if obj.name not in {"Head_skin", "Head_freckles"}:
            continue
        m = obj.data
        p = np.empty((len(m.vertices), 3), np.float32)
        m.vertices.foreach_get("co", p.ravel())
        x, d, z = p.T * 1000
        y = 1492 - z
        a = abs(x)

        def ease(t):
            t = np.clip(t, 0, 1)
            return t * t * (3 - 2 * t)

        def at(cx, cy, w, h):
            return np.exp(-(((a - cx) / w) ** 2) - ((y - cy) / h) ** 2) * ease((-d - 32) / 42)

        stations = [290, 321, 345, 365, 388, 408, 425, 445]
        # Overlap the cheek and jaw stations so normals stay continuous
        # even at an oblique angle or when a bright side light is used.
        weights = np.exp(-(((y[:, None] - stations) / 19.5) ** 2))
        delta = (weights @ CONTOURS[who]) / weights.sum(axis=1)
        p[:, 0] += 0.001 * delta * np.sign(x) * ease((a - 26) / 61) * ease((y - 300) / 41)
        chin, bridge, tip, nose_width, mouth, corner, cheeks = {
            "01": (-4, -0.8, -1.5, 0.05, 0.05, 0.35, 1.8),
            "02": (2, -1.1, -2, 0.08, 0.12, 1.0, 1.45),
            "03": (0, 1.0, -1, -0.08, -0.10, 0.05, -0.4),
            "04": (6, 2.8, 1, 0.13, 0.12, 1.2, -0.8),
            "05": (4, 1.7, 1.6, -0.02, -0.07, -0.2, -0.7),
        }[who]
        nose = at(4, 362, 24, 15)
        smile = at(24, 391, 27, 11)
        p[:, 0] += 0.001 * x * (nose_width * nose + mouth * smile)
        p[:, 1] -= 0.001 * (bridge * at(0, 338, 13, 22) + cheeks * at(74, 357, 27, 20))
        p[:, 2] += 0.001 * (corner * at(36, 388, 15, 9) - tip * nose - chin * ease((y - 400) / 45))
        m.vertices.foreach_set("co", p.ravel())
        m.update()
    bpy.context.view_layer.update()


def sculpt(member, maps):
    # Move every facial layer in the same continuous field, including lid rims
    # and corneal highlights. Preserve the lip contact and visual axes.
    female = member in ("02", "06")
    tone, brow, jaw, cheeks, nose, lip, slope, aperture = {
        # 02 keeps the brow gradient painted along her arch in expression.py.
        "02": ((0.394, 0.239, 0.21), None, -0.051, 0.037, 0.255, 0.142, 0.037, 0.964),
        "04": ((0.55, 0.374, 0.29), "40261b", 0.055, 0.024, 0.214, 0.083, 0.013, 0.94),
        "05": ((0.98, 1.09, 1.05), "30232a", -0.088, -0.012, -0.138, -0.077, 0.049, 0.843),
        "06": ((0.84, 0.821, 0.78), "624641", 0.024, 0.043, -0.102, -0.07, 0.062, 0.918),
    }[member]
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or not obj.name.startswith(("Head_", "Hand_", "Ear_", "Body_")):
            continue
        m = obj.data
        attr = m.color_attributes.active_color
        rgba = np.empty((len(attr.data), 4), np.float32)
        attr.data.foreach_get("color", rgba.ravel())
        if obj.name.startswith(("Head_skin", "Head_lids", "Hand_", "Ear_", "Body_")):
            rgba[:, :3] *= tone
        if obj.name == "Head_brow" and brow is not None:
            rgba[:, :3] = linear(brow)
        if obj.name.startswith("Head_"):
            p = np.empty((len(m.vertices), 3), np.float32)
            m.vertices.foreach_get("co", p.ravel())
            x, y, z = p[:, 0] * 1000, 1492 - p[:, 2] * 1000, -p[:, 1] * 1000
            a = abs(x)

            def gauss(cx, cy, w, h):
                return np.exp(-(((a - cx) / w) ** 2) - ((y - cy) / h) ** 2)

            front = np.clip((z - 39) / 35, 0, 1)
            eye = np.clip(gauss(57, 316 if female else 306, 47, 36) * 2, 0, 1) * front
            mouth = gauss(12, 393, 35, 12) * front
            p[:, 0] *= (
                1
                + jaw * gauss(83, 413, 79, 45)
                + cheeks * gauss(87, 351, 60, 38)
                + front * nose * gauss(8, 362, 24, 15)
                + lip * mouth
            )
            p[:, 1] -= (
                0.001
                * (
                    cheeks * 57 * gauss(72, 355, 42, 26)
                    + lip * 10 * mouth * (1 - np.exp(-((a / 11) ** 2)))
                    + nose * 11 * gauss(16, 362, 14, 10)
                )
                * front
            )
            p[:, 2] += 0.001 * eye * ((1 - aperture) * (y - (316 if female else 306)) + slope * (a - 57))
            if obj.name == "Head_brow" and member != "02":
                p[:, 2] += 0.001 * (
                    0.35 * (0.15 * a - 6)
                    + (y - (259 if female else 244)) * (0.31 if member == "05" else -0.08)
                )
            if obj.name == "Head_skin" and member in ("02", "04"):
                ids = (
                    np.arange(len(x))
                    if attr.domain == "POINT"
                    else np.asarray([l.vertex_index for l in m.loops])
                )
                rgba[:, 1:3] += np.stack((0.009 * mouth, 0.019 * mouth), axis=1)[ids]
            m.vertices.foreach_set("co", p.ravel())
        attr.data.foreach_set("color", rgba.ravel())
        m.update()
    if member == "04":
        beard(maps)


def beard(maps):
    # Project the trimmed outline radially from inside the jaw. The second
    # row turns underneath the chin, following the actual cheek curvature.
    root = bpy.data.objects["Head_skin"]
    cast = BVHTree.FromObject(root, bpy.context.evaluated_depsgraph_get())
    mat = surface("beard", 0.62, maps, 0.18)

    def sample(a, t):
        h = abs(a)
        y = spline(np.array([412, 414, 404, 387, 382, 363, 327, 299, 321]), h / 1.76)
        b = (y - 355) / 86 + t * (1.42 - (y - 355) / 86)
        origin = Vector(world((0, 355, 32)))
        direction = Vector((sin(a) * cos(b), -cos(a) * cos(b), -sin(b)))
        hit, n, _, _ = cast.ray_cast(origin, direction)
        if hit is None:
            hit, n, _, _ = cast.find_nearest(origin + direction * 0.13)
        q = (hit + n * (0.0001 + 0.006 * sin(t * pi) ** 0.6)) * 1000
        return Vector((q.x, 1492 - q.z, -q.y)), Vector((n.x, -n.z, -n.y))

    patch = Surface()

    def chin(u, v):
        p, n = sample((u - 0.5) * 3.52, v)
        shade = linear("43281c") * (0.72 + 0.12 * sin(207 * u))
        shade = shade.lerp(linear("a2583c"), 0.35 * max(0, 1 - 7 * v) ** 2)
        return p + n * (0.65 * sin(173 * u + v * 3)), shade

    patch.grid(142, 16, chin, closed=False, uv=lambda u, v: (u * 3, v))
    rng = Random(44)
    for i in range(93):
        a = (i / 92 - 0.5) * 3.45
        rows = []
        for j, w in enumerate((0.16, 3.5, 4, 3, 0.1)):
            p, n = sample(
                a * (1 - 0.033 * j), (0.10 * j + 0.012 + 0.012 * sin(41 * a)) * min(1, 1.7 - abs(a) * 0.65)
            )
            rows.append((*p.lerp(p + n * 4, sin(pi * j / 4)), w))
        patch.sweep(
            rows, linear(rng.choice(["40271b", "503025", "382119"])), 7, 8, uv=lambda u, v: (u * 0.25, v)
        )
    for s in (-1, 1):
        rows = []
        for x, y, w in [
            (0, 379, 2.25),
            (10, 379, 5.35),
            (23, 378, 5.82),
            (36, 378, 5.03),
            (45, 380, 3.92),
            (51, 386, 2.7),
            (59, 391, 0.2),
        ]:
            hit = cast.ray_cast(world((x * s, y, 300)), (0, 1, 0))[0]
            rows.append((s * x, y, -hit.y * 1000 + 0.3, w))
        patch.sweep(
            rows,
            lambda u, v: linear("482c20") * (0.87 + 0.19 * sin(u * 16 * pi + v)),
            16,
            32,
            uv=lambda u, v: (u * 0.52, v),
            ridges=0.042,
        )
    patch.build("Head_beard", "Head", mat)


guides = []


def guide_collection():
    """Keep design splines in the source .blend, out of the runtime GLB."""
    group = bpy.data.collections.new("Hair guides · design curves")
    bpy.context.scene.collection.children.link(group)
    group.hide_render = True
    group.hide_viewport = True
    for detail in [False, True]:
        data = bpy.data.curves.new("Breakup" if detail else "Primary sections", "CURVE")
        data.dimensions = "3D"
        data.resolution_u = 5
        data.bevel_depth = 0.001
        for rows, twist, fine in guides:
            if fine != detail:
                continue
            path = data.splines.new("BEZIER")
            path.bezier_points.add(len(rows) - 1)
            for i, (pt, row) in enumerate(zip(path.bezier_points, rows)):
                pt.co = world(row[:3])
                pt.handle_left_type = pt.handle_right_type = "AUTO"
                pt.radius = row[3]
                pt.tilt = twist * i / (len(rows) - 1)
        group.objects.link(bpy.data.objects.new(data.name, data))


def style(member, maps):
    from hair_runtime import build

    build(member, maps, guides)
