"""Fit the lids, iris and brow to the sculpt, using the actual face as a depth guide."""

from math import cos, exp, pi, sin, tau

import bpy
import numpy as np
from finishes import iris, surface
from mathutils.bvhtree import BVHTree
from surfaces import Surface, linear, spline, world


# Keep the original broad, rounded male brow below. The shorter arches are
# fitted to each high-head portrait in front elevation (x, y, half-thickness).
BROW_ARCHES = {
    "02": [
        (21.5, 267, 0.38),
        (23.6, 266.5, 3.58),
        (29, 265.3, 5.18),
        (41, 261.3, 5.84),
        (54, 258.7, 5.48),
        (63, 259.4, 4.62),
        (70.5, 262.5, 3.12),
        (76.2, 268.1, 1.46),
        (79, 272, 0.19),
    ],
    "03": [
        (21, 265.5, 0.48),
        (22.6, 265, 3.85),
        (27, 264.2, 5.51),
        (38, 263.1, 5.83),
        (50, 262.8, 5.47),
        (60, 264.3, 4.78),
        (70, 268.1, 3.15),
        (76.5, 273.9, 1.46),
        (78.4, 277.3, 0.22),
    ],
}


def sculpt(hair_maps, braid=False, tea=False, who=None):
    face = bpy.data.objects["Head_skin"]
    cast = BVHTree.FromObject(face, bpy.context.evaluated_depsgraph_get())

    def front(x, y):
        hit = cast.ray_cast(world((x, y, 300)), (0, 1, 0))[0]
        return -hit[1] * 1000

    eyes, glints, brows, liner, lids = (Surface() for _ in range(5))

    def side(s):
        cx, cy = (56 if braid else 58) * s, 316 if braid else 306
        ix, iy = (54.4 * s, 315.8) if braid else (57.6 * s, 306.65)
        # A softer upper lid covers the top rim of the iris even as she looks down.
        upper, lower = (25.4, 20.6) if braid else (25.6, 24.0)
        bulge = 9.3 if braid else 9.1
        eye_width, tilt, almond = 32, 2, 0
        if who:
            # Keep the optical centres fixed. The outer corners, socket
            # width, upper lid and lower arc define the individual opening.
            eye_width, upper, lower, bulge, tilt, almond = {
                "01": (31.5, 27.2, 25.2, 10.3, 0.55, -0.045),
                "02": (33.9, 25.9, 21.1, 10.1, 2.5, 0.135),
                "03": (31.1, 27.2, 23.9, 10.4, 1.5, -0.13),
                "04": (31.1, 21.4, 20.5, 9.2, 1.1, 0.13),
                "05": (33.0, 22.8, 20.8, 8.9, 2.22, 0.18),
            }[who]
        if tea:
            ix = 55.2 * s
            upper, lower, bulge = 26.8, 22.4, 10.1

        def point(u, v):
            a = u * tau
            r = 0.0002 + 0.9998 * v
            # A slightly squared inner canthus and an upswept outer corner.
            x = eye_width * cos(a) * r
            y = (
                (upper if sin(a) < 0 else lower) * sin(a) * r * (1 - almond * cos(a) ** 2)
                - tilt * s * x / eye_width
                + 0.87 * s * cos(a) * sin(a) * r
            )
            if braid:
                # A raised inner arch and a flatter lower lid, with a tapered outer canthus.
                corner = s * cos(a)
                x *= 0.938
                y += ((3.9 if who == "02" else 5.8) - (1.4 if who == "02" else 3.1) * corner) * corner**2 * r
                y -= 1.35 * sin(a) * corner * r
            else:
                y += (2.15 - 0.95 * s * cos(a)) * cos(a) ** 2 * r
            return cx + x, cy + y, front(cx + x, cy + y) + 1.1 + bulge * (1 - r * r)

        def eye(u, v):
            p = point(u, v)
            shade = 1 - 0.27 * v**3 - 0.35 * exp(-(((p[1] - (287 if braid else 279)) / 12) ** 2))
            if braid:
                shade *= 1 - 0.2 * exp(-(((p[1] - 294) / 10) ** 2))
            return p, (shade, shade**1.14, shade**1.25)

        def mapping(u, v):
            x, y, _ = point(u, v)
            return (0.5 + (x - ix) / 92, 0.5 - (y - iy) / 92)

        eyes.grid(72, 23, eye, reverse=True, uv=mapping)
        for a, b, width, depth, color, mesh in [
            (0.0, 0.5, 1.05, 0.18, "e39b73", lids),
            (0.5, 1, 4.1, -2.5, "ed9165", lids),
            (
                0.49,
                1.01,
                3.57 if tea else 4.22 if braid else 2.81,
                1.95,
                "2d120c" if braid else "2a130b",
                liner,
            ),
        ]:
            rows = []
            for i in range(25):
                t = i / 24
                x, y, z = point(a + t * (b - a), 1)
                rows.append([x, y, z + depth, 0.12 + width * sin(t * pi) ** 0.48])
            mesh.sweep(rows, linear(color), 10, 42)
        if braid:
            for i in range(3):
                x, y, z = point((0.554 + 0.031 * i) if s < 0 else (0.946 - 0.031 * i), 1)
                liner.sweep(
                    [
                        (x, y, z + 2, 1.9),
                        (x + s * 5, y - 2, z + 1, 1.8),
                        (x + s * (10 - i), y - 6 - i * 2.2, z + 1, 0.1),
                    ],
                    linear("381508"),
                    8,
                    9,
                )
        crease = []
        for i in range(23):
            t = i / 22
            x, y, _ = point(0.565 + t * 0.375, 1.22)
            crease.append((x, y, front(x, y) + 0.06, 0.09 + 0.39 * sin(t * pi)))
        lids.sweep(crease, linear("e59568"), 7, 24)
        sparkles = [(-6.2, -8.2, 3.8, 4.02), (8.2, -5.5, 0.95, 1.12)]
        if braid:
            # A single softbox puts the catchlights on the same side in both eyes.
            sparkles = [(-5.2, -8.0, 3.72, 3.82)]
        if who:
            # Shared studio light direction, adapted to each aperture.
            radius = {"01": 4.05, "02": 3.75, "03": 3.65, "04": 3.3, "05": 3.03}[who]
            sparkles = [(-5.9, -7.5, radius, radius * 1.085), (7.45, 5.43, 1.29, 1.1)]
        if tea:
            sparkles = [(-5.8, -7.5, 3.55, 3.98), (7.35, 5.55, 1.21, 1.01)]
        for dx, dy, rx, ry in sparkles:

            def sparkle(u, v, dx=dx, dy=dy, rx=rx, ry=ry):
                x = ix + dx + rx * cos(tau * u) * sin(pi * v)
                y = iy + dy + ry * sin(tau * u) * sin(pi * v)
                radius_x = (eye_width * 0.938 if who else 30) if braid else eye_width
                r2 = ((x - cx) / radius_x) ** 2 + (
                    (y - cy + tilt * s * (x - cx) / eye_width) / (upper if y < cy else lower)
                ) ** 2
                z = front(x, y) + 1.1 + bulge * (1 - r2) + 0.52 - 0.78 * cos(pi * v)
                return (x, y, z), linear("fffbec")

            glints.grid(16, 9, sparkle)
        rows = [
            (21, 252, 1.2),
            (23, 251, 9),
            (29, 251, 13.5),
            (48, 249, 13.7),
            (68, 249, 12.5),
            (85, 253, 9),
            (97, 261, 5),
            (103, 269, 1.0),
        ]

        if tea:
            # A fine, low arch above the lash line. The tail tapers along
            # the temple rather than turning down towards the outer lashes.
            rows = [
                (26.5, 270.9, 0.30),
                (28, 270.6, 2.34),
                (33, 270.0, 3.33),
                (43, 269.2, 3.64),
                (52, 269.3, 3.48),
                (61, 271.2, 2.94),
                (68.5, 274.6, 1.97),
                (72, 277.5, 1.10),
                (73.4, 279.2, 0.20),
            ]
        profile = np.array(BROW_ARCHES.get(who, rows))

        def eyebrow(u, v):
            x, y, w = spline(profile, v)
            if tea or who in BROW_ARCHES:
                x *= s
                y += sin(tau * u) * w
                depth = 0.24 + min(w * 0.55, 2.1) * cos(tau * u)
                if tea:
                    return (x, y, front(x, y) + depth), linear("623c32")
                dye = linear("9b4520" if who == "03" else "512c27")
                depth = 0.42 + min(w * 0.68, 3.7) * cos(tau * u)
                return (x, y, front(x, y) + depth), dye * (1.0 + 0.14 * cos(pi * v))
            if braid:
                x = 22 + (x - 21) * 0.68
                w *= 0.51 + 0.059 * sin(pi * v)
                y += 9 - 2.1 * sin(pi * v) + 1.1 * v
            else:
                x = 21 + (x - 21) * 0.956
                y -= 6.9 + 1.85 * sin(pi * v) + s * (1.0 - v)
                w *= 0.935 + 0.045 * cos(pi * v)
            x *= s
            y += sin(tau * u) * w
            return (x, y, front(x, y) + 0.6 + min(w + 1, 5.9) * cos(tau * u)), linear(
                "ac5629" if braid else "592d18"
            )

        brows.grid(24, 40, eyebrow, reverse=s > 0, uv=lambda u, v: (u, v))

    for s in [-1, 1]:
        side(s)
    eyes.build(
        "Head_eye",
        "Head",
        surface("eye", 0.28 if braid else 0.32, (iris(braid, tea, who), None), 0.18 if braid else 0.145),
    )
    glints.build("Head_glint", "Head", surface("glint", 0.28, emission="c2ad93"))
    brows.build("Head_brow", "Head", surface("brow", 0.61, hair_maps, 0.22))
    liner.build("Head_liner", "Head", surface("liner", 0.65, specular=0.15))
    lids.build("Head_lids", "Head", bpy.data.materials["skin"])
