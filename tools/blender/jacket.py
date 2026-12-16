"""Drape a lined hood over the shoulders. Cross-sections run from nape to zip."""

from math import cos, pi, sin, tau

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from surfaces import Surface, linear, spline, world


def drape(cloth):
    outer, piping, lining = Surface(), Surface(), Surface()
    # Each drafting line traces a different edge of the same piece of cloth.
    paths = np.asarray(
        [
            [
                (0, 489, -42),
                (57, 490, -32),
                (80, 491, -10),
                (78, 492, 45),
                (52, 508, 86),
                (24, 530, 104),
                (6, 548, 110),
            ],
            [
                (0, 445, -49),
                (61, 444, -43),
                (82, 448, -12),
                (84, 466, 48),
                (55, 491, 92),
                (27, 521, 108),
                (6, 545, 113),
            ],
            [
                (0, 430, -74),
                (67, 433, -68),
                (100, 438, -37),
                (104, 451, 28),
                (72, 479, 84),
                (35, 512, 109),
                (9, 540, 115),
            ],
            [
                (0, 424, -89),
                (70, 427, -81),
                (111, 436, -44),
                (114, 454, 33),
                (79, 488, 92),
                (36, 516, 114),
                (9, 540, 119),
            ],
            [
                (0, 429, -102),
                (74, 433, -93),
                (122, 442, -46),
                (122, 465, 44),
                (85, 498, 98),
                (41, 520, 119),
                (11, 542, 118),
            ],
            [
                (0, 449, -117),
                (81, 449, -109),
                (130, 460, -55),
                (127, 480, 42),
                (88, 501, 94),
                (44, 524, 117),
                (9, 543, 116),
            ],
            [
                (0, 468, -131),
                (84, 471, -121),
                (137, 479, -62),
                (144, 490, 33),
                (97, 505, 85),
                (48, 529, 114),
                (8, 544, 114),
            ],
            [
                (0, 492, -143),
                (90, 494, -122),
                (142, 507, -63),
                (149, 507, 26),
                (102, 516, 78),
                (49, 534, 108),
                (9, 545, 113),
            ],
            [
                (0, 511, -115),
                (76, 517, -88),
                (115, 519, -42),
                (113, 523, 5),
                (74, 527, 56),
                (37, 535, 91),
                (8, 546, 104),
            ],
        ],
        dtype=float,
    )
    blue, dark, seam = [linear(c) for c in ("294569", "162841", "37567c")]
    for s in [-1, 1]:

        def panel(u, v, s=s):
            x, y, z = spline(np.array([spline(row, v) for row in paths]), u)
            shade = dark.lerp(blue, max(0, min(1, (u - 0.23) * 8)))
            return (x * s, y, z), shade * (0.91 + 0.09 * cos(u * tau * 3))

        outer.grid(34, 48, panel, closed=False, reverse=s < 0)
        # The facing rolls over the lining.
        # Darker reverse fold at the neckline.
        lining.sweep(
            [
                (0, 471, -64, 4),
                (55 * s, 454, -53, 13),
                (80 * s, 460, 3, 18),
                (72 * s, 475, 59, 16),
                (45 * s, 500, 86, 13),
                (25 * s, 525, 103, 7),
                (8 * s, 542, 110, 0.4),
            ],
            linear("213c5f"),
            20,
            38,
            guide=(0, -1, 0),
        )
        line = []
        for v in np.linspace(0.03, 0.96, 20):
            (x, y, z), _ = panel(0.493, v)
            line.append((x, y, z, 1.24))
        piping.sweep(line, seam, 8, 42, guide=(0, -1, 0))
    outer.build("Top_hood", "Top", cloth, True)
    lining.build("Top_lining", "Top", cloth, True)
    # Rolled cream crew neck tucked inside the jacket.
    shirt = Surface()
    profile = np.array(
        [
            (46, 53, 466),
            (54, 63, 470),
            (61, 74, 477),
            (65, 81, 483),
            (66, 84, 485),
            (74, 97, 507),
            (68, 94, 518),
            (46, 77, 539),
        ]
    )

    def collar(u, v):
        x, z, y = spline(profile, v)
        c = cos(u * tau)
        return (x * sin(u * tau), y + 21 * max(0, c) ** 2, z * c), linear("fff2dc")

    shirt.grid(60, 32, collar)
    for v, r, color in [(0.13, 1.45, "ffefd3"), (0.5, 1.35, "e0c39f"), (0.555, 1.05, "fff0d6")]:
        path = [(*collar(u, v)[0], r) for u in np.linspace(-0.3, 0.3, 23)]
        piping.sweep(path, linear(color), 9, 38, guide=(0, -1, 0))
    piping.build("Top_seams", "Top", cloth, True)
    shirt.build("Top_tee", "Top", cloth, True)
    topstitch(cloth)


def topstitch(cloth):
    # Follow the actual pattern instead of letting trim bridge a curved surface.
    for part, dark, light in [("Top", "162e4c", "35547a"), ("Bottom", "372e2c", "665a52")]:
        obj = bpy.data.objects[part + "_fabric"]
        bvh = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
        trim = Surface()

        def run(controls, color, radius, bvh=bvh, trim=trim):
            points = []
            for t in np.linspace(0, 1, 30):
                x, y = spline(np.asarray(controls), t)
                hit = bvh.ray_cast(world((x, y, 210)), (0, 1, 0))[0]
                if hit:
                    points.append((x, y, -1000 * hit[1] + 0.11, 0.12 + radius * sin(t * pi) ** 0.34))
            trim.sweep(points, linear(color), 7, 38)

        for s in [-1, 1]:
            if part == "Top":
                # A single tonal thread ends in the underarm fold. The old dark
                # double piping made the sleeve look detached from the shoulder.
                pattern = [(151, 544), (145, 560), (136, 586), (130, 610), (126, 631)]
                run([(x * s, y) for x, y in pattern], "2e4b6e", 0.66)
            else:
                pattern = [(116, 875), (123, 891), (133, 912), (145, 928)]
                for distance, color, size in [(0, dark, 2.9), (4, light, 1.2)]:
                    run([((x - distance) * s, y) for x, y in pattern], color, size)
        if part == "Bottom":
            run([(0, 875), (0, 907), (0, 946), (0, 960)], dark, 1.7)
            run([(22, 875), (22, 905), (18, 922), (2, 930)], light, 1.18)
        trim.build(part + "_stitching", part, cloth, True)
