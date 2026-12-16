"""Broad, closed hair panels. Both the study and wearable follow the same rails."""

from math import pi
import numpy as np
from finishes import surface, texture, relief
from hair_runtime import join_grid
from hair_refinement import loft, normalized, smooth
from surfaces import Surface, linear
from head_fit import DROP


def cut(guides=None):
    realtime = guides is not None
    rng = np.random.default_rng(61)
    v, u = np.mgrid[:96, :1024] * (2 * pi / np.array([96, 1024])[:, None, None])
    grain = np.zeros_like(u)
    for freq in range(12, 250):
        grain += np.sin(
            freq * (u + 0.005 * np.sin(v + 2 * u) + 0.0015 * np.cos(7 * u - 2 * v)) + rng.uniform(0, 6.28)
        )
    grain /= grain.std()
    image = texture(
        "Satin tint", np.repeat((0.92 + (0.072 if realtime else 0.04) * grain)[:, :, None], 3, axis=2)
    )
    bump = texture("Satin grain", relief(grain, 0.09 if realtime else 0.065), True)
    mat = surface(
        "black_tea" if realtime else "Silk · study", 0.39 if realtime else 0.42, (image, bump), 0.27
    )
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Anisotropic"].default_value = 0.68
    shader.inputs["Anisotropic Rotation"].default_value = 0
    mesh, fine = Surface(), Surface()

    def panel(p, depth, scale, index):
        m, n = p.shape[:2]
        t = np.linspace(0, 1, m)[:, None]
        w = np.linspace(0, 1, n)[None, :]
        # A shallow part interrupts the arc of the crown.
        if realtime:
            # Keep a convex crown and break the flat bottom of the fringe.
            p[:, :, 1] -= smooth((108 - p[:, :, 1]) / 79) * 3.1
            p[:, :, 1] += smooth((t - 0.8) / 0.2) * (0.88 * np.sin(w * 13 + index) + 0.38 * np.cos(w * 19.2))
        p[:, :, 1] -= smooth((100 - p[:, :, 1]) / 61) * (
            5 + 6 * np.exp(-(((abs(p[:, :, 0]) - 34) / 35) ** 2)) - 4 * np.exp(-(((p[:, :, 0] - 4) / 7) ** 2))
        )
        normal = normalized(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
        if (p[m // 2, n // 2] - [0, 221, -12]) @ normal[m // 2, n // 2] < 0:
            normal = -normal
        edge = np.sin(pi * w) ** 0.38
        radius = (
            (0.56 + 0.44 * edge)
            * depth
            * (0.03 + 0.97 * smooth(t / 0.56))
            * (0.065 + 0.935 * smooth((1 - t) / 0.112))
        )
        thickness = normal * radius[:, :, None]
        outer = p + thickness
        inner = p - thickness
        xyz = np.concatenate((outer, inner[:, ::-1]), axis=1)
        if not realtime:
            xyz[:, :, 1] += DROP * 1000
        dye = (0.88 + 0.12 * edge) * (0.65 + 0.35 * smooth(t / 0.19)) * (1 - 0.08 * np.cos(5 * t + index))
        dye *= 1 + 0.012 * np.sin(w * 32.2 + 2 * t) + 0.009 * np.cos(53 * w - 2 * t)
        colour = np.concatenate((dye, 0.68 * dye[:, ::-1]), axis=1)[:, :, None] * np.array(
            linear("2c2025" if realtime else "cac4ce")
        )
        if realtime:
            # Keep highlights continuous over wide panels, then introduce very
            # small breaks at the silhouette and a few raised, tapered filaments.
            colour *= 1.0 + 0.09 * np.sin(t * 5.6)[:, :, None]
            for rail in (n // 4, n // 2, 3 * n // 4):
                path = p[:, rail].copy()
                path[:, 1] += DROP * 1000
                guides.append((np.column_stack((path, radius[:, rail]))[::3], 0, False))
            side = m > 34
            for col in [2, int(n * 0.57), n - 3] if side else [3, n - 3]:
                center = outer[:, col, :].copy()
                q = t[:, 0]
                envelope = np.sin(pi * q) ** 2
                center += (
                    normal[:, col, :]
                    * (envelope * (2.4 + 0.83 * np.sin(9 * q + index + col)) - 0.94)[:, None]
                )
                width = (0.02 + 0.62 * envelope)[:, None]
                rows = np.column_stack([center, width, width * 0.81])[::2]
                fine.sweep(rows, linear("39272b"), n=5, steps=16, uv=lambda u, v: (0.042 * u, v))
            if side and index in (-1, 1):
                # Wispy return at the temples, gradual separation towards the tip.
                q = t[:, 0]
                c = outer[:, 1, :].copy()
                c[:, 0] -= np.sign(c[:, 0]) * np.sin(pi * q) ** 3 * 4
                c[:, 2] += np.sin(pi * q) ** 2 * 4
                r = 0.14 + np.sin(pi * q) ** 2 * 1.75
                fine.sweep(
                    np.column_stack((c, r, r * 0.62))[::2],
                    linear("312328"),
                    n=8,
                    steps=30,
                    uv=lambda u, v: (u * 0.10, v),
                )
        join_grid(mesh, xyz, colour, scale, index * 0.173, True)

    def long_side(sign):
        t = np.linspace(0, 1, 39 if realtime else 53)
        x, y, z = loft(
            [
                (3, 36, 4),
                (65, 44, 68),
                (114, 82, 117),
                (142, 138, 144),
                (158, 202, 164),
                (176, 263, 173),
                (188, 307, 176),
                (181, 346, 171),
                (158, 377, 152),
                (125, 390, 125),
                (103, 388, 103),
            ],
            t,
        ).T
        x, y, z = x[:, None], y[:, None], z[:, None]
        t = t[:, None]
        border = (
            np.array([0.79, 1.16, 1.66, 2.35, pi + 0.02])
            if sign < 0
            else np.array([0.815, 1.25, 1.77, 2.36, pi + 0.02])
        )
        for i, (a, b) in enumerate(zip(border, border[1:])):
            u = np.linspace(0, 1, 21 if realtime else 32)[None, :]
            angle = a + (b - a) * u + 0.043 * (2 * u - 1)
            angle = angle + (
                0.023 * np.sin(8 * t + sign * 0.9)
                + 0.068 * np.sin(t * 2 * pi + 0.17)
                + 0.09 * smooth((t - 0.7) / 0.28)
            ) * (1 - u * 0.15) * (1 if i < 2 else 0.3)
            angle += 0.042 * np.exp(-(((t - 0.55) / 0.18) ** 2)) * (1 if i == 0 else 0.1)
            angle -= (0.315 if realtime else 0.24) * smooth((t - 0.71) / 0.29) * (1 if i == 0 else 0.3)
            a1 = angle
            volume = np.sin(pi * u) ** 2 * 1.2 + np.sin(3 * pi * u + t * 3) * 0.45
            h = (
                y
                + (0.35 - u) * sign * 1.6
                + smooth((t - 0.67) / 0.22)
                * (5 * np.cos(a1 * 4 + sign * 0.32) + 5 * sign + 3 * np.cos(u * 4 + i))
            )
            p = np.stack((sign * np.sin(a1) * (x + volume), h, -13 + np.cos(a1) * (z + volume)), axis=2)
            panel(p, 10 if i else 11, 0.51 if i == 0 else 0.72, i + sign)

    def bangs(s):
        for i in range(2):
            t = np.linspace(0, 1, 32 if realtime else 44)
            x, y, z = loft(
                [
                    (7, 34, 8),
                    (53, 39, 48),
                    (88, 61, 96),
                    (117, 98, 135),
                    (137, 138, 157),
                    (148, 179, 165),
                    (147, 206, 161),
                ],
                t,
            ).T
            x, y, z = x[:, None], y[:, None], z[:, None]
            t = t[:, None]
            w = np.linspace(0, 1, 20 if realtime else 29)[None, :]
            seam = 0.348 + 0.02 * np.sin(pi * t) + 0.015 * s
            a = seam * w if i == 0 else seam + (1.09 - seam) * w
            a += 0.024 * (2 * w - 1) * (1 - smooth((t - 0.75) / 0.22))
            if i:
                a += (1 - w) * 0.105 * smooth((t - 0.62) / 0.38)
            angle = a * 1.015
            h = y + smooth((t - 0.56) / 0.44) * (
                a**2 * 10 + 0.63 * np.sin(6 * w) + 0.35 * np.sin(w * 27) + 1.2 * s
            )
            px = x * np.sin(angle) + (2.75 if realtime else 2) * (1 - w) ** 4 * t**12
            pz = (z + 1.25 * np.sin(pi * w)) * np.cos(angle) - 8
            p = np.stack((s * px + 5 * (1 - t), h, pz), 2)
            panel(p, 5 if i else 5.5, 0.31 if not i else 0.47, 5 + i + s)

    for s in [-1, 1]:
        long_side(s)
        bangs(s)
    if realtime:
        # Roll the underside back towards the neck. The underlayer closes
        # the openings behind the ears as the head tilts forward.
        t = np.linspace(0, 1, 27)
        rx, cy, rz, opening = loft(
            [
                (91, 114, 92, 1.18),
                (126, 168, 134, 1.10),
                (140, 245, 148, 1.10),
                (151, 295, 147, 1.11),
                (146, 345, 139, 1.12),
                (123, 379, 122, 1.02),
                (99, 393, 112, 0.96),
                (83, 395, 98, 0.98),
                (74, 377, 93, 1.08),
            ],
            t,
        ).T
        u = np.linspace(-1, 1, 73)[None, :]
        a = pi + (pi - opening[:, None]) * u
        r = 0.99 + 0.009 * np.cos(23 * a + t[:, None] * 2)
        x = rx[:, None] * r * np.sin(a)
        y = cy[:, None] + 3.6 * u**2 + np.cos(a * 5.3)
        z = rz[:, None] * r * np.cos(a) - 15
        outside = np.stack((x, y, z), axis=2)
        inner = np.stack((x * 0.85, y - 3.7, z * 0.79 - 2), axis=2)
        under = np.concatenate((outside, inner[:, ::-1]), axis=1)
        join_grid(mesh, under, np.array(linear("211820")), 1.85, 0.16, True)
    return mesh, fine, mat
