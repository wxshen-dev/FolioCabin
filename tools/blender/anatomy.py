"""Reusable static character components. Local axes in mm: out, down, forward."""

from math import cos, exp, pi, sin, sqrt, tau

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from surfaces import linear


class Cage:
    """A closed surface with shared indices, mirrored before normal calculation."""

    def __init__(self, side, tone, scale):
        self.sign = {"L": 1, "R": -1}[side]
        self.skin = linear(tone)
        self.unit = 0.001 * scale
        self.verts, self.faces, self.colors = [], [], []
        self.groups = {}

    def add(self, p, tint=(1, 1, 1)):
        x, y, z = p
        self.verts.append((x * self.sign * self.unit, -z * self.unit, -y * self.unit))
        self.colors.append((*(a * b for a, b in zip(self.skin, tint)), 1.0))
        return len(self.verts) - 1

    def bridge(self, a, b, skip=()):
        assert len(a) == len(b)
        for i in range(len(a)):
            if i not in skip:
                j = (i + 1) % len(a)
                self.faces.append((a[i], a[j], b[j], b[i]))

    def finish(self, name, material, levels):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        assert all(e.is_manifold for e in bm.edges), name
        assert len(bm.verts) - len(bm.edges) + len(bm.faces) == 2, name
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        if bm.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.polygons.foreach_set("use_smooth", np.ones(len(self.faces), dtype=bool))
        color = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
        color.data.foreach_set("color", np.asarray(self.colors, dtype=np.float32).ravel())
        mesh.materials.append(material)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        for label, indices in self.groups.items():
            obj.vertex_groups.new(name=label).add(indices, 1.0, "REPLACE")
        if levels:
            sub = obj.modifiers.new("Soft contour", "SUBSURF")
            sub.levels = sub.render_levels = levels
            sub.show_only_control_edges = True
        return obj


# Finger paths from the metacarpals to the pads. Each row is
# (out, down, forward, knuckle depth radius, lateral radius), relative to wrist.
DIGITS = {
    "Little": [
        (6, 71, -34, 13.1, 11.1),
        (4, 81, -35, 11.6, 10.6),
        (1, 91, -35, 10.6, 10.3),
        (-5, 99, -34, 10, 9.8),
        (-12, 105, -33, 9.8, 9.4),
        (-18, 108, -32, 9, 9.1),
        (-26, 109, -31, 5.6, 5.8),
    ],
    "Ring": [
        (11, 75, -12, 13.7, 11.9),
        (9, 87, -12, 13.3, 11.8),
        (6, 100, -12, 12.1, 11.7),
        (-1, 110, -12, 11.3, 11.1),
        (-10, 117, -12, 10.9, 10.4),
        (-18, 121, -12, 10, 10.1),
        (-26, 124, -12, 6.2, 6.3),
    ],
    "Middle": [
        (11, 78, 11, 14.3, 12.25),
        (10, 92, 11, 13.3, 12.4),
        (8, 105, 11, 12.7, 12.1),
        (2, 117, 11, 11.7, 11.9),
        (-6, 126, 12, 11.2, 11.6),
        (-14, 131, 13, 10.8, 11),
        (-21, 135, 14, 6.4, 6.4),
    ],
    "Index": [
        (9, 77, 35, 14.1, 12.45),
        (8, 91, 35.5, 13.1, 12.6),
        (6, 102, 35, 12.5, 12),
        (2, 112, 35, 11.7, 11.8),
        (-4, 120, 35, 11.6, 11.4),
        (-10, 125, 35, 10.7, 11),
        (-16, 129, 35, 6.4, 6.4),
    ],
    "Thumb": [
        (-13, 42, 45, 19, 16),
        (-16, 55, 50, 16.6, 15.7),
        (-18.5, 65, 53, 13.8, 13.6),
        (-21.4, 75, 54.5, 13.55, 13.15),
        (-24.6, 87, 54, 12.2, 12.5),
        (-26.4, 96, 52.4, 11.4, 11.5),
        (-26.9, 101.5, 51.25, 6, 6.2),
    ],
}


