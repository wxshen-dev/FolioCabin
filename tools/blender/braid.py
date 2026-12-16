"""Centre part, swept copper waves, temple curls and a woven side plait."""

from math import cos, exp, pi, sin, tau

import bpy
import numpy as np
from finishes import surface
from mathutils.bvhtree import BVHTree
from surfaces import Surface, linear, spline, world


def freckles():
    rng = np.random.default_rng(43)
    cast = BVHTree.FromObject(bpy.data.objects["Head_skin"], bpy.context.evaluated_depsgraph_get())
    dots = Surface()
    for s in (-1, 1):
        for i in range(48):
            x = s * rng.uniform(29, 92)
            y = 354 + rng.normal(0, 7) + (x * s - 70) * 0.08
            if i < 5:
                x = s * rng.uniform(5, 45)
                y = rng.uniform(341, 356)
            if abs(x) > 40 and (y < 346 or y > 369):
                continue
            r = rng.uniform(0.54, 1.47)
            c = linear(rng.choice(["c95d34", "e98046", "cf6336", "ed895e"]))

            def point(u, t, x=x, y=y, r=r, c=c):
                dx = x + r * cos(u * tau) * t
                dy = y + r * 0.86 * sin(u * tau) * t
                z = -1000 * cast.ray_cast(world((dx, dy, 240)), (0, 1, 0))[0][1]
                return (dx, dy, z + 0.06 + 0.24 * (1 - t * t)), c

            dots.grid(9, 2, point, reverse=True)
    dots.build("Head_freckles", "Head", bpy.data.materials["skin"])


