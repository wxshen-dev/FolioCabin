"""Secondary forms sculpted on the stage-10 clay heads.

Control points in millimetres use the project's front elevation. Each lock
keeps a closed mesh and an editable centreline. Grooves turn with the section,
including on the hidden side of a bend. No hair textures are needed for review.
"""

from math import cos, sin, pi, tau
from random import Random
import bpy
import numpy as np
from mathutils import Vector
from surfaces import Surface, world


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def loft(control, t):
    """Cubic interpolation on a whole bank of key sections at once."""
    data = np.asarray(control, dtype=float)
    s = t * (len(data) - 1)
    i = np.minimum(np.floor(s).astype(int), len(data) - 2)
    f = (s - i).reshape((-1,) + (1,) * (data.ndim - 1))
    a, b, c, d = data[np.maximum(i - 1, 0)], data[i], data[i + 1], data[np.minimum(i + 2, len(data) - 1)]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def normalized(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1.0e-9)


def groove(phase):
    return 0.48 * np.cos(phase) - 0.56 * ((0.5 - 0.5 * np.cos(phase)) ** 4)


class Hair:
    def __init__(self, material):
        self.mat = material
        self.root = bpy.data.objects.new("Hair", None)
        bpy.context.scene.collection.objects.link(self.root)
        self.paths = bpy.data.collections.new("Hair guides · design curves")
        self.paths.hide_viewport = self.paths.hide_render = True
        bpy.context.scene.collection.children.link(self.paths)

    def foundation(self, scalp, width):
        scalp.build("Hair_foundation", "Hair", self.mat)

    def guide(self, name, rows, roll=0):
        data = bpy.data.curves.new(name + " · path", "CURVE")
        data.dimensions = "3D"
        data.bevel_depth = 0.0008
        path = data.splines.new("BEZIER")
        path.bezier_points.add(len(rows) - 1)
        for i, (p, row) in enumerate(zip(path.bezier_points, rows)):
            p.co = world(row[:3])
            p.handle_left_type = p.handle_right_type = "AUTO"
            p.radius = row[3] if len(row) > 3 else 2.0
            p.tilt = roll * i / (len(rows) - 1)
        obj = bpy.data.objects.new(data.name, data)
        obj.parent = self.root
        self.paths.objects.link(obj)

    def store(self, name, xyz):
        # Circumferential loops are closed. Tiny terminal loops are capped.
        m, n = xyz.shape[:2]
        coords = xyz.reshape((-1, 3))[:, [0, 2, 1]].copy()
        coords[:, 1] *= -1
        coords[:, 2] = 1492 - coords[:, 2]
        first = np.arange((m - 1) * n)
        second = first + 1 - (first % n == n - 1) * n
        faces = np.stack([first, second, second + n, first + n], axis=1)
        # A tight return may fold one face back at the inside of the bend.
        # Determine winding from the volume of the entire tube, with ends.
        ends = np.arange(n)
        triangles = np.concatenate(
            [
                faces[:, [0, 1, 2]],
                faces[:, [0, 2, 3]],
                np.stack([ends[1:-1] * 0, ends[2:], ends[1:-1]], 1),
                (m - 1) * n + np.stack([ends[1:-1] * 0, ends[1:-1], ends[2:]], 1),
            ]
        )
        p, q, r = (coords[triangles[:, j]] for j in range(3))
        reverse = np.sum(p * np.cross(q, r)) < 0
        if reverse:
            faces = faces[:, ::-1]
            ends = ends[::-1]
        mesh = bpy.data.meshes.new("Hair_" + name)
        mesh.from_pydata(
            (coords * 0.001).tolist(),
            [],
            faces.tolist() + [ends[::-1].tolist(), (ends + (m - 1) * n).tolist()],
        )
        mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
        mesh.materials.append(self.mat)
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        obj.parent = self.root
        bpy.context.scene.collection.objects.link(obj)
        return obj

    def strand(self, name, rows, flat=0.69, roll=0, guide=(0, 0, 1), rake=0.07, flutes=8, pitch=0):
        r = max(i[3] for i in rows)
        n = 48 if r >= 14 else 28 if r > 5 else 12
        t = np.linspace(0, 1, (len(rows) - 1) * (13 if pitch else 8) + 1)
        path = loft(rows, t)
        direction = normalized(np.gradient(path[:, :3], axis=0))
        normals = []
        normal = Vector(guide)
        previous = None
        for v in direction:
            tangent = Vector(v)
            if previous is not None:
                normal = previous.rotation_difference(tangent) @ normal
            side = tangent.cross(normal).normalized()
            normal = side.cross(tangent).normalized()
            normals.append(normal[:])
            previous = tangent
        normal = np.asarray(normals)
        side = np.cross(direction, normal)
        a = np.arange(n)[None, :] * tau / n
        length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path[:, :3], axis=0), axis=1))][:, None]
        phase = roll * (t[:, None] - 0.23)
        if pitch:
            phase = phase + tau * length / pitch + 0.39 * np.sin(7 * t[:, None] + roll)
        # Tilt the two axes and rotate the surface relief with them.
        q = 1 + rake * (
            groove(flutes * a + 0.8 * np.sin(a * 3 + t[:, None] * 3))
            + 0.46 * groove((flutes + 5) * a + 4 * t[:, None])
        )
        radius = np.maximum(path[:, 3:4], 0.08)
        if pitch:
            q *= 0.96 + 0.083 * groove(3 * a)
        x = radius * q * (np.sin(a) * np.cos(phase) - np.cos(a) * flat * np.sin(phase))
        z = radius * q * (np.sin(a) * np.sin(phase) + np.cos(a) * flat * np.cos(phase))
        xyz = path[:, None, :3] + x[:, :, None] * side[:, None, :] + z[:, :, None] * normal[:, None, :]
        if pitch:
            # Two overlapping, separately shaded turns make the coil readable
            # all the way around. The centreline is the axis of both halves.
            for k, sign in enumerate((1, -1)):
                p = path[:, None, :3]
                offset = (radius * 0.34 * sign)[:, :, None] * (
                    normal[:, None, :] * np.cos(phase)[:, :, None]
                    - side[:, None, :] * np.sin(phase)[:, :, None]
                )
                obj = self.store(
                    name + (" · A" if k == 0 else " · B"), p + offset + (xyz - p) * (0.74 - 0.044 * k)
                )
        else:
            obj = self.store(name, xyz)
        self.guide("Hair_" + name, rows, roll)
        return obj

    def curtain(self, name, rails, thickness, sections, orientation, seed=11, ends=1):
        """A continuous ribbon bank bounded by the art-directed rails.
        The same parameter controls the channel cut and the split at the hem.
        """
        t = np.linspace(0, 1, (len(rails[0]) - 1) * 12 + 1)
        width = sections * 18
        u = np.linspace(0, 1, width)
        a = loft(np.transpose(rails, (1, 0, 2)), t)
        p = loft(np.swapaxes(a, 0, 1), u).transpose(1, 0, 2)
        n = normalized(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
        if n[len(t) // 2, width // 2] @ orientation < 0:
            n = -n
        j = u[None, :]
        f = t[:, None]
        # Offset the broad and fine channels so the fringe never reads as a comb.
        field = sections * j + 0.23 * np.sin(11 * j + 1.6 * f + seed) + 0.15 * np.sin(18 * j + 2.6 * f)
        channel = (0.5 + 0.5 * np.cos(tau * field)) ** 8
        subtone = groove(tau * (field * 3 + 0.09 * np.sin(14 * j + f * 4)))
        hem = smooth((f - 0.86) / 0.14)
        p[:, :, 1] -= ends * hem * (4.9 * channel + 2.45 * np.cos(field * 3.8) + 1.68 * np.sin(field * 8.2))
        thick = np.maximum(0.24, loft(np.asarray(thickness)[:, None], t))
        amount = thick * (0.89 - 0.21 * channel + 0.055 * subtone + 0.091 * groove(tau * field + pi))
        p += n * (np.minimum(1, thick / 4) * (0.54 * subtone - 1.06 * channel))[:, :, None]
        amount *= 0.09 + 0.91 * np.sqrt(np.maximum(0, 1 - (2 * j - 1) ** 18))
        obj = self.store(
            name, np.concatenate([p + n * amount[:, :, None], (p - n * amount[:, :, None])[:, ::-1]], axis=1)
        )
        for i, path in enumerate(rails):
            self.guide(obj.name + " · " + str(i + 1), path)
        return obj


def bob(h):
    # 06. A bevelled underlayer holds the shadow behind the ear. Both panels
    # start on the same curved part and meet under the occipital ridge.
    def volume(u, v):
        a = tau * u
        end = 1.14 + 1.12 * smooth((0.82 - cos(a)) / 0.92) + 0.28 * max(0, -cos(a))
        b = 0.003 + end * v
        r = 1 - 0.175 * v**22
        return (125 * r * sin(a) * sin(b), 223 - 162 * cos(b), -18 + 148 * r * cos(a) * sin(b)), (1, 1, 1)

    scalp = Surface()
    scalp.grid(112, 51, volume)
    h.foundation(scalp, 112)
    # Side part, dipped in front and slightly higher on the heavy side.
    panels = []
    for sign, angles in [(-1, [1.31, 1.71, 2.07, 2.47, 2.85, pi]), (1, [1.64, 1.89, 2.23, 2.57, 2.9, pi])]:
        left = sign < 0
        paths = []
        for i, angle in enumerate(angles):
            side = max(0, sin(angle))
            w = i / 5
            fall = (21 if left else -10) * side + 6 * sin(6 * w + sign)

            def p(r, y, xoff=0, swing=0, zoff=0):
                return (sign * r * sin(angle + swing) + xoff, y, -16 + (r + 22) * cos(angle + swing) + zoff)

            paths.append(
                [
                    (39 - 23 * w, 66 - 8 * w, -8 - 62 * w),
                    p(44, 40 - 3 * sign * (1 - w) + 7 * w, 26, -0.03 * (1 - w)),
                    p(91, 65 + 11 * w, 14, -0.1 * (1 - w)),
                    p(128, 105 + 13 * w, 4, -0.08 * (1 - w)),
                    p(148, 167 + 8 * w, -4, -0.02 * (1 - w)),
                    p(156, 218, -6, 0),
                    p(168 + 10 * side, 277, -6, 0.02 * (1 - w)),
                    p(172 + 10 * side, 316, -6, 0.08 * (1 - w)),
                    p(158, 352 + fall * 0.57, -6, 0.095 * (1 - w)),
                    p(137, 377 + fall, -1, 0.058 * (1 - w)),
                    p(109, 383 + fall, 4, -0.018 * (1 - w)),
                ]
            )
        panels.append(paths)
    h.curtain(
        "Bell",
        panels[0] + panels[1][-2::-1],
        [3, 13, 16, 17, 16, 18, 19, 17, 12, 6, 0.38],
        15,
        (0, 0, -1),
        8,
        1.6,
    )
    h.curtain(
        "Under tuck",
        [
            [
                (32, 64, -18),
                (89, 73, 23),
                (117, 129, 48),
                (136, 185, 41),
                (137, 234, 19),
                (131, 270, -8),
                (132, 296, -36),
                (126, 317, -44),
                (112, 349, -46),
            ],
            [
                (34, 65, -22),
                (86, 70, 0),
                (121, 125, 15),
                (143, 183, 10),
                (154, 233, -8),
                (151, 273, -24),
                (155, 318, -41),
                (143, 348, -34),
                (128, 365, -36),
            ],
            [
                (37, 57, -33),
                (85, 63, -32),
                (125, 108, -22),
                (140, 181, -29),
                (152, 230, -35),
                (158, 275, -38),
                (161, 315, -48),
                (145, 358, -53),
                (105, 379, -65),
            ],
            [
                (31, 63, -41),
                (83, 67, -56),
                (119, 121, -72),
                (130, 178, -76),
                (146, 229, -80),
                (150, 273, -84),
                (142, 314, -95),
                (134, 353, -103),
                (105, 375, -96),
            ],
        ],
        [2, 13, 13, 14, 14, 15, 12, 8, 0.3],
        4,
        (1, 0, 0),
        0,
    )
    h.curtain(
        "Fringe",
        [
            [
                (26, 57, 9),
                (-21, 51, 65),
                (-60, 82, 98),
                (-81, 114, 117),
                (-94, 151, 120),
                (-99, 177, 99),
                (-98, 185, 86),
            ],
            [
                (32, 56, 18),
                (-4, 58, 79),
                (-39, 87, 120),
                (-60, 119, 138),
                (-70, 157, 141),
                (-74, 187, 126),
                (-75, 193, 117),
            ],
            [
                (35, 57, 25),
                (17, 64, 92),
                (-12, 91, 132),
                (-30, 121, 147),
                (-37, 161, 154),
                (-38, 189, 141),
                (-40, 196, 129),
            ],
            [
                (39, 61, 29),
                (36, 68, 95),
                (21, 98, 137),
                (11, 128, 156),
                (4, 163, 156),
                (-4, 186, 142),
                (-6, 194, 129),
            ],
            [
                (47, 62, 29),
                (56, 81, 98),
                (55, 103, 135),
                (50, 133, 147),
                (43, 163, 149),
                (38, 182, 137),
                (34, 192, 126),
            ],
        ],
        [6, 12, 15, 12, 9, 4, 0.54],
        8,
        (0, -0.3, 1),
        1,
        0.57,
    )

    h.curtain(
        "Wave",
        [
            [
                (46, 70, 41),
                (15, 60, 95),
                (-21, 77, 138),
                (-65, 125, 151),
                (-95, 192, 133),
                (-118, 240, 114),
                (-155, 282, 97),
                (-164, 326, 85),
                (-150, 366, 69),
                (-118, 393, 44),
                (-89, 394, 24),
            ],
            [
                (40, 61, 22),
                (1, 43, 74),
                (-51, 68, 107),
                (-92, 112, 125),
                (-122, 185, 116),
                (-155, 233, 103),
                (-186, 285, 79),
                (-187, 329, 66),
                (-167, 369, 48),
                (-139, 393, 27),
                (-97, 409, 18),
            ],
            [
                (34, 58, 0),
                (-8, 32, 54),
                (-67, 57, 90),
                (-113, 101, 94),
                (-145, 167, 88),
                (-187, 222, 64),
                (-205, 269, 49),
                (-205, 331, 42),
                (-186, 371, 32),
                (-150, 399, 15),
                (-119, 407, -4),
            ],
            [
                (30, 56, -12),
                (-11, 36, 30),
                (-70, 52, 52),
                (-122, 105, 60),
                (-151, 164, 63),
                (-174, 220, 38),
                (-202, 270, 11),
                (-204, 319, 7),
                (-185, 364, -6),
                (-154, 392, -20),
                (-123, 399, -34),
            ],
            [
                (25, 59, -38),
                (-22, 40, 6),
                (-76, 63, 25),
                (-126, 110, 21),
                (-153, 169, 16),
                (-174, 230, -7),
                (-187, 279, -21),
                (-184, 320, -33),
                (-162, 357, -44),
                (-133, 383, -67),
                (-103, 391, -81),
            ],
        ],
        [3, 14, 16, 17, 16, 16, 15, 15, 14, 7, 0.48],
        6,
        (-0.7, 0, 0.71),
        6,
        1.3,
    )
    h.curtain(
        "Tucked temple",
        [
            [
                (43, 69, 29),
                (49, 77, 96),
                (56, 117, 133),
                (79, 160, 122),
                (104, 196, 97),
                (119, 226, 64),
                (118, 250, 44),
                (115, 278, 39),
                (119, 295, 18),
            ],
            [
                (41, 62, 17),
                (65, 61, 79),
                (78, 95, 112),
                (97, 148, 104),
                (122, 193, 80),
                (132, 224, 51),
                (130, 246, 28),
                (128, 264, 7),
                (128, 300, -17),
            ],
            [
                (40, 53, -1),
                (76, 52, 36),
                (103, 87, 70),
                (120, 141, 71),
                (137, 184, 55),
                (146, 218, 29),
                (145, 244, 0),
                (142, 270, -21),
                (134, 297, -38),
            ],
            [
                (36, 56, -25),
                (79, 62, -6),
                (115, 95, 20),
                (139, 140, 23),
                (151, 182, 11),
                (162, 218, -6),
                (163, 246, -24),
                (154, 272, -46),
                (137, 299, -67),
            ],
        ],
        [3, 12, 14, 13, 14, 12, 9, 5, 0.5],
        4,
        (0.7, 0, 0.67),
        3,
    )
    h.strand(
        "Part · sweep",
        [
            (43, 76, 38, 2),
            (24, 57, 100, 9),
            (-13, 75, 142, 13),
            (-57, 119, 157, 15),
            (-87, 190, 143, 13),
            (-119, 243, 122, 11),
            (-163, 286, 100, 9),
            (-174, 328, 86, 6),
            (-153, 371, 77, 2),
            (-121, 391, 62, 0.1),
        ],
        0.54,
        -0.3,
    )
    h.strand(
        "Part · tuck",
        [
            (40, 68, 40, 2),
            (53, 75, 103, 9),
            (67, 124, 144, 10),
            (88, 168, 127, 11),
            (112, 202, 94, 7),
            (122, 237, 64, 4),
            (118, 259, 45, 0.18),
        ],
        0.57,
        0.52,
    )
    h.strand(
        "Undercurl",
        [
            (-78, 146, 76, 1),
            (-108, 212, 88, 17),
            (-127, 257, 81, 21),
            (-144, 295, 64, 22),
            (-144, 342, 40, 18),
            (-128, 374, 29, 11),
            (-99, 395, 25, 4),
            (-83, 399, 21, 0.13),
        ],
        0.87,
        0.35,
        (-1, 0, 0.49),
    )
    h.strand(
        "Inward flick",
        [
            (-111, 227, 101, 1),
            (-131, 254, 101, 11),
            (-157, 306, 88, 16),
            (-150, 355, 84, 12),
            (-126, 390, 71, 7),
            (-101, 404, 56, 0.13),
        ],
        0.67,
        0.25,
    )
    h.strand(
        "Lead",
        [
            (-3, 86, 124, 1),
            (-54, 116, 161, 9),
            (-98, 189, 150, 15),
            (-147, 235, 129, 13),
            (-187, 279, 99, 10),
            (-199, 325, 77, 5),
            (-187, 363, 66, 0.2),
        ],
        0.58,
        -0.58,
    )
    h.strand(
        "Loose arc",
        [
            (-79, 72, 79, 0.4),
            (-130, 112, 82, 5),
            (-168, 184, 72, 7),
            (-202, 231, 66, 6),
            (-220, 279, 53, 4),
            (-209, 332, 37, 2),
            (-179, 362, 46, 0.1),
        ],
        0.69,
        0.74,
        (-0.71, 0, 0.7),
    )
    h.strand(
        "Feather",
        [
            (5, 42, 48, 1),
            (-55, 52, 87, 9),
            (-105, 94, 95, 9),
            (-150, 144, 71, 7),
            (-169, 198, 60, 2),
            (-166, 222, 51, 0.1),
        ],
        0.65,
        0.46,
        (-0.5, -0.7, 0.3),
    )
    h.strand(
        "Left hem",
        [
            (-170, 297, 65, 0.1),
            (-169, 338, 59, 9),
            (-144, 379, 52, 11),
            (-119, 400, 49, 8),
            (-95, 409, 43, 4),
            (-80, 406, 41, 0.12),
        ],
        0.64,
        -0.45,
    )
    h.strand(
        "Back bevel",
        [
            (141, 238, -47, 1),
            (151, 280, -53, 17),
            (142, 320, -36, 21),
            (126, 355, -25, 14),
            (107, 367, -22, 8),
            (96, 368, -21, 0.1),
        ],
        0.9,
        0.67,
        (0.84, 0.18, -0.4),
    )
    h.strand(
        "Right bevel",
        [
            (160, 259, -12, 1),
            (166, 296, -8, 15),
            (159, 327, 4, 13),
            (135, 353, 10, 11),
            (123, 363, -2, 9),
            (106, 362, -18, 0.1),
        ],
        0.73,
        0.71,
        (0.83, 0, 0.46),
    )
    h.strand(
        "Crown tuck",
        [
            (39, 66, 7, 1),
            (64, 48, 55, 10),
            (99, 66, 71, 9),
            (124, 105, 73, 9),
            (142, 148, 60, 7),
            (148, 190, 28, 3),
            (147, 228, 11, 0.2),
        ],
        0.61,
        0.71,
        (0.6, -0.53, 0.52),
    )
    h.strand(
        "Root lift",
        [
            (46, 68, 37, 0.3),
            (30, 53, 80, 10),
            (-12, 63, 125, 11),
            (-53, 101, 148, 8),
            (-87, 156, 149, 4),
            (-108, 215, 133, 0.13),
        ],
        0.64,
        -0.34,
    )
    h.strand(
        "Swing",
        [
            (151, 185, -7, 1),
            (171, 226, -18, 9),
            (181, 277, -21, 12),
            (177, 320, -18, 11),
            (156, 352, -15, 7),
            (119, 374, -22, 0.15),
        ],
        0.81,
        0.47,
        (1, 0, 0),
    )
    h.strand(
        "Edge",
        [
            (83, 72, 14, 1),
            (129, 127, 12, 9),
            (158, 195, -2, 14),
            (176, 245, -21, 15),
            (186, 287, -25, 12),
            (180, 323, -20, 9),
            (162, 354, -23, 5),
            (127, 372, -25, 0.14),
        ],
        0.65,
        0.23,
        (1, 0, 0.2),
    )


def fade(h, who):
    # Short sides are a continuous cut with a tilted temple, a saddle
    # immediately above the ear and a progressively lighter nape.
    lady = who == "02"
    rx, ry, rz, cy, cz = (124, 157, 142, 223, -16) if lady else (139, 186, 154, 250, -16)
    a = np.linspace(0, tau, 448, endpoint=False)[None, :]
    v = np.linspace(0, 1, 152)[:, None]
    side, front = np.sin(a), np.cos(a)
    edge = (
        (1.12 if lady else 1.18) + 0.75 * smooth((0.79 - front) / 0.55) + 0.54 * smooth((0.04 - front) / 1.04)
    )
    edge += 0.10 * np.exp(-(((front - 0.325) / 0.125) ** 2)) - 0.077 * np.exp(
        -(((front - 0.015) / 0.18) ** 2)
    )
    if lady:
        edge -= 0.116 * side * smooth(front / 0.56)
        edge += 0.28 * np.exp(-(((front - 0.44) / 0.16) ** 2)) * smooth((side - 0.45) / 0.35)
    b = 0.0006 + edge * v
    x, y, z = side * np.sin(b), -np.cos(b), front * np.sin(b)
    bias = 0.29 * x if lady else 0.09 * x
    crest = smooth((1.6 - b - bias) / 0.83)
    volume = 6 + (20 - 13 * x if lady else 20) * crest
    if lady:
        volume += 14 * np.exp(-((x + 0.8) ** 2 + (y + 0.56) ** 2 + (z - 0.16) ** 2) * 4.4)
    ink = smooth((b - 0.39) / 0.65)
    flow = a + 0.15 * y + 0.074 * np.sin(4 * a + 2 * b)
    relief = groove(92 * flow + np.sin(12 * a + 4 * y)) + 0.37 * groove(163 * flow - 8 * b)
    volume += (
        ink
        * (1 - 0.96 * smooth((v - 0.76) / 0.16))
        * (0.74 * relief + 0.82 * np.sin(21 * a + 3 * b) + 0.37 * np.sin(39 * a + 7 * b))
    )
    volume += (
        crest * 2.6 * (np.sin(7 * x + 4 * y) * np.cos(9 * z - 3 * y) + 0.6 * np.cos(13 * z + 7 * y + 4 * x))
    )
    # Roll the base under at the hairline.
    volume -= 32 * v**17 + 15 * v**5 * smooth((0.18 - front) / 1.1)
    if lady:
        part = b - (1.002 + 0.13 * np.cos(a * 2 - 0.7))
        volume -= (
            6.7
            * np.exp(-((part / 0.026) ** 2))
            * smooth((side - 0.51) / 0.29)
            * smooth((front + 0.14) / 0.34)
        )
    points = np.stack((x * (rx + volume), cy + y * (ry + volume), cz + z * (rz + volume)), axis=-1)
    # The nape ends inside the head. Roll to a narrow ring to avoid a
    # nonplanar disk cutting through the crown.
    pts = np.concatenate([points, np.array([[[0, cy, cz]]]) + (points[-1:] - [0, cy, cz]) * 0.02])
    return h.store("Taper", pts)


def twists(h):
    from hair_forms import cross_twists, rolled_back

    fade(h, "02")
    strand = h.strand

    def twist(label, rows, flat=0.8, roll=0, guide=(0, 0, 1)):
        # Roll each section about its own arc. The lift falls as it reaches
        # the short temple; the far edge wraps under behind the left ear.
        coords = []
        if label == "rolled rise":
            rows = [(35, 52, 58, 1), (-4, 23, 65, 18), (-35, 18, 66, 22), (-61, 39, 89, 18), (-72, 69, 78, 3)]
        for x, y, z, r in rows:
            bias = smooth((x - 20) / 68) * smooth((z + 49) / 120)
            extra = 5 * smooth((-x - 62) / 74)
            coords.append(
                (
                    x * 0.944 - 5 * bias,
                    y + 7 + extra - 12 * bias,
                    z * 0.944 - 4 * bias,
                    r * 0.964 * (1 - 0.23 * bias),
                )
            )
        pitch = 73 + 20 * roll + 6 * sin(rows[0][0] * 0.3)
        strand(label, coords, flat * 0.98, roll * 1.5, guide, 0.069, 8, pitch)

    cross_twists(twist)
    rolled_back(twist)
    # The two coils that catch the front light run diagonally over the
    # brow. Their small returns deliberately leave the eyebrow uncovered.
    strand(
        "Lower arc",
        [
            (70, 135, 79, 2),
            (51, 128, 124, 20),
            (33, 149, 132, 22),
            (-6, 156, 136, 23),
            (-57, 168, 115, 22),
            (-85, 174, 87, 17),
            (-111, 158, 60, 1),
        ],
        0.79,
        0.88,
        (0, 0, 1),
        0.061,
        9,
        79,
    )
    strand(
        "Brow roll",
        [
            (74, 93, 66, 1),
            (78, 111, 108, 16),
            (53, 130, 143, 22),
            (20, 142, 164, 20),
            (-9, 159, 171, 16),
            (-24, 170, 167, 13),
            (-22, 183, 156, 10),
            (-16, 187, 145, 6),
            (-8, 179, 136, 0.2),
        ],
        0.92,
        0.66,
        (0, 0, 1),
        0.092,
        7,
        69,
    )
    strand(
        "Turn",
        [
            (-17, 122, 129, 1),
            (-51, 138, 164, 16),
            (-66, 153, 158, 19),
            (-63, 176, 152, 14),
            (-52, 185, 141, 9),
            (-44, 179, 139, 6),
            (-49, 166, 145, 0.16),
        ],
        0.91,
        0.96,
        (0, 0, 1),
        0.101,
        8,
    )
    strand(
        "High roll",
        [
            (23, 73, 95, 1),
            (-4, 69, 135, 20),
            (-17, 95, 154, 22),
            (-32, 109, 161, 18),
            (-48, 116, 153, 14),
            (-65, 138, 138, 9),
            (-74, 156, 110, 1),
        ],
        0.86,
        -0.64,
        (0, 0, 1),
        0.078,
        7,
        77,
    )
    strand(
        "Wing",
        [
            (-113, 145, 83, 1),
            (-127, 143, 115, 18),
            (-112, 171, 127, 21),
            (-119, 188, 114, 13),
            (-119, 208, 94, 8),
            (-107, 209, 86, 0.15),
        ],
        0.87,
        -1,
        (-0.8, 0, 0.55),
        0.086,
        8,
        56,
    )
    strand(
        "Brow twist",
        [
            (63, 96, 104, 1),
            (36, 107, 134, 20),
            (-6, 112, 159, 21),
            (-29, 125, 174, 18),
            (-55, 152, 167, 15),
            (-57, 167, 152, 8),
            (-54, 174, 142, 0.1),
        ],
        0.92,
        -0.49,
        (0, 0, 1),
        0.064,
        8,
        69,
    )
    strand(
        "Curl tip",
        [
            (-105, 121, 121, 1),
            (-116, 148, 128, 13),
            (-105, 169, 135, 14),
            (-90, 175, 132, 9),
            (-82, 169, 123, 6),
            (-87, 154, 116, 0.2),
        ],
        0.86,
        0.41,
    )
    strand(
        "Part return",
        [
            (95, 141, 29, 3),
            (107, 121, 51, 18),
            (103, 92, 65, 21),
            (84, 78, 91, 18),
            (69, 86, 124, 12),
            (59, 97, 99, 0.1),
        ],
        0.78,
        0.95,
        (0.81, 0, 0.46),
        0.09,
        9,
        69,
    )
    strand(
        "Flick",
        [(-81, 101, 83, 1), (-104, 76, 100, 12), (-125, 73, 83, 11), (-144, 91, 65, 7), (-143, 119, 56, 0.1)],
        0.92,
        0.36,
        (-0.7, -0.5, 0.2),
        0.06,
        7,
        62,
    )
    strand(
        "Crest filler",
        [
            (87, 96, 39, 1),
            (53, 59, 54, 20),
            (32, 44, 66, 24),
            (-1, 50, 101, 24),
            (-36, 81, 108, 14),
            (-61, 98, 100, 2),
        ],
        0.91,
        0.6,
        (0, -0.9, 0.65),
        0.065,
        7,
        76,
    )
    strand(
        "Part bridge",
        [
            (78, 140, 26, 1),
            (116, 114, 3, 17),
            (109, 96, -27, 24),
            (85, 71, -44, 18),
            (64, 61, -28, 9),
            (51, 74, -12, 0.2),
        ],
        0.81,
        0.57,
        (0.87, -0.5, 0.21),
        0.07,
        7,
        76,
    )
    strand(
        "Open side",
        [
            (89, 132, 28, 3),
            (120, 134, -10, 16),
            (130, 145, -47, 19),
            (114, 164, -88, 20),
            (88, 191, -132, 21),
            (56, 208, -153, 16),
            (27, 203, -166, 15),
            (5, 184, -168, 4),
        ],
        0.74,
        0.62,
        (1, 0, 0.2),
        0.088,
        8,
        71,
    )
    strand(
        "Part to nape",
        [
            (98, 168, -15, 1),
            (119, 174, -62, 14),
            (109, 191, -90, 13),
            (91, 209, -118, 16),
            (61, 225, -149, 13),
            (34, 226, -157, 11),
            (27, 208, -156, 2),
        ],
        0.85,
        1,
        (1, 0, -0.4),
        0.083,
        7,
        59,
    )
    strand(
        "Nape",
        [
            (35, 211, -128, 2),
            (13, 211, -165, 14),
            (-16, 231, -166, 19),
            (-49, 225, -166, 16),
            (-84, 214, -146, 16),
            (-113, 226, -99, 13),
            (-126, 212, -57, 4),
        ],
        0.79,
        0.8,
        (0, 0, -1),
        0.075,
        8,
        73,
    )
    strand(
        "Tuck",
        [
            (-118, 162, -65, 3),
            (-143, 183, -44, 20),
            (-151, 194, -9, 19),
            (-134, 217, 25, 16),
            (-119, 225, 44, 11),
            (-114, 212, 57, 1),
        ],
        0.78,
        0.91,
        (-1, 0, 0),
        0.09,
        7,
        72,
    )
    strand(
        "High temple",
        [
            (85, 136, 49, 0.2),
            (100, 162, 55, 8),
            (110, 191, 52, 10),
            (113, 219, 46, 10),
            (112, 242, 40, 7),
            (108, 264, 34, 0.1),
        ],
        0.49,
        -0.15,
        (1, 0, 0.45),
    )
    strand(
        "Low temple",
        [(-124, 175, 23, 1), (-121, 212, 56, 15), (-114, 239, 49, 11), (-110, 275, 33, 0.15)],
        0.7,
        0.63,
        (-1, 0, 0.37),
    )


def curls(h):
    from mathutils.bvhtree import BVHTree

    scalp = fade(h, "04").data
    tree = BVHTree.FromPolygons([v.co for v in scalp.vertices], [p.vertices[:] for p in scalp.polygons])
    origin = Vector(world((0, 250, -16)))

    # Across the brow one full wave, two shorter returns and an open temple.
    # The long axis of each lock follows the neighbouring wave at the root.
    def curl(label, rows, guide=(0, 0, 1), roll=0.46):
        rows = [
            (x * 0.985, y + 5, z - 13 - 14 * smooth((y - 146) / 54), r * (0.89 if y > 148 else 1.02))
            for x, y, z, r in rows
        ]
        h.strand(label, rows, 0.84, roll, guide, 0.084, 10)

    curl(
        "Lift",
        [
            (68, 141, 74, 2),
            (60, 103, 112, 25),
            (32, 87, 142, 29),
            (1, 105, 151, 30),
            (-21, 130, 159, 26),
            (-63, 129, 143, 19),
            (-80, 108, 117, 11),
            (-70, 91, 101, 0.22),
        ],
    )
    curl(
        "Brow",
        [
            (-43, 140, 106, 1),
            (-18, 112, 139, 21),
            (17, 107, 157, 30),
            (30, 129, 163, 25),
            (12, 147, 164, 22),
            (-6, 166, 160, 19),
            (6, 189, 151, 14),
            (-3, 202, 150, 9),
            (-20, 201, 148, 5),
            (-29, 192, 146, 0.04),
        ],
        roll=-0.65,
    )
    curl(
        "Rising side",
        [
            (78, 113, 83, 2),
            (89, 127, 117, 21),
            (75, 157, 127, 27),
            (46, 154, 146, 21),
            (38, 126, 153, 17),
            (18, 115, 158, 9),
            (-5, 136, 148, 0.18),
        ],
    )
    curl(
        "Curl over",
        [
            (-13, 113, 97, 3),
            (-18, 119, 140, 24),
            (-46, 142, 156, 26),
            (-66, 159, 153, 19),
            (-62, 180, 151, 13),
            (-72, 193, 148, 9),
            (-86, 186, 136, 5),
            (-88, 170, 129, 0.1),
        ],
        roll=-0.8,
    )
    curl(
        "Undersweep",
        [
            (-37, 144, 117, 2),
            (-81, 131, 132, 23),
            (-97, 149, 120, 24),
            (-116, 162, 104, 19),
            (-135, 148, 91, 15),
            (-133, 128, 75, 9),
            (-115, 115, 77, 0.2),
        ],
        roll=-0.95,
    )
    curl(
        "Brow end",
        [
            (58, 139, 96, 2),
            (85, 141, 123, 23),
            (101, 164, 121, 19),
            (94, 182, 116, 14),
            (68, 184, 128, 9),
            (60, 168, 131, 5),
            (71, 155, 131, 0.23),
        ],
        roll=-0.7,
    )
    curl(
        "Crest",
        [
            (-60, 73, 85, 2),
            (-20, 74, 135, 17),
            (15, 52, 127, 29),
            (49, 55, 123, 26),
            (75, 77, 115, 27),
            (78, 108, 133, 21),
            (61, 135, 144, 13),
            (41, 139, 140, 2),
        ],
    )
    curl(
        "Roll back",
        [
            (31, 52, 89, 2),
            (20, 68, 132, 21),
            (-1, 91, 155, 23),
            (-32, 97, 154, 21),
            (-56, 76, 144, 17),
            (-55, 55, 133, 11),
            (-41, 50, 123, 6),
            (-34, 53, 118, 0.1),
        ],
    )
    curl(
        "Upturn",
        [
            (-43, 129, 96, 1),
            (-47, 105, 134, 23),
            (-75, 116, 144, 22),
            (-104, 108, 130, 21),
            (-115, 82, 111, 12),
            (-108, 60, 102, 7),
            (-90, 54, 95, 0.13),
        ],
    )
    curl(
        "Peak",
        [
            (46, 74, 54, 2),
            (12, 50, 87, 22),
            (-17, 34, 97, 25),
            (-36, 45, 120, 17),
            (-34, 63, 119, 10),
            (-21, 71, 128, 6),
            (-5, 62, 123, 0.15),
        ],
        (0, -0.7, 0.7),
        -0.71,
    )
    curl(
        "Brush",
        [
            (-15, 69, 62, 2),
            (-57, 56, 96, 22),
            (-79, 44, 102, 21),
            (-81, 24, 86, 15),
            (-65, 12, 81, 10),
            (-50, 22, 72, 0.1),
        ],
        (0, -0.78, 0.62),
    )
    curl(
        "Swivel",
        [
            (45, 107, 75, 1),
            (83, 92, 117, 19),
            (99, 109, 111, 22),
            (123, 111, 97, 16),
            (133, 91, 82, 9),
            (123, 70, 76, 0.3),
        ],
        (0.5, -0.3, 0.76),
        -0.7,
    )
    curl(
        "Low wave",
        [
            (-104, 147, 63, 1),
            (-130, 155, 80, 18),
            (-125, 177, 91, 16),
            (-108, 183, 99, 12),
            (-104, 169, 111, 8),
            (-118, 157, 103, 0.2),
        ],
        (-0.6, 0, 0.74),
    )
    curl(
        "Brow root",
        [
            (-115, 114, 54, 3),
            (-106, 141, 106, 14),
            (-91, 164, 120, 20),
            (-80, 163, 130, 16),
            (-64, 146, 133, 6),
            (-51, 132, 116, 0.2),
        ],
        (-0.72, 0.1, 0.48),
    )
    curl(
        "Edge",
        [
            (80, 136, 72, 2),
            (116, 129, 103, 21),
            (132, 158, 93, 19),
            (127, 177, 85, 14),
            (111, 193, 85, 7),
            (103, 184, 87, 0.12),
        ],
        (0.7, 0, 0.6),
    )
    curl(
        "Outside sweep",
        [
            (88, 166, 69, 1),
            (95, 134, 132, 15),
            (85, 100, 150, 16),
            (53, 96, 162, 14),
            (35, 103, 171, 10),
            (21, 126, 177, 5),
            (22, 146, 156, 0.1),
        ],
        (0.3, -0.4, 0.87),
    )
    curl(
        "High crown",
        [
            (82, 39, 24, 1),
            (42, 32, 63, 20),
            (20, 19, 84, 19),
            (-6, 22, 102, 18),
            (-23, 45, 110, 10),
            (-10, 61, 97, 0.14),
        ],
        (0, -1, 0.28),
    )
    curl(
        "Low volume",
        [
            (-88, 98, 70, 1),
            (-71, 130, 118, 21),
            (-37, 150, 134, 25),
            (3, 150, 136, 26),
            (23, 171, 114, 11),
            (10, 177, 88, 2),
        ],
    )
    curl(
        "Kiss",
        [
            (-86, 83, 118, 2),
            (-75, 110, 149, 11),
            (-49, 119, 158, 13),
            (-22, 106, 166, 9),
            (-13, 83, 153, 0.12),
        ],
    )
    curl(
        "Part flick",
        [
            (22, 68, 112, 1),
            (65, 68, 136, 14),
            (85, 58, 120, 12),
            (92, 38, 104, 7),
            (80, 26, 93, 2),
            (70, 25, 81, 0.1),
        ],
        (0.4, -0.49, 0.77),
    )
    curl(
        "Lower temple",
        [
            (109, 129, 32, 2),
            (129, 147, 64, 23),
            (143, 173, 53, 18),
            (138, 195, 51, 13),
            (125, 205, 48, 6),
            (123, 193, 58, 0.1),
        ],
        (0.83, 0, 0.52),
    )
    curl(
        "Fan",
        [
            (-38, 84, 68, 2),
            (-77, 81, 121, 26),
            (-94, 103, 120, 21),
            (-81, 129, 134, 15),
            (-57, 126, 145, 9),
            (-49, 106, 129, 0.21),
        ],
    )
    curl(
        "Mound",
        [
            (78, 83, 66, 3),
            (54, 64, 101, 25),
            (13, 51, 126, 20),
            (-21, 47, 121, 21),
            (-50, 62, 106, 11),
            (-80, 73, 87, 1),
        ],
    )
    curl(
        "Break",
        [
            (2, 45, 64, 1),
            (14, 38, 103, 15),
            (39, 42, 114, 18),
            (61, 29, 96, 13),
            (55, 16, 71, 5),
            (48, 11, 68, 0.2),
        ],
        (0, -0.8, 0.69),
    )
    curl(
        "Upper brush",
        [(-127, 110, 73, 2), (-141, 95, 74, 17), (-149, 79, 64, 12), (-139, 59, 55, 5), (-123, 57, 52, 0.2)],
        (-0.77, -0.43, 0.48),
    )
    curl(
        "Swept side",
        [
            (88, 56, 31, 2),
            (112, 80, 67, 25),
            (134, 116, 67, 25),
            (143, 146, 61, 16),
            (128, 162, 49, 12),
            (106, 154, 72, 0.15),
        ],
        (0.8, -0.33, 0.37),
    )
    curl(
        "Turning under",
        [
            (-109, 100, 32, 1),
            (-136, 108, 52, 21),
            (-144, 133, 66, 24),
            (-137, 155, 80, 21),
            (-116, 156, 103, 11),
            (-96, 132, 87, 0.2),
        ],
        (-0.74, 0.03, 0.53),
    )
    curl(
        "Lift over",
        [
            (-105, 136, 47, 1),
            (-137, 117, 74, 23),
            (-132, 83, 79, 25),
            (-103, 71, 91, 21),
            (-91, 46, 72, 13),
            (-76, 45, 59, 0.15),
        ],
        (-0.8, -0.38, 0.45),
    )
    curl(
        "Centre fill",
        [
            (40, 93, 65, 2),
            (13, 66, 118, 26),
            (-14, 68, 127, 25),
            (-40, 80, 113, 24),
            (-57, 85, 82, 15),
            (-61, 74, 51, 0.18),
        ],
    )
    curl(
        "Enclosing arc",
        [
            (-71, 114, 122, 1),
            (-92, 116, 124, 17),
            (-102, 128, 135, 18),
            (-95, 144, 137, 14),
            (-75, 153, 134, 10),
            (-60, 137, 119, 0.15),
        ],
    )
    curl(
        "Direction change",
        [(58, 69, 81, 1), (67, 46, 91, 16), (46, 33, 105, 11), (20, 38, 115, 8), (6, 59, 113, 1)],
        (-0.33, -0.56, 0.78),
    )
    curl(
        "Left temple",
        [
            (-95, 150, 78, 3),
            (-115, 158, 100, 19),
            (-133, 176, 83, 17),
            (-124, 198, 79, 12),
            (-108, 201, 85, 6),
            (-101, 190, 87, 0.1),
        ],
        (-0.85, 0.1, 0.45),
    )
    curl(
        "Upper return",
        [
            (88, 70, 67, 1),
            (100, 52, 70, 18),
            (85, 36, 59, 20),
            (67, 47, 60, 18),
            (66, 67, 65, 11),
            (90, 91, 57, 0.2),
        ],
        (0.9, -0.35, 0.32),
    )
    curl(
        "Bridge",
        [
            (38, 68, 17, 1),
            (72, 53, 39, 21),
            (84, 70, 61, 24),
            (96, 90, 64, 20),
            (123, 91, 63, 12),
            (129, 70, 61, 0.2),
        ],
        (0.8, -0.5, 0.5),
    )
    curl(
        "Temple fold",
        [(88, 117, 81, 4), (116, 146, 99, 21), (140, 159, 74, 18), (151, 139, 71, 10), (140, 124, 58, 0.17)],
        (0.75, 0, 0.5),
    )
    curl(
        "Undercurl",
        [
            (-76, 119, 81, 2),
            (-65, 149, 121, 21),
            (-83, 173, 104, 18),
            (-107, 184, 92, 12),
            (-121, 163, 71, 0.15),
        ],
    )
    curl(
        "Soft kick",
        [
            (-98, 84, 82, 1),
            (-110, 103, 124, 14),
            (-137, 102, 112, 15),
            (-148, 77, 86, 8),
            (-141, 57, 63, 0.23),
        ],
        (-0.8, -0.36, 0.45),
    )
    curl(
        "Side plane",
        [(90, 95, 67, 1), (117, 106, 99, 25), (140, 135, 86, 23), (141, 168, 74, 13), (129, 178, 72, 2)],
        (0.7, -0.08, 0.54),
    )
    curl(
        "Break through",
        [
            (-105, 99, 109, 1),
            (-92, 130, 146, 19),
            (-72, 132, 148, 16),
            (-62, 116, 161, 14),
            (-81, 91, 142, 2),
        ],
    )
    for s in (-1, 1):
        h.strand(
            "Temple",
            [
                (s * 123, 190, 65, 3),
                (s * 130, 228, 52, 13),
                (s * 130, 256, 49, 13),
                (s * 122, 279, 45, 9),
                (s * 121, 311, 34, 0.2),
            ],
            0.68,
            -0.42 * s,
            (s, 0.1, 0.5),
        )
    curl(
        "Hairline turn",
        [
            (-111, 147, 42, 2),
            (-135, 164, 67, 17),
            (-142, 183, 65, 16),
            (-154, 197, 32, 10),
            (-144, 207, 14, 1),
        ],
        (-0.93, 0.08, 0.13),
    )
    curl(
        "Lifted wing",
        [
            (-101, 145, 92, 1),
            (-109, 138, 124, 18),
            (-94, 119, 139, 17),
            (-72, 118, 138, 9),
            (-60, 129, 107, 0.12),
        ],
        (-0.71, -0.11, 0.49),
    )
    curl(
        "Slope",
        [(57, 67, 68, 2), (80, 53, 63, 22), (96, 51, 42, 17), (103, 61, 27, 11), (98, 74, 13, 2)],
        (0.66, -0.8, 0.3),
    )
    # Staggered anchor strokes in azimuth / inclination, not rows around
    # the skull. The bank changes handedness near the back-right whorl.
    anchors = [
        (10, 4, 16, 33),
        (179, 17, -138, 32),
        (90, 18, 47, 34),
        (246, 21, -43, 35),
        (41, 29, 18, 29),
        (134, 31, 48, 31),
        (203, 32, 118, 39),
        (278, 32, -105, 35),
        (310, 29, -26, 32),
        (75, 36, 79, 36),
        (163, 38, -129, 34),
        (101, 37, -39, 34),
        (228, 40, -151, 33),
        (255, 43, 18, 35),
        (53, 47, 72, 30),
        (140, 52, -71, 36),
        (119, 49, 130, 37),
        (189, 51, -42, 32),
        (294, 50, -8, 31),
        (75, 55, 165, 29),
        (97, 58, 53, 34),
        (168, 58, 139, 29),
        (270, 60, -39, 37),
        (213, 57, 135, 32),
        (238, 60, -24, 31),
        (58, 65, 56, 25),
        (286, 69, -29, 24),
        (314, 57, 41, 19),
        (149, 69, 9, 27),
        (121, 69, -161, 30),
        (87, 74, 154, 23),
        (186, 68, 93, 31),
        (257, 75, -44, 24),
        (203, 75, -66, 29),
        (230, 77, 10, 26),
        (70, 78, 84, 20),
        (106, 82, -32, 22),
        (167, 82, -92, 23),
        (131, 83, 155, 22),
        (276, 81, -60, 19),
        (91, 85, -52, 16),
        (250, 88, -117, 19),
        (183, 87, -132, 22),
        (214, 88, 38, 19),
        (151, 89, 50, 16),
        (235, 89, 58, 15),
        (197, 92, -47, 15),
        (111, 28, -44, 24),
        (275, 46, 117, 19),
        (74, 47, 6, 20),
        (155, 26, -30, 23),
        (204, 42, 90, 22),
        (253, 54, 81, 21),
        (188, 31, 39, 22),
        (131, 60, -62, 19),
    ]
    # Fill the spaces *between* the principal locks with a lower layer.
    # Farthest-point sampling on a sphere prevents a grid at the temples.
    rng = Random(419)
    primary = len(anchors)

    def directions(angles):
        a, b = np.radians(np.asarray(angles)).T
        return np.c_[np.sin(a) * np.sin(b), -np.cos(b), np.cos(a) * np.sin(b)]

    samples = np.array([(rng.uniform(58, 303), rng.uniform(9, 95)) for _ in range(1700)])
    xyz = directions(samples)
    support = directions([i[:2] for i in anchors])
    minimum = (1 - xyz @ support.T).min(axis=1)
    for _ in range(109):
        k = minimum.argmax()
        az, el = samples[k]
        r = rng.uniform(22, 30) * (1.05 - 0.27 * smooth((el - 69) / 27))
        anchors.append((az, el, rng.randrange(360), r))
        minimum = np.minimum(minimum, 1 - xyz @ xyz[k])
    rng = Random(419)
    for i, (az, el, turn, r) in enumerate(anchors):
        a, b, angle = np.radians((az, el, turn))
        n = Vector((sin(a) * sin(b), -cos(b), cos(a) * sin(b)))
        right = Vector((cos(a), 0, -sin(a)))
        down = n.cross(right)
        angle = angle + 0.18 * sin(1.4 * i + az)
        across = right * cos(angle) + down * sin(angle)
        toward = n.cross(across) * rng.choice([-1, 1])
        hit = tree.ray_cast(origin, Vector((n.x, -n.z, -n.y)))[0]
        center = Vector((hit.x * 1000, 1492 - hit.z * 1000, -hit.y * 1000))
        # Elliptical arc that becomes a shorter, flatter C near the nape.
        strength = 1 - float(smooth((el - 47) / 45))
        lower = i >= primary
        r *= 1.08 if lower else (1.16 if el > 58 else 1.08)
        bend = rng.uniform(2.65, 5.23)
        aspect = rng.uniform(0.88, 1.4)
        rr = rng.uniform(0.59, 0.78)
        rows = []
        for t, lift, width in [
            (0, -1.02, 0.04),
            (0.18, -0.26, 0.72),
            (0.37, 0.10, 1),
            (0.55, 0.29, 0.93),
            (0.73, 0.36, 0.68),
            (0.84, 0.39, 0.47),
            (0.98, 0.43, 0.21),
            (1.08, 0.44, 0.012),
        ]:
            f = bend * (t - 0.58)
            d = 0.93 - 0.56 * t * t
            if i % 7 == 1:
                dx = (t - 0.52) * 2.21 * aspect
                dy = 0.52 * sin(t * 6.45 + 0.51)
            elif i % 3 == 0:
                dx = (t - 0.62) * 1.6 + 0.51 * sin(f)
                dy = cos(f) * d
            else:
                dx = sin(f) * d * aspect
                dy = cos(f) * d
            hgt = (
                lift
                - 0.345
                + 0.22 * strength
                - 0.62 * (1 - strength) * t
                - (0.195 if lower else 0)
                - 0.06 * float(smooth((el - 73) / 10))
            )
            if i % 7 == 1 or i % 3 == 0 or el > 72:
                hgt -= 0.66 * smooth((t - 0.72) / 0.36)
            if i % 3 == 0:
                hgt += 0.11
            p = center + float(r) * (dx * across + dy * toward + float(hgt) * n)
            rows.append((*p, r * width * rr))
        roll = rng.uniform(-0.94, 0.86)
        if el > 84 or ((az < 76 or az > 288) and el > 71):
            continue
        h.strand("Spiral", rows, 0.78, roll, n, 0.042 if lower else 0.061, 10)


def build(who, material):
    h = Hair(material)
    if who == "06":
        bob(h)
    elif who == "02":
        twists(h)
    elif who == "04":
        curls(h)