def hand(side, material, tone, scale=1.0, turn=0.205):
    """One continuous, wrist-centred hand. Side is anatomical L/R, facing +Z in glTF."""
    skin = Cage(side, tone, scale)

    def place(p, tint=(1, 1, 1)):
        x, y, z = p
        return skin.add((x * cos(turn) - z * sin(turn), y, z * cos(turn) + x * sin(turn)), tint)

    # Four points across the radial edge of each palm section, from back
    # to palm. The thenar pad starts at the wrist and tapers into the web.
    radial = {
        7: [(12, 7, 33), (-4, 7, 39), (-19, 7, 34), (-26.5, 7, 24)],
        19: [(11, 19, 39), (-6, 18, 45), (-26, 19, 38), (-30, 19, 25)],
        35: [(12, 34, 42), None, (-29, 35, 34), (-30, 35, 24)],
        50: [(9, 51, 43), (-6, 54, 40), (-20, 50, 31), (-25, 50, 23)],
        58: [(12, 57, 43), (1, 58, 43), (-8, 58, 37), (-13, 58, 28)],
    }
    rings = []
    for y, width, depth, offset, spread in [
        (-19, 32, 27, 0, 0),
        (7, 37, 30, 1, 0.1),
        (19, 40, 30, 2, 0.2),
        (35, 44, 28, 3, 0.46),
        (50, 46, 24, 5, 0.71),
        (58, 46, 20, 6, 0.9),
        (66, 46, 17, 7, 1),
    ]:

        def band(i, dorsal, width=width, depth=depth, y=y, offset=offset, spread=spread):
            a = (i - 4) / 4
            shape = sqrt(max(0, 1 - 0.95 * a * a))
            z = width * a * (0.94 - 0.015 * spread)
            fan = -(8 * max(0, -a) ** 2 + 3 * max(0, a) ** 2) * spread**2
            # A soft arch across the back of the hand. The finger bases
            # share valleys between knuckles rather than a flat cut.
            ridge = spread**4 * (2.8 if i % 2 else -2.6)
            taper = 1 - (0.43 - 0.18 * spread) * a * a
            thick = depth * ((1 - spread) * shape + spread * taper) + ridge
            center = offset + spread * (4 - 6 * a * a)
            x = center + (thick if dorsal else -thick)
            if not dorsal:
                x -= 5 * exp(-(((y - 36) / 19) ** 2) - ((a - 0.62) / 0.52) ** 2)
            return (x, y + fan, z)

        back = [band(i, True) for i in range(9)]
        palm = [band(i, False) for i in range(8, -1, -1)]
        index_edge = (offset - 1, y - 3 * spread**2, width * (1.04 - 0.086 * spread))
        pinky_edge = (offset - 2, y - 8 * spread**2, -width * 1.04)
        points = back + [index_edge] + palm + [pinky_edge]
        if y in radial:
            points[8:12] = radial[y]
        ring = [
            None if p is None else place(p, (1, 0.97, 0.97) if 10 <= i <= 18 else (1, 1, 1))
            for i, p in enumerate(points)
        ]
        if rings:
            # Skip two full strips. No loose or hidden vertices inside the hand.
            skin.bridge(rings[-1], ring, (8, 9) if y in (35, 50) else ())
        else:
            skin.faces.append(tuple(ring))
            skin.groups["Wrist"] = ring
        rings.append(ring)
    # The last palm section is also the first row of all four finger webs.
    outer, right, inner, left = ring[:9], ring[9], ring[18:9:-1], ring[-1]
    bridges = [left] + [place((x, y, z)) for x, y, z in [(9, 66, -23), (12, 68, 0), (10, 68, 22)]] + [right]
    for i, name in enumerate(("Little", "Ring", "Middle", "Index")):
        a = i * 2
        root = outer[a : a + 3] + [bridges[i + 1]] + inner[a : a + 3][::-1] + [bridges[i]]
        _digit(skin, place, root, name)
    top, mid, low = rings[2:5]
    root = top[8:11] + [mid[10]] + low[8:11][::-1] + [mid[8]]
    _digit(skin, place, root, "Thumb")

    return skin.finish("Hand_" + side, material, 2)


# First thumb section fans across the palm. Its upper half blends into the
# wrist and its lower half meets the index finger at the web.
THENAR = [
    (4, 31, 50),
    (-12, 29, 54),
    (-26, 29, 47),
    (-31.5, 40, 42),
    (-27, 51, 37),
    (-13, 57, 40),
    (-2, 55, 46),
    (6, 43, 49),
]