def style(maps):
    mat = surface("chestnut", 0.495, maps, 0.21)
    scalp = Surface()

    def crown(mesh):
        # Shape the back so it clears the collar and leaves space for the ears.
        for i, (x, depth, height) in enumerate(mesh.points):
            t = max(0.0, min(1.0, (height - 1.258) / 0.142))
            f = t * t * (3 - 2 * t)
            shrink = 0.855 - 0.11 * max(0, min(1, (1.277 - height) / 0.151))
            mesh.points[i] = (
                x * shrink,
                depth * 0.89 + 0.009,
                height
                - 0.006 * f
                + 0.016 * (1 - f)
                - 0.019 * exp(-(((x + 0.062) / 0.073) ** 2) - ((height - 1.135) / 0.055) ** 2),
            )

    def cap(u, t):
        a = (u - 0.5) * tau
        end = 0.86 + 0.95 * (1 - cos(a)) + 0.04 * cos(3 * a)
        b = 0.001 + t * end
        k = 1 - 0.19 * t**12
        return (164 * sin(a) * sin(b) * k, 240 - 170 * cos(b), -23 + 176 * cos(a) * sin(b) * k), linear(
            "9b481e"
        ) * (0.95 - 0.32 * t)

    scalp.grid(48, 22, cap, uv=lambda u, t: (u * 5, t))
    crown(scalp)
    scalp.build("Hair_cap", "Hair", mat)

    def locks(name, paths, n=20, detail=4):
        surf = Surface()
        for j, (tint, rows) in enumerate(paths):
            tint_color = linear(tint).lerp(linear("973d1d"), 0.32)

            def dye(u, t, c=tint_color):
                return c * (
                    0.57
                    + 0.47 * sin(pi * t) ** 0.55
                    + 0.083 * cos(4 * tau * u + 2 * t)
                    + 0.035 * cos(9 * tau * u)
                )

            surf.sweep(
                rows,
                dye,
                n,
                (len(rows) - 1) * detail,
                guide=(0, 0, 1),
                uv=lambda u, t, j=j: (u + 0.18 * j, t * 1.1 + j * 0.26),
                ridges=0.007,
            )
        if name.startswith("waves_") and "wisps" not in name:
            # Sweep the fringe past the brow. This opens the temples while
            # retaining the overlap at the roots and the two loose tendrils.
            for i, (x, depth, height) in enumerate(surf.points):
                y = 1.492 - height
                d = exp(-(((y - 0.2) / 0.081) ** 2) - ((abs(x) - 0.070) / 0.059) ** 2)
                d *= min(1, abs(x) / 0.05) * min(1, max(0, (-depth - 0.056) / 0.043))
                # A high double crest that narrows towards the part. Let the
                # fringe swing out independently at the level of the ears.
                crest = exp(-(((y - 0.066) / 0.073) ** 2))
                arch = exp(-(((abs(x) - 0.061) / 0.063) ** 2))
                fore = exp(-(((y - 0.13) / 0.077) ** 2))
                flare = exp(-(((y - 0.24) / 0.042) ** 2) - ((abs(x) - 0.150) / 0.046) ** 2)
                roll = exp(-(((y - 0.132) / 0.042) ** 2) - ((abs(x) - 0.106) / 0.05) ** 2)
                sign = 1 if x > 0 else -1
                surf.points[i] = (
                    x * (1 - 0.12 * crest) + sign * (0.021 * d + 0.003 * flare - 0.011 * roll),
                    depth + 0.004 * d - 0.007 * flare,
                    height
                    + 0.004 * d
                    + 0.009 * arch * fore
                    - 0.011 * crest * (1 - arch)
                    - 0.002 * flare
                    - 0.006 * exp(-(((abs(x) - 0.03) / 0.039) ** 2) - ((y - 0.038) / 0.04) ** 2)
                    + 0.009 * exp(-(((abs(x) - 0.084) / 0.042) ** 2) - ((y - 0.086) / 0.032) ** 2),
                )
        if name.startswith("back_"):
            crown(surf)
        from portrait_finish import groom_waves

        groom_waves(surf, name, paths, n, detail, "03")
        surf.build("Hair_" + name, "Hair", mat)

    for s in (-1, 1):

        def mirrored(rows, s=s):
            return [(s * x, y, z, *r) for x, y, z, *r in rows]

        # Fan ribbons from the centre part around the skull. The low ends
        # converge behind the character's left ear, above the hood.
        back = []
        for j in range(7):
            a = 0.12 + j * 0.22
            f = j / 6
            x = sin(a)
            z = cos(a)
            back.append(
                (
                    ["a64d23", "b85b29", "bf622f", "a14520"][j % 4],
                    [
                        (s * (10 + 20 * f), 83 + 26 * f, -60 + 75 * f, 4),
                        (s * x * 98, 80 + 6 * f, -24 - z * 85, 26),
                        (s * x * 148, 135, -22 - z * 139, 34),
                        (s * x * 162, 217, -21 - z * 162, 35),
                        (s * x * 150 + 9, 292, -16 - z * 157, 37),
                        (s * x * 122 + 29, 355 - 15 * f, -17 - z * 124, 34),
                        (s * x * 72 + 70, 399 - 20 * f, -10 - z * 74, 27),
                        (101, 396, -12, 5),
                    ],
                )
            )
        # Carry the crown back from the part to the occipital locks.
        for j, tint in enumerate(("af5127", "b95b29", "a84820")):
            depth = 27 - 34 * j
            back.append(
                (
                    tint,
                    mirrored(
                        [
                            (1, 86, depth, 7),
                            (22, 74 + j + 2 * s, depth - 2, 25),
                            (56, 82 + 2 * j + 2 * s, depth - 10, 29),
                            (100, 102 + 3 * j, depth - 18, 32),
                            (138 - 7 * j, 145, depth - 32, 33),
                            (155 - 8 * j, 209, depth - 43, 31),
                            (144 - 7 * j, 287, depth - 48, 24),
                            (111 - 7 * j, 342, depth - 48, 7),
                        ]
                    ),
                )
            )
        locks("back_" + str(s), back, 14)
        # The centre part opens above the eyebrows. Four broad locks curl
        # out from the roots, separate at the temples, then tuck behind the ears.
        swept = [
            (
                "b15b2c",
                mirrored(
                    [
                        (0, 77, 100, 4),
                        (12, 56, 76, 18),
                        (35, 51, 32, 21),
                        (38, 74, -33, 30),
                        (47, 100, -89, 25),
                        (54, 128, -124, 3),
                    ]
                ),
            ),
            (
                "bd632a",
                mirrored(
                    [
                        (0, 74, 73, 4),
                        (18, 56, 68, 20),
                        (49, 48 + s * 2, 53, 20),
                        (86, 61, 35, 19),
                        (115, 91, 17, 19),
                        (138, 141, -8, 21),
                        (142, 215, -25, 21),
                        (134, 276, -40, 17),
                        (122, 323, -51, 11),
                        (86, 359, -60, 2),
                    ]
                ),
            ),
            (
                "d67c36",
                mirrored(
                    [
                        (0, 97, 106, 4),
                        (16, 77 + s * 2, 104, 18),
                        (47, 68 + s * 3, 91, 20),
                        (87, 75, 78, 20),
                        (122, 102, 57, 19),
                        (142, 135, 39, 20),
                        (145, 189, 21, 20),
                        (155, 224, 1, 16),
                        (150, 277, -10, 15),
                        (144, 314, -23, 16),
                        (128, 334, -45, 4),
                    ]
                ),
            ),
            (
                "d47436",
                mirrored(
                    [
                        (0, 118, 128, 4),
                        (19, 96, 132, 17),
                        (47, 91 + s * 2, 125, 18),
                        (84, 96 + s * 3, 120, 17),
                        (120, 121, 105, 18),
                        (143, 144, 84, 16),
                        (153, 177, 61, 13),
                        (167, 212, 42, 10),
                        (163, 236, 20, 10),
                        (151, 246, 13, 2),
                    ]
                ),
            ),
            (
                "bc5e29",
                mirrored(
                    [
                        (0, 133, 112, 7),
                        (15, 115, 121, 19),
                        (38, 115, 128, 22),
                        (75, 113, 128, 22),
                        (105, 139, 118, 22),
                        (130, 174, 107, 22),
                        (158, 201, 76, 22),
                        (171, 223, 56, 13),
                        (155, 245, 29, 5),
                    ]
                ),
            ),
            (
                "e88942",
                mirrored(
                    [
                        (1, 136, 133, 3),
                        (12, 119, 145, 13),
                        (36, 113, 150, 16),
                        (62, 121 + s * 2, 149, 17),
                        (93, 140 + s * 3, 135, 20),
                        (120, 175, 119, 18),
                        (143, 190 + s * 2, 98, 16),
                        (169, 204 + s * 3, 77, 12),
                        (178, 223, 54, 7),
                        (169, 245, 41, 1),
                    ]
                ),
            ),
            (
                "d67832",
                mirrored(
                    [
                        (0, 135, 111, 4),
                        (19, 122 + s, 130, 15),
                        (43, 136, 138, 23),
                        (65, 168, 139, 22),
                        (89, 197, 125, 22),
                        (112, 215 + s * 3, 117, 23),
                        (144, 230, 95, 18),
                        (165, 241, 69, 10),
                        (169, 266, 50, 1),
                    ]
                ),
            ),
            (
                "f9a65e",
                mirrored(
                    [
                        (1, 137, 121, 2),
                        (10, 133, 141, 10),
                        (24, 127, 148, 14),
                        (43, 136 + s * 2, 152, 17),
                        (59, 170 + s * 2, 149, 18),
                        (73, 200 + s * 3, 143, 18),
                        (98, 219 + s * 3, 132, 16),
                        (124, 229 + s * 2, 123, 13),
                        (147, 226 + s * 2, 114, 10),
                        (161, 219, 100, 5),
                        (169, 212, 81, 0.15),
                    ]
                ),
            ),
            (
                "d9782f",
                mirrored(
                    [
                        (24, 140, 135, 1),
                        (42, 165, 137, 12),
                        (54, 198 + s, 140, 12),
                        (73, 221 + s * 3, 131, 12),
                        (101, 239, 117, 11),
                        (129, 243, 93, 9),
                        (156, 232, 73, 9),
                        (172, 250, 51, 2),
                    ]
                ),
            ),
            (
                "ec8a3f",
                mirrored(
                    [
                        (65, 200, 118, 1),
                        (78, 229, 123, 7),
                        (104, 241 + s * 3, 115, 8),
                        (135, 244, 95, 6),
                        (162, 249 + s * 3, 71, 6),
                        (179, 247, 49, 5),
                        (182, 273, 36, 3.2),
                        (172, 301, 35, 1.4),
                        (165, 312, 31, 0.1),
                    ]
                ),
            ),
            (
                "c6642d",
                mirrored(
                    [
                        (135, 212, 39, 5),
                        (158, 226, 34, 10),
                        (172, 254, 26, 10),
                        (171, 291, 20, 9),
                        (153, 318, 10, 7),
                        (132, 337, -3, 1),
                    ]
                ),
            ),
            # Tapered framing curls run across the ear root, never over the lobe.
            (
                "f49047",
                mirrored(
                    [
                        (103, 214, 101, 2),
                        (115, 237, 90, 7),
                        (110, 266, 78, 6.5),
                        (114, 293, 74, 6.1),
                        (130, 327, 73, 5.6),
                        (146, 363 + s * 8, 80, 4.4),
                        (143, 382 + s * 8, 91, 3.4),
                        (131, 409 + s * 3, 91, 2.8),
                        (137, 426 - s * 6, 93, 2.1),
                        (145, 439 - s * 7, 99, 1.2),
                        (143, 448 - s * 9, 103, 0.1),
                    ]
                ),
            ),
            (
                "e99a54",
                mirrored(
                    [
                        (147, 214, 46, 1),
                        (172, 238, 52, 3.5),
                        (187, 259, 52, 3.1),
                        (188, 282, 48, 2.4),
                        (177, 304, 46, 2),
                        (159, 327, 39, 2.2),
                        (152, 349, 45, 1.6),
                        (166, 380, 50, 1.25),
                        (154, 401, 62, 0.2),
                    ]
                ),
            ),
            (
                "f9ae68",
                mirrored(
                    [
                        (82, 116, 115, 1),
                        (125, 137, 105, 2.8),
                        (150, 175, 83, 3.7),
                        (171, 192, 73, 2.9),
                        (181, 222, 57, 2.4),
                        (175, 248, 47, 0.4),
                    ]
                ),
            ),
            (
                "e9914d",
                mirrored(
                    [
                        (42, 82, 77, 0.1),
                        (87, 73, 76, 1.5),
                        (121, 88 + s * 2, 61, 2.1),
                        (149, 118 + s * 2, 48, 2.4),
                        (154, 148, 47, 2),
                        (146, 174, 58, 1.1),
                        (140, 187, 70, 0.1),
                    ]
                ),
            ),
            (
                "ec9650",
                mirrored(
                    [
                        (62, 199, 129, 0.1),
                        (99, 231, 124, 1.4),
                        (134, 231 + s * 4, 118, 2.5),
                        (169, 235, 89, 1.5),
                        (177, 257, 66, 0.1),
                    ]
                ),
            ),
        ]
        locks("waves_" + str(s), swept, 18, 4)
        # Finer flyaways lift off the main silhouette at the temples and
        # break up the contour of each curl without turning into dark wires.
        wisps = [
            (
                "de813d",
                mirrored(
                    [
                        (16, 47, 39, 0.1),
                        (36, 30 + s * 2, 41, 0.76),
                        (65, 38 + s * 2, 40, 0.92),
                        (85, 60, 40, 0.8),
                        (92, 84, 35, 0.1),
                    ]
                ),
            ),
            (
                "f9ad64",
                mirrored(
                    [
                        (14, 70, 68, 0.1),
                        (44, 49, 63, 1.35),
                        (78, 58, 51, 1.35),
                        (104, 80, 45, 1.4),
                        (121, 107, 42, 0.1),
                    ]
                ),
            ),
            (
                "e98a4a",
                mirrored(
                    [
                        (104, 98, 53, 0.1),
                        (131, 116, 62, 1.7),
                        (154, 144, 72, 2),
                        (159, 166, 77, 1.7),
                        (152, 191, 69, 0.1),
                    ]
                ),
            ),
            (
                "e98a4a",
                mirrored(
                    [
                        (119, 135, 108, 0.1),
                        (146, 168, 91, 1.5),
                        (176, 192, 84, 1.9),
                        (192, 220, 73, 1.7),
                        (186, 249, 65, 1.5),
                        (171, 252, 61, 0.1),
                    ]
                ),
            ),
            (
                "eba269",
                mirrored(
                    [
                        (19, 123, 150, 0.1),
                        (40, 124, 161, 1.7),
                        (66, 166, 163, 2.2),
                        (94, 211, 153, 2),
                        (141, 240, 117, 1.4),
                        (160, 226, 101, 0.1),
                    ]
                ),
            ),
            (
                "ea9954",
                mirrored(
                    [
                        (125, 239, 86, 0.1),
                        (159, 236, 80, 1.6),
                        (190, 252, 76, 1.85),
                        (195, 283, 67, 1.4),
                        (166, 313, 61, 0.1),
                    ]
                ),
            ),
            (
                "f6b16a",
                mirrored(
                    [
                        (121, 309, 80, 0.1),
                        (145, 354, 81, 1.2),
                        (146, 381, 87, 1.6),
                        (133, 411, 91, 1.1),
                        (141, 432, 100, 0.1),
                    ]
                ),
            ),
        ]
        if s < 0:
            wisps.append(
                (
                    "de823d",
                    mirrored(
                        [
                            (102, 331, -2, 2),
                            (104, 363, 17, 3.5),
                            (119, 384, 48, 2.9),
                            (112, 401, 68, 2.1),
                            (104, 421, 90, 1.2),
                            (108, 432, 105, 0.1),
                        ]
                    ),
                )
            )
        locks("waves_wisps_" + str(s), wisps, 7, 4)
    locks(
        "gather",
        [
            (
                "ac5523",
                [
                    (27, 312, -92, 3),
                    (89, 327, -79, 29),
                    (115, 332, -36, 33),
                    (108, 343, 9, 36),
                    (106, 354, 54, 35),
                    (107, 381, 91, 26),
                    (96, 403, 127, 5),
                ],
            ),
            (
                "d88135",
                [
                    (74, 308, -77, 4),
                    (118, 322, -45, 27),
                    (122, 337, 2, 21),
                    (112, 350, 50, 22),
                    (101, 366, 90, 24),
                    (95, 387, 124, 12),
                    (92, 400, 136, 1),
                ],
            ),
        ],
    )
    # A three-strand plait, with an over/under pass at each crossing.
    woven = []
    for j, c in enumerate(("e28947", "f59f55", "d57531")):
        rows = []
        for i in range(61):
            t = i / 60
            a = t * tau * 1.71 + j * tau / 3 + 0.42
            x, y, z, w = spline(
                np.array(
                    [
                        [105, 331, 40, 4],
                        [103, 367, 80, 20],
                        [99, 399, 119, 20.4],
                        [97, 443, 151, 21],
                        [103, 483, 164, 19.3],
                        [107, 528, 164, 17],
                        [109, 555, 160, 5],
                    ],
                    dtype=float,
                ),
                t,
            )
            rows.append((x + w * 0.94 * sin(a), y, z + 0.67 * w * sin(2 * a), w * 1.055, w * 0.97))
        woven.append((c, rows))
    locks("plait", woven, 18, 2)
    locks(
        "tassel",
        [
            (
                "ce6d2e",
                [
                    (108, 537, 154, 4),
                    (109, 559, 155, 18),
                    (107, 593, 151, 30),
                    (113, 620, 152, 20),
                    (116, 640, 150, 10),
                    (104, 658, 151, 0.2),
                ],
            ),
            (
                "ec9247",
                [
                    (106, 544, 166, 2),
                    (99, 568, 170, 9),
                    (95, 594, 174, 14),
                    (106, 618, 170, 11),
                    (111, 640, 157, 6),
                    (105, 656, 155, 0.2),
                ],
            ),
            (
                "f7a458",
                [
                    (107, 546, 169, 1),
                    (109, 567, 173, 10),
                    (116, 591, 174, 11),
                    (119, 611, 170, 10),
                    (118, 631, 160, 3),
                    (112, 642, 153, 0.2),
                ],
            ),
        ],
    )
    tie = Surface()
    for j in range(3):
        a = np.linspace(0, tau, 35)
        tie.sweep(
            [(108 + 19 * cos(t), 542 + 6 * j + 3 * cos(t), 160 + 19 * sin(t), 4.8) for t in a],
            linear("f7d6a0"),
            10,
            45,
            guide=(0, 1, 0),
        )
    tie.build("Hair_band", "Hair", bpy.data.materials["skin"])
