"""Build the wearable version from the same rails as the clay approval sheets.

Resample along the section rings instead of decimating across grooves. U wraps
around a section and V follows the root-to-tip tangent, including the twists.
"""

from math import tau
from types import SimpleNamespace
import numpy as np

from finishes import surface
from hair_forms import cap, low_knot
from hair_refinement import Hair, twists, curls, bob, smooth, normalized
from head_fit import DROP
from surfaces import Surface, linear

# Shadowed base, mid-length colour, fibre catching the light
DYES = {
    "02": ("261922", "4b2c29", "995e49"),
    "04": ("301c1c", "512f26", "955a40"),
    "05": ("191720", "332c35", "816571"),
    "06": ("887f90", "d4ced4", "fff6ef"),
}
# Number of samples along a rail and across its outer face
PANELS = {
    "Bell": (33, 96),
    "Under tuck": (22, 35),
    "Fringe": (24, 51),
    "Wave": (31, 50),
    "Tucked temple": (26, 38),
}


def samples(count, size):
    return np.rint(np.linspace(0, count - 1, min(count, size))).astype(int)


def join_grid(mesh, xyz, dye, scale, offset, panel):
    m, n = xyz.shape[:2]
    around = np.roll(xyz, -1, 1) - np.roll(xyz, 1, 1)
    along = np.gradient(xyz, axis=0)
    # Chart Y points down. Test the signed volume before changing handedness.
    reverse = np.sum(np.cross(around, along) * (xyz - xyz.mean(axis=1, keepdims=True))) < 0
    first = np.arange((m - 1) * n)
    second = first + 1 - (first % n == n - 1) * n
    faces = np.stack([first, first + n, second + n, second], 1)
    # Keep the texture seam separate without duplicating geometry.
    uv = np.stack([first % n, first // n], 1)[:, None, :] + np.array([[0, 0], [0, 1], [1, 1], [1, 0]])
    uv = uv * np.array([scale / n, 1 / (m - 1)])
    uv[:, :, 0] += offset
    if reverse:
        faces, uv = faces[:, ::-1], uv[:, ::-1]
    mesh.faces.extend((faces + len(mesh.points)).tolist())
    mesh.uv.extend(uv.reshape(-1, 2).tolist())
    coords = xyz.reshape(-1, 3)[:, [0, 2, 1]].copy()
    coords[:, 1] *= -1
    coords[:, 2] = 1492 - coords[:, 2]
    mesh.points.extend((coords * 0.001).tolist())
    color = np.ones((m, n, 4))
    color[:, :, :3] = np.clip(dye, 0, 1)
    mesh.colors.extend(color.reshape(-1, 4).tolist())
    # Close the front and back edges of the bob at the hem and part.
    if not panel:
        for end in (0, m - 1):
            tip = len(mesh.points) - m * n + end * n
            ring = np.arange(n)
            if reverse != (end != 0):
                ring = ring[::-1]
            disc = [(offset + 0.04 * np.cos(tau * i / n), 0.04 * np.sin(tau * i / n)) for i in range(n)]
            for k in range(1, n - 1):
                tri = [ring[0], ring[k], ring[k + 1]]
                mesh.faces.append([tip + i for i in tri])
                mesh.uv.extend(disc[i] for i in tri)
    else:
        base = len(mesh.points) - m * n
        for end in (0, m - 1):
            for k in range(n // 2 - 1):
                quad = [k, k + 1, n - 2 - k, n - 1 - k]
                if reverse != (end != 0):
                    quad.reverse()
                mesh.faces.append([base + end * n + i for i in quad])
                mesh.uv.extend([(offset + i * scale / n, end / (m - 1)) for i in quad])


class Wearable(Hair):
    def __init__(self, member, maps, guides):
        self.member = member
        self.mat = surface("chestnut", 0.46 if member == "06" else 0.51, maps, 0.205)
        shader = self.mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Anisotropic"].default_value = 0.28
        shader.inputs["Anisotropic Rotation"].default_value = 0.25
        self.root_color, self.dye, self.gloss = [np.array(linear(c)) for c in DYES[member]]
        self.guides = guides
        self.locks = Surface()
        self.wisps = Surface()
        self.index = 0
        self.edges = 0
        self.rng = np.random.default_rng(int(member))

    def guide(self, name, rows, roll=0):
        shift = DROP * 1000 if self.member in ("02", "06") else 0
        curve = [(p[0], p[1] + shift, p[2], p[3] if len(p) > 3 else 2) for p in rows]
        self.guides.append((curve, roll, max(p[3] for p in curve) < 8 or name == "Hair_Spiral"))

    def foundation(self, scalp, width):
        p = np.array(scalp.points).reshape(-1, width, 3)
        self.store(
            "Taper", np.stack((p[:, :, 0] * 1000, 1492 - p[:, :, 2] * 1000, -p[:, :, 1] * 1000), axis=2)
        )

    def filament(self, raw, col, phase, r):
        # Lift one short, tapered edge out of the parent mass. Bury both ends.
        line = raw[:, col]
        normal = normalized(
            np.cross(raw[:, (col + 1) % raw.shape[1]] - raw[:, col - 1], np.gradient(line, axis=0))
        )
        if np.sum(normal * (line - raw.mean(axis=1))) < 0:
            normal = -normal
        t = np.linspace(0, 1, len(line))
        f = np.sin(t * np.pi)
        lift = 1.9 * f**2 + 0.95 * np.sin(phase + 8 * t) * f - 1.6
        line = line + normal * lift[:, None]
        width = r * (0.045 + f**0.7)
        rows = np.column_stack((line, width, width * 0.8))[samples(len(line), 12)]
        self.guide("Edge", rows)
        self.wisps.sweep(
            rows, self.dye * 0.52 + self.gloss * 0.48, n=6, steps=18, uv=lambda u, v: (u * 0.06, v)
        )

    def store(self, name, raw):
        self.index += 1
        m, n = raw.shape[:2]
        panel = name in PANELS
        base = name == "Taper"
        spiral = name == "Spiral"
        phase = self.rng.uniform(0, tau)
        if panel:
            rows, half = PANELS[name]
            outside = samples(n // 2, half)
            cols = np.r_[outside, n - 1 - outside[::-1]]
        else:
            if base:
                rows, sides = (35, 96) if self.member != "06" else (23, 64)
            elif spiral:
                rows, sides = (10, 6) if self.member == "04" and raw[:, :, 2].mean() < 38 else (11, 7)
            elif self.member == "02":
                rows, sides = min(46, 9 + m // 3), 11
            elif self.member == "04":
                # Spend rings at the lifted fringe, keeping the short nape light.
                front = np.percentile(raw[:, :, 2], 70) > 55
                rows, sides = (min(41, 12 + m // 2), 10) if front else (min(27, 8 + m // 3), 10)
            elif self.member == "05":
                rows, sides = min(55, 16 + m // 3), 16
            else:
                rows, sides = min(32, 10 + m // 3), 12
            cols = np.rint(np.arange(sides) * n / sides).astype(int)
        rings = samples(m, rows)
        if base and self.member in ("02", "04"):
            # The last row folds inside the head. Keep the short stubble
            # transition dense at the ears even when simplifying the crown.
            rings = np.r_[samples(m - 24, rows - 10), m - 24 + samples(24, 10)]
        # Coils turn fastest near the ends. Distribute samples by the motion
        # of the section as a whole, with an allowance for small tip radii.
        if not base and self.member in ("02", "04") and not spiral:
            speed = np.linalg.norm(np.diff(raw, axis=0), axis=2).mean(axis=1)
            distance = np.r_[0, (speed + 0.65 * speed.mean()).cumsum()]
            rings = np.interp(np.linspace(0, distance[-1], len(rings)), distance, np.arange(m))
            lo = np.minimum(rings.astype(int), m - 2)
            frac = (rings - lo)[:, None, None]
            xyz = (1 - frac) * raw[lo[:, None], cols] + frac * raw[lo[:, None] + 1, cols]
            xyz[1:-1] = 0.58 * xyz[1:-1] + 0.21 * (xyz[:-2] + xyz[2:])
        else:
            xyz = raw[rings[:, None], cols]
        u = cols[None, :] / n
        v = rings[:, None] / (m - 1)
        if base:
            band = smooth((v - 0.46) / 0.5)
            pigment = self.root_color * (0.94 + 0.33 * band[:, :, None])
            if self.member in ("02", "04"):
                # The shaved sides pick up more skin tone near the ears.
                pigment = pigment + band[:, :, None] ** 3 * np.array([0.052, 0.021, 0.012])
                pigment = pigment * (1 + 0.085 * np.sin(37 * tau * u + 2 * v)[:, :, None])
            mesh = Surface()
            join_grid(mesh, xyz, pigment, 3, 0, False)
            return mesh.build("Hair_roots", "Hair", self.mat)

        width = np.linalg.norm(np.roll(xyz, -1, axis=1) - xyz, axis=2).sum(axis=1)
        mean = np.percentile(width, 72)
        fine = mean < 27 and not spiral
        scale = np.clip(mean / 245, 0.09, 4.6)
        # Vary the depth at each parting. Highlights run across the bands,
        # while the normal map and the finer colour streaks follow the rails.
        gain = self.rng.uniform(0.91, 1.07) if self.member == "06" else self.rng.uniform(0.81, 1.15)
        root = 0.26 + 0.74 * smooth(v / 0.31)
        if not panel:
            root = root * (1 - 0.26 * smooth((v - 0.78) / 0.22))
        strength = 0.54 + 0.46 * np.sin(tau * (u * round(4 * scale + 1) + 0.17 * v) + phase)
        sheen = (0.5 + 0.5 * np.cos(tau * (v * 1.55 + 0.06 * np.sin(u * tau * 2) + 0.025 * phase))) ** 6
        mid = self.dye * gain * (0.91 + 0.14 * strength[:, :, None])
        pigment = self.root_color + (mid - self.root_color) * root[:, :, None]
        pigment += (self.gloss - self.dye) * (0.125 * sheen * strength)[:, :, None]
        if self.member in ("02", "04", "05") and not fine and not spiral:
            from portrait_finish import edge_strand

            # Tighter coils scatter the highlights, long sections flow more evenly.
            curl = self.member in ("02", "04")
            lift = {"02": 3.1, "04": 3.65, "05": 2.15}[self.member]
            limit = {"02": 26, "04": 18, "05": 22}[self.member]
            if self.edges < limit and np.percentile(raw[:, :, 2], 70) > 38 and raw[:, :, 1].min() < 236:
                self.edges += 1
                edge_strand(
                    self.wisps,
                    raw,
                    self.dye * 0.815 + self.gloss * 0.185,
                    phase,
                    1.04 if curl else 0.94,
                    lift * (0.7 + 0.4 * np.cos(phase) ** 2),
                    0.28 * np.sin(phase) if curl else 0.018,
                )
            # Small changes to the cross section break the regular tubular rim.
            centre = xyz.mean(axis=1, keepdims=True)
            scallop = np.sin(3 * tau * u + phase + 4 * v) + 0.54 * np.cos(5 * tau * u - 2 * v - phase)
            xyz = xyz + (xyz - centre) * scallop[:, :, None] * (0.044 if curl else 0.017)
            pigment += (self.gloss - self.dye) * (0.052 * strength * root)[:, :, None]
        join_grid(self.wisps if fine else self.locks, xyz, pigment, scale, phase / tau, panel)
        if panel:
            for c in (0.13, 0.32, 0.63, 0.84):
                self.filament(raw, int(c * n / 2), phase + 8 * c, 1.25)
        elif not fine and (self.index % (19 if spiral else 2) == 0):
            self.filament(raw, int(self.rng.uniform(-0.16, 0.16) * n) % n, phase, 0.84 if spiral else 1.1)
        return SimpleNamespace(name="Hair_" + name)


def build(member, maps, guides):
    hair = Wearable(member, maps, guides)
    if member == "05":
        cap("05", lambda mesh, name: hair.foundation(mesh, 224))
        low_knot(hair.strand)
        hair.strand(
            "Soft part",
            [
                (15, 165, 110, 1),
                (5, 151, 134, 10),
                (-12, 139, 151, 12),
                (-43, 152, 151, 8),
                (-67, 179, 142, 0.3),
            ],
            0.47,
            -0.27,
        )
        hair.strand(
            "Fine return",
            [
                (12, 163, 108, 0.4),
                (19, 145, 135, 6),
                (43, 136, 148, 10),
                (67, 151, 148, 5),
                (87, 191, 141, 0.16),
            ],
            0.56,
            0.3,
        )
        hair.strand(
            "Fringe wisp",
            [
                (0, 132, 153, 1),
                (-26, 135, 163, 2),
                (-56, 165, 160, 2.8),
                (-74, 198, 138, 1.71),
                (-69, 222, 135, 0.1),
            ],
            0.79,
            -0.16,
        )
    else:
        {"02": twists, "04": curls, "06": bob}[member](hair)
    for name, part in (("locks", hair.locks), ("wisps", hair.wisps)):
        print(member, name, len(part.points), "vertices", len(part.faces), "faces")
        if part.points:
            part.build("Hair_" + name, "Hair", hair.mat)