def _digit(skin, place, root, name):
    rows = DIGITS[name]

    previous = root
    indices = []
    nail_frame = None
    for j, (x, y, z, depth, width) in enumerate(rows):
        start = Vector(rows[max(0, j - 1)][:3])
        end = Vector(rows[min(len(rows) - 1, j + 1)][:3])
        tangent = (end - start).normalized()
        across = Vector((tangent.y, -tangent.x, 0)).normalized()
        if name == "Thumb":
            across = Vector((1, 0, 0))
            across = (across - tangent * across.dot(tangent)).normalized()
        forward = across.cross(tangent).normalized()
        ring = []
        for i in range(8):
            # Thumb faces forward, other nails face the back of the hand.
            a = (i + (1 if name == "Thumb" else -1)) * tau / 8
            p = Vector((x, y, z)) + across * (depth * cos(a)) + forward * (width * sin(a))
            if name == "Thumb" and j == 0:
                p = THENAR[i]
            pad = j / (len(rows) - 1)
            tint = (1, 1 - 0.19 * pad, 1 - 0.146 * pad)
            if i == 1 and j in (4, 5):
                if name == "Thumb" and j == 4:
                    nail_frame = (Vector((x, y, z)), across, tangent, forward, width)
                    tint = (1, 1.055, 1.24)
                    p += forward * 0.5
                elif name != "Thumb":
                    tint = (1, 1.29, 1.48)
            ring.append(place(p, tint))
        skin.bridge(previous, ring, (0, 1) if name == "Thumb" and j in (4, 5) else ())
        indices.extend(ring)
        previous = ring
    skin.faces.append(tuple(previous))
    if name == "Thumb":
        # Attach the nail to the distal phalanx in its own tilted frame.
        center, side, axis, normal, radius = nail_frame
        a, b, c = [indices[j * 8 : j * 8 + 3] for j in (3, 4, 5)]
        border = a + [b[2]] + c[::-1] + [b[0]]
        for scale, relief, tint in [(1.09, -0.35, (1, 0.75, 0.75)), (0.92, 0.25, (1, 1, 1.14))]:
            rim = []
            for dx, dy in [(5, -6), (0, -7), (-5, -6), (-6.6, 0), (-5, 6), (0, 7), (5, 6), (6.6, 0)]:
                x, y = dx * scale, dy * scale
                z = radius - 0.042 * x * x - 0.014 * y * y + relief
                rim.append(place(center + side * x + axis * y + normal * z, tint))
            skin.bridge(border, rim)
            indices.extend(rim)
            border = rim
        for i in range(0, 8, 2):
            skin.faces.append((rim[i - 1], rim[i], rim[i + 1], b[1]))
    skin.groups[name] = indices


def ear(side, material, tone, scale=1.0):
    """Rounded helix, shallow concha, fading inner fold and soft lobe in one shell."""
    skin = Cage(side, tone, scale)

    def point(x, y, z, front):
        # Tilt the tip away from the lobe, wrap the outer edge back around the head.
        width = 31 * (1 - 0.075 * y)
        dx, dy = width * x - 11 * y, 46 * y + 4 * x

        def g(cx, cy, w, h):
            return exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2)

        r = sqrt(x * x + y * y)
        bowl = g(-0.065, 0.03, 0.44, 0.49)
        fold = exp(-(((r - 0.738) / 0.184) ** 2)) * (1 - 0.87 * g(0.02, 0.64, 0.88, 0.52))
        depth = 15.5 * z - 0.495 * dx
        if front:
            inner = sqrt((x + 0.08) ** 2 + ((y + 0.02) * 0.91) ** 2)
            ridge = exp(-(((inner - 0.426) / 0.146) ** 2)) * g(0.29, -0.098, 0.48, 0.64)
            depth += 10.3 * fold - 13.8 * bowl + 5.8 * ridge
            depth += 9.6 * g(-0.26, 0.18, 0.195, 0.21) + 4 * g(-0.035, 0.66, 0.6, 0.38)
        pink = 0.32 + (0.68 * bowl + 0.10 * g(0, 0.7, 0.75, 0.5) - 0.24 * fold if front else 0)
        return skin.add((dx, dy, depth), (1 - 0.105 * pink, 1 - 0.58 * pink, 1 - 0.53 * pink))

    n = 44
    back = point(0, 0, -1, False)
    ring = None
    angles = [-1.39, -1.08, -0.78, -0.53, -0.26, 0] + [i * pi / 36 for i in range(1, 18)]
    for angle in angles:
        r = cos(angle)
        row = [point(r * cos(tau * i / n), r * sin(tau * i / n), sin(angle), angle > 0) for i in range(n)]
        if ring:
            skin.bridge(ring, row)
        else:
            skin.faces.extend((back, row[i], row[(i + 1) % n]) for i in range(n))
        ring = row
    front = point(0, 0, 1, True)
    skin.faces.extend((front, ring[i], ring[(i + 1) % n]) for i in range(n))
    return skin.finish("Ear_" + side, material, 0)


def check_fit(hand_obj, ear_obj, bottom):
    """Test the final subdivision, including the webbing hidden by the thumb."""
    graph = bpy.context.evaluated_depsgraph_get()

    def tree(obj, check_self):
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.data
        mesh.calc_loop_triangles()
        tris = [t.vertices[:] for t in mesh.loop_triangles]
        bvh = BVHTree.FromPolygons(
            [evaluated.matrix_world @ p.co for p in mesh.vertices], tris, all_triangles=True
        )
        if check_self:
            for a, b in bvh.overlap(bvh):
                if a < b and not set(tris[a]).intersection(tris[b]):
                    raise ValueError(f"{obj.name} intersects itself at triangles {a} and {b}")
        return bvh

    tree(ear_obj, True)
    if tree(hand_obj, True).overlap(tree(bottom, False)):
        raise ValueError(f"{hand_obj.name} intersects trousers")
